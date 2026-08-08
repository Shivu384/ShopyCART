"""
backend/api/health.py — Health check endpoints for Kubernetes probes and UptimeRobot.

Endpoints:
  GET /health/        → Liveness:  always 200 if the process is alive (no external checks)
  GET /health/ready/  → Readiness: checks DB + Redis; returns 503 if either is down

Why two separate endpoints?
  Kubernetes uses BOTH:
  - Liveness:  if this fails → container is RESTARTED (fixes deadlocks)
  - Readiness: if this fails → pod is REMOVED from Service endpoints (stops receiving traffic)
  A DB hiccup should trigger readiness failure (stop traffic) but NOT liveness (don't restart).
"""
import logging
from django.http import JsonResponse
from django.db import connection
from django.core.cache import cache

logger = logging.getLogger(__name__)


def health_liveness(request):
    """
    GET /health/
    Liveness probe — checks only that the Django process is alive.
    Makes NO external calls. Returns 200 immediately.
    """
    return JsonResponse({"status": "ok"}, status=200)


def health_readiness(request):
    """
    GET /health/ready/
    Readiness probe — checks DB and Redis connectivity.
    Returns 503 if either dependency is unavailable.
    Used by Kubernetes to gate traffic and by UptimeRobot for uptime monitoring.
    """
    checks = {}
    healthy = True

    # ── Database check ────────────────────────────────────────────────────────
    try:
        connection.ensure_connection()
        checks["database"] = "ok"
    except Exception as e:
        logger.error("Health readiness: database check failed: %s", e)
        checks["database"] = f"error: {type(e).__name__}"
        healthy = False

    # ── Redis / cache check ───────────────────────────────────────────────────
    try:
        cache.set("_health_check", "1", timeout=5)
        val = cache.get("_health_check")
        if val != "1":
            raise ValueError("Cache read returned unexpected value")
        checks["cache"] = "ok"
    except Exception as e:
        logger.error("Health readiness: cache check failed: %s", e)
        checks["cache"] = f"error: {type(e).__name__}"
        healthy = False

    status = 200 if healthy else 503
    return JsonResponse({"status": "ready" if healthy else "degraded", "checks": checks}, status=status)
