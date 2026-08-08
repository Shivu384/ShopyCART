"""
Root URL configuration for the ecommerce backend.

URL namespaces:
  /               → Legacy Django template views (preserved from Phase 0)
  /auth/          → Legacy authcart template views
  /api/v1/        → REST API (DRF)
  /api/schema/    → OpenAPI schema (JSON)
  /api/docs/      → Swagger UI (interactive docs)
  /admin/         → Django admin
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from api.health import health_liveness, health_readiness

urlpatterns = [
    # ── Health checks (liveness + readiness probes for K8s / UptimeRobot) ────
    path('health/',       health_liveness,   name='health-live'),
    path('health/ready/', health_readiness,  name='health-ready'),

    # Django admin
    path('admin/', admin.site.urls),

    # ── Legacy template views (Phase 0 — preserved intact) ─────────────────
    path('',      include('ecommerceapp.urls')),
    path('auth/', include('authcart.urls')),

    # ── REST API ────────────────────────────────────────────────────────────
    path('api/v1/', include('api.urls')),

    # ── OpenAPI / Swagger UI ────────────────────────────────────────────────
    # /api/schema/ → raw OpenAPI JSON (used by Swagger UI + external tooling)
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    # /api/docs/   → interactive Swagger UI
    path('api/docs/',   SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),

] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)