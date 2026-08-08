"""
URL configuration for the ShopyCart REST API  (mounted at /api/v1/).

Router-generated URLs:
  products/              ProductViewSet  (list, create)
  products/<id>/         ProductViewSet  (retrieve, update, destroy)
  orders/                OrderViewSet    (list, create)
  orders/<id>/           OrderViewSet    (retrieve)
  contact/               ContactViewSet  (create)
  cart/                  CartViewSet     (list)
  cart/add/              CartViewSet.add_item
  cart/<id>/remove/      CartViewSet.remove_item
  cart/<id>/update/      CartViewSet.update_item
  cart/clear/            CartViewSet.clear

Manual auth URLs:
  auth/register/         RegisterView
  auth/login/            TokenObtainPairView  (returns access + refresh)
  auth/refresh/          TokenRefreshView     (returns new access token)
  auth/logout/           LogoutView           (blacklists refresh token)
  auth/me/               MeView               (GET own profile / PATCH update)
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import views

router = DefaultRouter()
router.register('products', views.ProductViewSet, basename='product')
router.register('orders',   views.OrderViewSet,   basename='order')
router.register('contact',  views.ContactViewSet, basename='contact')
router.register('cart',     views.CartViewSet,    basename='cart')

urlpatterns = [
    # All router-generated endpoints
    path('', include(router.urls)),

    # ── AI Features ────────────────────────────────────────────────────────
    path('products/semantic-search/', views.SemanticSearchView.as_view(), name='product-semantic-search'),
    path('chat/',                     views.ChatView.as_view(),           name='api-chat'),

    # ── Authentication ─────────────────────────────────────────────────────
    path('auth/register/', views.RegisterView.as_view(),              name='api-register'),
    path('auth/login/',    views.CustomTokenObtainPairView.as_view(), name='token-obtain-pair'),
    path('auth/refresh/',  TokenRefreshView.as_view(),           name='token-refresh'),
    path('auth/logout/',   views.LogoutView.as_view(),           name='api-logout'),
    path('auth/me/',       views.MeView.as_view(),               name='api-me'),
]

