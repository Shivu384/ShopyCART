"""
Custom permission classes for the ShopyCart API.
"""
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminOrReadOnly(BasePermission):
    """
    Allow public read access (GET, HEAD, OPTIONS).
    Restrict write operations (POST, PUT, PATCH, DELETE) to admin users only.

    Used for: ProductViewSet (anyone can browse products, only admin can create/update/delete).
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return request.user and request.user.is_staff


class IsOwner(BasePermission):
    """
    Object-level permission: only the user who owns an object can access it.

    The object must have an `email` field, or the view's queryset must already
    be filtered to the requesting user (preferred approach for Orders).
    """

    def has_object_permission(self, request, view, obj):
        # For Orders: compare obj.email to the authenticated user's email
        if hasattr(obj, 'email'):
            return obj.email == request.user.email
        # For Cart / CartItem: compare via cart.user
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'cart'):
            return obj.cart.user == request.user
        return False
