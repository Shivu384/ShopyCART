"""
middleware.py — CacheLoggingMiddleware for the ShopyCart backend.

Active only in DEBUG mode — has zero overhead in production.

What it does:
  1. Clears the per-request cache status before each request.
  2. After the view returns, reads the status recorded by cache_utils.get_or_set_cache().
  3. Adds an X-Cache: HIT|MISS header to the response (visible in browser DevTools).
  4. Logs the status to the console so you can verify caching is working.

How to verify:
  GET /api/v1/products/ → X-Cache: MISS   (first call, data fetched from DB)
  GET /api/v1/products/ → X-Cache: HIT    (second call, data served from Redis)
"""
import logging
import time
from django.conf import settings
from ecommerceapp.cache_utils import get_cache_status, clear_cache_status

logger = logging.getLogger('shopycart.cache')


class CacheLoggingMiddleware:
    """
    Adds X-Cache header and console log for each API request in DEBUG mode.
    Safe to include unconditionally — it reads settings.DEBUG on every request
    and skips all processing when DEBUG is False.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not settings.DEBUG:
            return self.get_response(request)

        clear_cache_status()
        t_start = time.monotonic()

        response = self.get_response(request)

        status = get_cache_status()
        elapsed_ms = (time.monotonic() - t_start) * 1000

        if status:
            response['X-Cache'] = status
            log_method = logger.info if status == 'MISS' else logger.debug
            log_method(
                '[CACHE %s] %s %s → HTTP %s  (%.1fms)',
                status,
                request.method,
                request.path,
                response.status_code,
                elapsed_ms,
            )

        return response
