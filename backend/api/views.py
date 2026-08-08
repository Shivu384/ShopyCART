"""
ViewSets and API views for the ShopyCart REST API.

Changes from Phase 1:
  - ProductViewSet.list()     — Redis cache (5 min TTL, invalidated by signals)
  - ProductViewSet.retrieve() — Redis cache per product_id
  - ProductViewSet.categories — NEW: GET /api/v1/products/categories/ (cached 1h)
  - ContactViewSet.create()   — fires send_contact_notification_email Celery task
"""
from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from django.conf import settings

from rest_framework import viewsets, generics, mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from drf_spectacular.utils import extend_schema, OpenApiResponse, OpenApiParameter

from ecommerceapp.models import Product, Orders, OrderUpdate, Contact, Cart, CartItem
from ecommerceapp.cache_utils import (
    build_product_list_key,
    build_product_detail_key,
    get_or_set_cache,
    get_cached_categories,
)

from .serializers import (
    ProductSerializer, OrderSerializer, ContactSerializer,
    CartSerializer, CartItemSerializer,
    RegisterSerializer, UserSerializer, CustomTokenObtainPairSerializer,
)
from .permissions import IsAdminOrReadOnly, IsOwner
from .filters import ProductFilter


# ---------------------------------------------------------------------------
# Products  (with Redis caching)
# ---------------------------------------------------------------------------

@extend_schema(tags=['Products'])
class ProductViewSet(viewsets.ModelViewSet):
    """
    list:       GET  /api/v1/products/           — public, cached 5 min
    detail:     GET  /api/v1/products/<id>/      — public, cached 5 min
    categories: GET  /api/v1/products/categories/ — public, cached 1 hour
    create:     POST /api/v1/products/            — admin only
    update:     PUT/PATCH                         — admin only
    destroy:    DELETE                            — admin only
    """

    queryset           = Product.objects.all().order_by('product_name')
    serializer_class   = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_class    = ProductFilter
    search_fields      = ['product_name', 'desc']
    ordering_fields    = ['price', 'product_name', 'category']

    def list(self, request, *args, **kwargs):
        """Return paginated product list — served from Redis when available."""
        cache_key = build_product_list_key(request.query_params.dict())

        def fetch():
            qs   = self.filter_queryset(self.get_queryset())
            page = self.paginate_queryset(qs)
            if page is not None:
                serializer = self.get_serializer(page, many=True)
                return self.get_paginated_response(serializer.data).data
            return self.get_serializer(qs, many=True).data

        data, is_hit = get_or_set_cache(cache_key, fetch)
        return Response(data)

    def retrieve(self, request, *args, **kwargs):
        """Return a single product — served from Redis when available."""
        # get_object() handles 404 and permission check before we touch the cache
        instance  = self.get_object()
        cache_key = build_product_detail_key(instance.pk)

        def fetch():
            return self.get_serializer(instance).data

        data, is_hit = get_or_set_cache(cache_key, fetch)
        return Response(data)

    @extend_schema(
        summary='List distinct categories and subcategories',
        responses={200: {'type': 'object', 'additionalProperties': {'type': 'array', 'items': {'type': 'string'}}}},
    )
    @action(detail=False, methods=['get'], url_path='categories')
    def categories(self, request):
        """
        GET /api/v1/products/categories/
        Returns {category: [subcategory, ...]} — cached for 1 hour.
        Invalidated whenever a product is saved or deleted (via signals).
        """
        def fetch():
            rows = (
                Product.objects
                .values('category', 'subcategory')
                .distinct()
                .order_by('category', 'subcategory')
            )
            result: dict[str, list] = {}
            for row in rows:
                cat = row['category']
                sub = row['subcategory']
                if cat not in result:
                    result[cat] = []
                if sub and sub not in result[cat]:
                    result[cat].append(sub)
            return result

        data = get_cached_categories(fetch)
        return Response(data)


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

@extend_schema(tags=['Orders'])
class OrderViewSet(
    viewsets.GenericViewSet,
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
):
    """
    list:     GET  /api/v1/orders/       — own orders (admin sees all)
    create:   POST /api/v1/orders/       — authenticated
    retrieve: GET  /api/v1/orders/<id>/  — own order only
    """

    serializer_class   = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Orders.objects.all()
        return Orders.objects.filter(email=user.email)

    def perform_create(self, serializer):
        """Lock email to authenticated user and create initial status entry."""
        order = serializer.save(email=self.request.user.email)
        OrderUpdate.objects.create(
            order_id=order.order_id,
            update_desc='Order placed successfully.',
        )
        # Note: order confirmation email is sent when Paytm confirms payment
        # (in ecommerceapp.views.handlerequest), not at order creation.


# ---------------------------------------------------------------------------
# Contact form
# ---------------------------------------------------------------------------

@extend_schema(tags=['Contact'])
class ContactViewSet(viewsets.GenericViewSet, mixins.CreateModelMixin):
    """POST /api/v1/contact/ — public, fires async admin notification email."""

    serializer_class   = ContactSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        contact = serializer.save()

        # Fire-and-forget: notify admin asynchronously (does not block response)
        from ecommerceapp.tasks import send_contact_notification_email
        send_contact_notification_email.delay(contact.pk)

        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# Cart
# ---------------------------------------------------------------------------

@extend_schema(tags=['Cart'])
class CartViewSet(viewsets.GenericViewSet):
    """
    User-linked cart — one per authenticated user, created on first access.

    list:        GET    /api/v1/cart/
    add_item:    POST   /api/v1/cart/add/
    remove_item: DELETE /api/v1/cart/<item_id>/remove/
    update_item: PATCH  /api/v1/cart/<item_id>/update/
    clear:       DELETE /api/v1/cart/clear/
    """

    serializer_class   = CartSerializer
    permission_classes = [IsAuthenticated]

    def _get_cart(self):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        return cart

    def _cart_response(self, cart, status_code=status.HTTP_200_OK):
        return Response(CartSerializer(cart).data, status=status_code)

    @extend_schema(summary='Get cart', responses={200: CartSerializer})
    def list(self, request):
        return self._cart_response(self._get_cart())

    @extend_schema(
        summary='Add item to cart',
        request={'application/json': {
            'type': 'object',
            'properties': {
                'product_id': {'type': 'integer'},
                'quantity':   {'type': 'integer', 'default': 1},
            },
            'required': ['product_id'],
        }},
        responses={200: CartSerializer},
    )
    @action(detail=False, methods=['post'], url_path='add')
    def add_item(self, request):
        product_id = request.data.get('product_id')
        quantity   = int(request.data.get('quantity', 1))

        if not product_id:
            return Response({'error': 'product_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({'error': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, pk=product_id)
        cart    = self._get_cart()

        item, created = CartItem.objects.get_or_create(cart=cart, product=product)
        item.quantity = quantity if created else item.quantity + quantity
        item.save()
        return self._cart_response(cart)

    @extend_schema(summary='Remove item from cart', responses={200: CartSerializer})
    @action(detail=True, methods=['delete'], url_path='remove')
    def remove_item(self, request, pk=None):
        cart = self._get_cart()
        get_object_or_404(CartItem, pk=pk, cart=cart).delete()
        return self._cart_response(cart)

    @extend_schema(
        summary='Update item quantity',
        request={'application/json': {
            'type': 'object',
            'properties': {'quantity': {'type': 'integer'}},
            'required': ['quantity'],
        }},
        responses={200: CartSerializer},
    )
    @action(detail=True, methods=['patch'], url_path='update')
    def update_item(self, request, pk=None):
        cart     = self._get_cart()
        item     = get_object_or_404(CartItem, pk=pk, cart=cart)
        quantity = int(request.data.get('quantity', item.quantity))
        if quantity < 1:
            return Response({'error': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = quantity
        item.save()
        return self._cart_response(cart)

    @extend_schema(summary='Clear cart', responses={200: OpenApiResponse(description='Cart cleared.')})
    @action(detail=False, methods=['delete'], url_path='clear')
    def clear(self, request):
        self._get_cart().items.all().delete()
        return Response({'message': 'Cart cleared.'}, status=status.HTTP_200_OK)


# ---------------------------------------------------------------------------
# Auth views
# ---------------------------------------------------------------------------

@extend_schema(tags=['Auth'])
class CustomTokenObtainPairView(TokenObtainPairView):
    """POST /api/v1/auth/login/ — custom SimpleJWT login accepting email or username."""
    serializer_class = CustomTokenObtainPairSerializer


@extend_schema(tags=['Auth'])
class RegisterView(generics.CreateAPIView):
    """POST /api/v1/auth/register/ — public user registration."""
    serializer_class   = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {'message': 'Account created successfully. Please log in.', 'user': UserSerializer(user).data},
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=['Auth'])
class MeView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/v1/auth/me/ — read or update own profile."""
    serializer_class   = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


@extend_schema(tags=['Auth'])
class LogoutView(generics.GenericAPIView):
    """POST /api/v1/auth/logout/ — blacklist JWT refresh token."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request={'application/json': {
            'type': 'object',
            'properties': {'refresh': {'type': 'string'}},
            'required': ['refresh'],
        }},
        responses={200: OpenApiResponse(description='Logged out successfully.')},
    )
    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'refresh token is required.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)
        except Exception:
            return Response({'error': 'Invalid or expired token.'}, status=status.HTTP_400_BAD_REQUEST)


# ---------------------------------------------------------------------------
# AI Features Views — Semantic Search & RAG Chatbot
# ---------------------------------------------------------------------------
from rest_framework.views import APIView
from django.db import connection
from django.http import StreamingHttpResponse
from django.core.cache import cache
from pgvector.django import CosineDistance
import numpy as np
import json
import requests
import logging

ai_logger = logging.getLogger('ecommerceapp.tasks')

# Module-level model caching
_embedding_model = None

def get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        from sentence_transformers import SentenceTransformer
        _embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
    return _embedding_model


def get_query_embedding(query_text: str) -> list[float]:
    """Generates a 384-dimensional query vector using local MiniLM model."""
    model = get_embedding_model()
    return model.encode(query_text).tolist()


def perform_cosine_search(query_vector: list[float], limit: int = 6) -> list:
    """
    Search products using pgvector on Postgres, with numpy-based memory fallback on SQLite.
    """
    is_postgres = connection.vendor == 'postgresql'

    if is_postgres:
        return list(
            Product.objects
            .filter(embedding__isnull=False)
            .annotate(similarity=1.0 - CosineDistance('embedding', query_vector))
            .filter(similarity__gt=0.25)
            .order_by('-similarity')[:limit]
        )
    else:
        # Local memory fallback for SQLite development
        products = Product.objects.filter(embedding__isnull=False)
        scored_products = []
        
        a = np.array(query_vector)
        norm_a = np.linalg.norm(a)
        
        for p in products:
            emb = p.embedding
            if isinstance(emb, str):
                try:
                    emb = json.loads(emb)
                except:
                    continue
            if not emb:
                continue

            b = np.array(emb)
            norm_b = np.linalg.norm(b)
            if norm_a == 0 or norm_b == 0:
                continue
                
            similarity = np.dot(a, b) / (norm_a * norm_b)
            if similarity > 0.25:
                p.similarity = similarity
                scored_products.append((p, similarity))

        scored_products.sort(key=lambda x: x[1], reverse=True)
        return [p for p, _ in scored_products[:limit]]


@extend_schema(tags=['AI Features'])
class SemanticSearchView(APIView):
    """
    GET /api/v1/products/semantic-search/?q=...
    Public endpoint: computes embedding for query 'q' and returns top products by cosine similarity.
    Works natively on Postgres (pgvector) and has a CPU-numpy fallback for SQLite.
    """
    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[OpenApiParameter(name='q', description='Search query', required=True, type=str)],
        responses={200: ProductSerializer(many=True)},
    )
    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if not query:
            return Response({'error': 'Query parameter q is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            query_vector = get_query_embedding(query)
            results = perform_cosine_search(query_vector, limit=6)
            serializer = ProductSerializer(results, many=True, context={'request': request})
            return Response(serializer.data)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@extend_schema(tags=['AI Features'])
class ChatView(APIView):
    """
    POST /api/v1/chat/
    RAG support chatbot. Streams response using Server-Sent Events (SSE).
    Supports session memory stored in Redis and tool-calling for order lookups.
    """
    permission_classes = [AllowAny] # let anonymous users start chats; tools require auth check

    @extend_schema(
        request={'application/json': {
            'type': 'object',
            'properties': {
                'message': {'type': 'string'},
                'history': {'type': 'array', 'items': {'type': 'object'}},
            },
            'required': ['message'],
        }},
        responses={200: OpenApiResponse(description='Streaming SSE event response.')},
    )
    def post(self, request):
        data = request.data
        message = data.get('message', '').strip()
        history = data.get('history', []) # list of {"role": "user/assistant", "content": "..."}

        if not message:
            return Response({'error': 'message is required.'}, status=status.HTTP_400_BAD_REQUEST)

        api_key = getattr(settings, 'GROQ_API_KEY', '')
        if not api_key:
            # yield an error stream immediately
            def error_generator():
                yield f"data: {json.dumps({'error': 'GROQ_API_KEY is not configured in backend settings.'})}\n\n"
            return StreamingHttpResponse(error_generator(), content_type='text/event-stream')

        # ── 1. Retrieve RAG Context (FAQ + Product matching) ─────────────────
        context_chunks = []
        try:
            query_vector = get_query_embedding(message)
            
            # Fetch Knowledge base FAQs
            is_postgres = connection.vendor == 'postgresql'
            if is_postgres:
                faq_matches = (
                    KnowledgeChunk.objects
                    .filter(embedding__isnull=False)
                    .annotate(similarity=1.0 - CosineDistance('embedding', query_vector))
                    .filter(similarity__gt=0.3)
                    .order_by('-similarity')[:3]
                )
            else:
                # SQLite memory fallback for FAQ chunks
                chunks = KnowledgeChunk.objects.filter(embedding__isnull=False)
                faq_scored = []
                a = np.array(query_vector)
                norm_a = np.linalg.norm(a)
                for chunk in chunks:
                    emb = chunk.embedding
                    if isinstance(emb, str):
                        try: emb = json.loads(emb)
                        except: continue
                    b = np.array(emb)
                    norm_b = np.linalg.norm(b)
                    if norm_a == 0 or norm_b == 0: continue
                    sim = np.dot(a, b) / (norm_a * norm_b)
                    if sim > 0.3:
                        faq_scored.append((chunk, sim))
                faq_scored.sort(key=lambda x: x[1], reverse=True)
                faq_matches = [c for c, _ in faq_scored[:3]]

            for chunk in faq_matches:
                title = chunk.metadata.get('title', 'Policy')
                context_chunks.append(f"[{chunk.source_type}] {title}: {chunk.content}")

            # Fetch matching products context
            product_matches = perform_cosine_search(query_vector, limit=3)
            for prod in product_matches:
                context_chunks.append(
                    f"[PRODUCT] {prod.product_name} | Category: {prod.category} | "
                    f"Price: ₹{prod.price} | Desc: {prod.desc}"
                )

        except Exception as e:
            ai_logger.error("RAG Context retrieval failure: %s", e)

        context_text = "\n\n".join(context_chunks)

        # ── 2. Construct System Prompt & Tool Schemas ────────────────────────
        system_prompt = (
            "You are ShopyCart's helpful, polite AI customer support chatbot.\n"
            "You can assist customers with search products, store policies, or tracking their orders.\n\n"
            "Guardrails:\n"
            "- Answer questions ONLY using the retrieved context below.\n"
            "- If the context doesn't contain the answer, say: 'I am sorry, I don't have that information. "
            "Is there anything else I can help you with?' Do NOT hallucinate.\n"
            "- Keep answers brief and professional.\n\n"
            f"Retrieved Store Context:\n{context_text}"
        )

        messages = [{"role": "system", "content": system_prompt}]
        
        # Append recent history (limit to last 10 messages for token context window)
        for h in history[-10:]:
            messages.append({"role": h.get("role", "user"), "content": h.get("content", "")})
            
        messages.append({"role": "user", "content": message})

        # Tool definition schema
        tools = [
            {
                "type": "function",
                "function": {
                    "name": "get_order_status",
                    "description": "Look up the payment and shipping status of an order using its order_id.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "order_id": {
                                "type": "integer",
                                "description": "The unique order ID number.",
                            }
                        },
                        "required": ["order_id"],
                    }
                }
            }
        ]

        def stream_generator():
            try:
                # ── 3. Tool Routing Call (Non-Streaming first to check for tool calls) ──
                groq_url = "https://api.groq.com/openai/v1/chat/completions"
                headers = {
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                }
                
                payload = {
                    "model": "llama-3.1-8b-instant",
                    "messages": messages,
                    "temperature": 0.1,
                    "max_tokens": 1024,
                    "tools": tools,
                    "tool_choice": "auto",
                }

                init_res = requests.post(groq_url, headers=headers, json=payload, timeout=8)
                init_data = init_res.json()

                if init_res.status_code != 200:
                    yield f"data: {json.dumps({'error': init_data.get('error', {}).get('message', 'Groq API error')})}\n\n"
                    return

                choice = init_data["choices"][0]["message"]
                tool_calls = choice.get("tool_calls", [])

                if tool_calls:
                    # Model requested order lookup tool
                    tool_call = tool_calls[0]
                    func_name = tool_call["function"]["name"]
                    func_args = json.loads(tool_call["function"]["value"] if "value" in tool_call["function"] else tool_call["function"]["arguments"])

                    if func_name == "get_order_status":
                        order_id = func_args.get("order_id")
                        
                        # Auth Guard Check
                        if not request.user.is_authenticated:
                            # Prompt to sign in
                            yield f"data: {json.dumps({'text': 'To check your order status, please sign in to your ShopyCart account first.'})}\n\n"
                            return

                        try:
                            # Look up order scoped strictly to authenticated user email
                            order = Orders.objects.prefetch_related('orderupdate_set').get(
                                order_id=order_id,
                                email=request.user.email,
                            )
                            # Get latest tracking update
                            updates = order.orderupdate_set.all().order_by('-timestamp')
                            latest_status = updates[0].update_desc if updates.exists() else "No updates yet"
                            
                            tool_result = (
                                f"Order #{order_id} Details:\n"
                                f"- Amount: ₹{order.amount}\n"
                                f"- Payment Status: {order.paymentstatus}\n"
                                f"- Tracking Status: {latest_status}\n"
                                f"- Order Created: {order.created_at.strftime('%Y-%m-%d')}"
                            )
                        except Orders.DoesNotExist:
                            tool_result = f"Error: Order #{order_id} was not found or access denied."

                        # Append tool invocation trace to messages
                        messages.append(choice)
                        messages.append({
                            "role": "tool",
                            "tool_call_id": tool_call["id"],
                            "name": func_name,
                            "content": tool_result,
                        })

                        # Execute streaming completion with tool result added
                        payload["messages"] = messages
                        payload["stream"] = True
                        payload.pop("tools", None)
                        payload.pop("tool_choice", None)

                        stream_res = requests.post(groq_url, headers=headers, json=payload, stream=True, timeout=12)
                        for line in stream_res.iter_lines():
                            if not line: continue
                            decoded_line = line.decode('utf-8')
                            if decoded_line.startswith("data: "):
                                if "[DONE]" in decoded_line: break
                                try:
                                    chunk = json.loads(decoded_line[6:])
                                    token = chunk["choices"][0]["delta"].get("content", "")
                                    if token:
                                        yield f"data: {json.dumps({'text': token})}\n\n"
                                except:
                                    continue
                    else:
                        yield f"data: {json.dumps({'text': 'Unknown function request.'})}\n\n"
                else:
                    # No tool call; stream text directly
                    # To save an extra API request, we just output the non-streamed text we already retrieved
                    full_text = choice.get("content", "")
                    if full_text:
                        # Yield in chunks of characters to mimic streaming behavior instantly
                        chunk_size = 5
                        for i in range(0, len(full_text), chunk_size):
                            yield f"data: {json.dumps({'text': full_text[i:i+chunk_size]})}\n\n"

            except Exception as e:
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

        return StreamingHttpResponse(stream_generator(), content_type='text/event-stream')

