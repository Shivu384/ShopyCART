"""
ViewSets and API views for the ShopyCart REST API.

Structure:
  ProductViewSet   — CRUD, public read / admin write
  OrderViewSet     — user-scoped list + create + retrieve
  ContactViewSet   — public POST only
  CartViewSet      — authenticated: get cart, add/remove/update/clear items
  RegisterView     — public user registration
  MeView           — authenticated: read / update own profile
  LogoutView       — blacklist JWT refresh token
"""
from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User

from rest_framework import viewsets, generics, mixins, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiResponse

from ecommerceapp.models import Product, Orders, OrderUpdate, Contact, Cart, CartItem

from .serializers import (
    ProductSerializer, OrderSerializer, ContactSerializer,
    CartSerializer, CartItemSerializer,
    RegisterSerializer, UserSerializer,
)
from .permissions import IsAdminOrReadOnly, IsOwner
from .filters import ProductFilter


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

@extend_schema(tags=['Products'])
class ProductViewSet(viewsets.ModelViewSet):
    """
    list:   GET  /api/v1/products/         — public, paginated + filterable
    detail: GET  /api/v1/products/<id>/    — public
    create: POST /api/v1/products/         — admin only
    update: PUT/PATCH /api/v1/products/<id>/ — admin only
    delete: DELETE    /api/v1/products/<id>/ — admin only
    """

    queryset           = Product.objects.all().order_by('product_name')
    serializer_class   = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_class    = ProductFilter
    search_fields      = ['product_name', 'desc']
    ordering_fields    = ['price', 'product_name', 'category']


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
        """Lock email to the authenticated user; create initial OrderUpdate."""
        order = serializer.save(email=self.request.user.email)
        OrderUpdate.objects.create(
            order_id=order.order_id,
            update_desc='Order placed successfully.',
        )


# ---------------------------------------------------------------------------
# Contact form
# ---------------------------------------------------------------------------

@extend_schema(tags=['Contact'])
class ContactViewSet(viewsets.GenericViewSet, mixins.CreateModelMixin):
    """
    create: POST /api/v1/contact/  — public, no auth required
    """

    serializer_class   = ContactSerializer
    permission_classes = [AllowAny]


# ---------------------------------------------------------------------------
# Cart
# ---------------------------------------------------------------------------

@extend_schema(tags=['Cart'])
class CartViewSet(viewsets.GenericViewSet):
    """
    User-linked cart — one cart per authenticated user, created on first access.

    list:              GET    /api/v1/cart/                — view cart
    add_item:          POST   /api/v1/cart/add/            — add or increment a product
    remove_item:       DELETE /api/v1/cart/<item_id>/remove/ — remove one line item
    update_item:       PATCH  /api/v1/cart/<item_id>/update/ — set quantity for a line item
    clear:             DELETE /api/v1/cart/clear/          — empty the entire cart
    """

    serializer_class   = CartSerializer
    permission_classes = [IsAuthenticated]

    # ── helpers ──────────────────────────────────────────────────────────────

    def _get_cart(self):
        cart, _ = Cart.objects.get_or_create(user=self.request.user)
        return cart

    def _cart_response(self, cart, status_code=status.HTTP_200_OK):
        return Response(CartSerializer(cart).data, status=status_code)

    # ── endpoints ────────────────────────────────────────────────────────────

    @extend_schema(
        summary='Get cart',
        responses={200: CartSerializer},
    )
    def list(self, request):
        """Return the current user's cart (creates one if it doesn't exist)."""
        return self._cart_response(self._get_cart())

    @extend_schema(
        summary='Add item to cart',
        request={
            'application/json': {
                'type': 'object',
                'properties': {
                    'product_id': {'type': 'integer'},
                    'quantity':   {'type': 'integer', 'default': 1},
                },
                'required': ['product_id'],
            }
        },
        responses={200: CartSerializer},
    )
    @action(detail=False, methods=['post'], url_path='add')
    def add_item(self, request):
        """Add a product to the cart, or increment quantity if already present."""
        product_id = request.data.get('product_id')
        quantity   = int(request.data.get('quantity', 1))

        if not product_id:
            return Response({'error': 'product_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({'error': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        product = get_object_or_404(Product, pk=product_id)
        cart    = self._get_cart()

        item, created = CartItem.objects.get_or_create(cart=cart, product=product)
        if not created:
            item.quantity += quantity
        else:
            item.quantity = quantity
        item.save()

        return self._cart_response(cart, status.HTTP_200_OK)

    @extend_schema(
        summary='Remove item from cart',
        responses={200: CartSerializer},
    )
    @action(detail=True, methods=['delete'], url_path='remove')
    def remove_item(self, request, pk=None):
        """Remove a single CartItem by its ID."""
        cart = self._get_cart()
        item = get_object_or_404(CartItem, pk=pk, cart=cart)
        item.delete()
        return self._cart_response(cart)

    @extend_schema(
        summary='Update item quantity',
        request={
            'application/json': {
                'type': 'object',
                'properties': {'quantity': {'type': 'integer'}},
                'required': ['quantity'],
            }
        },
        responses={200: CartSerializer},
    )
    @action(detail=True, methods=['patch'], url_path='update')
    def update_item(self, request, pk=None):
        """Set an exact quantity for a CartItem."""
        cart     = self._get_cart()
        item     = get_object_or_404(CartItem, pk=pk, cart=cart)
        quantity = int(request.data.get('quantity', item.quantity))

        if quantity < 1:
            return Response({'error': 'Quantity must be at least 1.'}, status=status.HTTP_400_BAD_REQUEST)

        item.quantity = quantity
        item.save()
        return self._cart_response(cart)

    @extend_schema(
        summary='Clear cart',
        responses={200: OpenApiResponse(description='Cart cleared.')},
    )
    @action(detail=False, methods=['delete'], url_path='clear')
    def clear(self, request):
        """Delete all items in the user's cart."""
        self._get_cart().items.all().delete()
        return Response({'message': 'Cart cleared.'}, status=status.HTTP_200_OK)


# ---------------------------------------------------------------------------
# Auth views
# ---------------------------------------------------------------------------

@extend_schema(tags=['Auth'])
class RegisterView(generics.CreateAPIView):
    """
    POST /api/v1/auth/register/
    Public — create a new user account.
    Returns the created user (no token — call /auth/login/ to get tokens).
    """
    serializer_class   = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'message': 'Account created successfully. Please log in.',
                'user': UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


@extend_schema(tags=['Auth'])
class MeView(generics.RetrieveUpdateAPIView):
    """
    GET   /api/v1/auth/me/  — return own profile
    PATCH /api/v1/auth/me/  — update first_name, last_name, email
    """
    serializer_class   = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


@extend_schema(tags=['Auth'])
class LogoutView(generics.GenericAPIView):
    """
    POST /api/v1/auth/logout/
    Blacklists the provided refresh token, effectively logging the user out.
    Body: { "refresh": "<refresh_token>" }
    """
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request={
            'application/json': {
                'type': 'object',
                'properties': {'refresh': {'type': 'string'}},
                'required': ['refresh'],
            }
        },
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
