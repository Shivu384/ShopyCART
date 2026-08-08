"""
Serializers for the ShopyCart REST API.

Hierarchy:
  Auth       : RegisterSerializer, UserSerializer
  Products   : ProductSerializer
  Orders     : OrderUpdateSerializer, OrderSerializer
  Cart       : CartItemSerializer, CartSerializer
  Contact    : ContactSerializer
"""
from django.contrib.auth.models import User
from rest_framework import serializers

from ecommerceapp.models import (
    Product, Orders, OrderUpdate, Contact, Cart, CartItem
)


from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


# ---------------------------------------------------------------------------
# Auth serializers
# ---------------------------------------------------------------------------

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom SimpleJWT token serializer allowing login with email or username."""
    username_field = 'username'

    def validate(self, attrs):
        # Support email field sent from frontend
        username_or_email = attrs.get('username') or attrs.get('email')
        if username_or_email:
            attrs['username'] = username_or_email.lower().strip()

        data = super().validate(attrs)
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
        }
        return data


class RegisterSerializer(serializers.Serializer):
    """Public registration — creates an active User with email as username."""

    email    = serializers.EmailField(required=True)
    password = serializers.CharField(
        write_only=True, min_length=8,
        style={'input_type': 'password'},
        help_text='Minimum 8 characters.',
    )
    password2 = serializers.CharField(
        write_only=True,
        style={'input_type': 'password'},
        help_text='Repeat password for confirmation.',
    )
    first_name = serializers.CharField(max_length=50, required=False, default='')
    last_name  = serializers.CharField(max_length=50, required=False, default='')

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value

    def validate(self, data):
        if data['password'] != data['password2']:
            raise serializers.ValidationError({'password': 'Passwords must match.'})
        return data

    def create(self, validated_data):
        email = validated_data['email']
        # Keep consistent with existing authcart convention: username == email
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', ''),
            is_active=True,   # API registrations are active immediately
        )
        return user


class UserSerializer(serializers.ModelSerializer):
    """Read/update own profile — used at /api/v1/auth/me/."""

    class Meta:
        model  = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'date_joined']
        read_only_fields = ['id', 'username', 'date_joined']


# ---------------------------------------------------------------------------
# Product serializer
# ---------------------------------------------------------------------------

class ProductSerializer(serializers.ModelSerializer):
    """Full product representation. image returns absolute URL when available."""

    image = serializers.ImageField(use_url=True)
    similarity_score = serializers.SerializerMethodField(required=False)

    class Meta:
        model  = Product
        fields = [
            'id', 'product_name', 'category', 'subcategory',
            'price', 'desc', 'image', 'similarity_score',
        ]

    def get_similarity_score(self, obj):
        # returns similarity from pgvector annotate or SQLite memory fallback
        score = getattr(obj, 'similarity', None)
        if score is not None:
            return round(float(score), 4)
        return None



# ---------------------------------------------------------------------------
# Order serializers
# ---------------------------------------------------------------------------

class OrderUpdateSerializer(serializers.ModelSerializer):
    """Timeline entry for an order — read-only from the API side."""

    class Meta:
        model  = OrderUpdate
        fields = ['update_id', 'update_desc', 'delivered', 'timestamp']
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    """
    Create: client sends name, address, phone, items_json.
    Read: includes nested order updates timeline.
    email is set server-side from request.user — never trusted from client.
    """

    updates = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model  = Orders
        fields = [
            'order_id', 'items_json', 'amount',
            'name', 'email',
            'address1', 'address2', 'city', 'state', 'zip_code', 'phone',
            'oid', 'amountpaid', 'paymentstatus',
            'created_at', 'updates',
        ]
        read_only_fields = [
            'order_id', 'email', 'oid',
            'amountpaid', 'paymentstatus', 'created_at',
        ]

    def get_updates(self, obj):
        qs = OrderUpdate.objects.filter(order_id=obj.order_id)
        return OrderUpdateSerializer(qs, many=True).data


# ---------------------------------------------------------------------------
# Cart serializers
# ---------------------------------------------------------------------------

class CartItemSerializer(serializers.ModelSerializer):
    """One line item inside a cart — product details inlined for the frontend."""

    product  = ProductSerializer(read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model  = CartItem
        fields = ['id', 'product', 'quantity', 'subtotal']

    def get_subtotal(self, obj):
        return obj.product.price * obj.quantity


class CartSerializer(serializers.ModelSerializer):
    """Full cart with items, computed total and item count."""

    items      = CartItemSerializer(many=True, read_only=True)
    total      = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()

    class Meta:
        model  = Cart
        fields = ['id', 'items', 'item_count', 'total', 'updated_at']
        read_only_fields = fields

    def get_total(self, obj):
        return sum(
            item.product.price * item.quantity
            for item in obj.items.select_related('product')
        )

    def get_item_count(self, obj):
        return obj.items.count()


# ---------------------------------------------------------------------------
# Contact serializer
# ---------------------------------------------------------------------------

class ContactSerializer(serializers.ModelSerializer):
    """Public contact form submission — write-only (no GET endpoint)."""

    class Meta:
        model  = Contact
        fields = ['id', 'name', 'email', 'desc', 'phonenumber']
        read_only_fields = ['id']
