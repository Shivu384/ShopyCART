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

from rest_framework import viewsets, generics, mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from drf_spectacular.utils import extend_schema, OpenApiResponse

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
    RegisterSerializer, UserSerializer,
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
