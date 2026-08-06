"""
cache_utils.py — Reusable caching helpers for the ShopyCart backend.

Design:
  - All cache keys are namespaced under KEY_PREFIX (set in settings.CACHES).
  - Product list keys embed an MD5 hash of query params → unique per filter combo.
  - django-redis exposes delete_pattern() → safe pattern invalidation via Redis SCAN.
  - Thread-local state lets the CacheLoggingMiddleware report HIT/MISS per request.

Key patterns (all prefixed with KEY_PREFIX 'shopycart' by Django):
  products:list:<params_hash>   — paginated / filtered list responses
  products:detail:<product_id>  — single product detail
  products:categories           — distinct {category: [subcategories]} map

Interview talking points:
  - Why MD5 for list keys?  Stable, short, deterministic, collision-safe for URLs.
  - Why SCAN not KEYS?  KEYS blocks the Redis event loop; SCAN is iterative and safe.
  - Why not @cache_page?  DRF views return JSON, not full HTML; we cache data not bytes.
  - Why thread-local?     Middleware needs to know HIT/MISS without touching view code.
"""
import hashlib
import logging
import threading
from django.core.cache import cache
from django.conf import settings

logger = logging.getLogger(__name__)

# ── Cache key constants ────────────────────────────────────────────────────
PRODUCT_LIST_PREFIX = 'products:list'
PRODUCT_DETAIL_PREFIX = 'products:detail'
CATEGORIES_KEY = 'products:categories'

CACHE_TTL = getattr(settings, 'CACHE_TTL', 60 * 5)          # 5 min default
CATEGORIES_TTL = getattr(settings, 'CACHE_TTL', 300) * 12   # 1 hour (categories change rarely)

# ── Thread-local cache status (used by CacheLoggingMiddleware) ─────────────
_request_cache_state = threading.local()


def set_cache_status(status: str) -> None:
    """Record the first cache event (HIT or MISS) for the current request thread."""
    if not getattr(_request_cache_state, 'status', None):
        _request_cache_state.status = status


def get_cache_status() -> str | None:
    """Return the recorded status for this request (or None if not set)."""
    return getattr(_request_cache_state, 'status', None)


def clear_cache_status() -> None:
    """Reset at the start of every request (called by middleware)."""
    _request_cache_state.status = None


# ── Key builders ────────────────────────────────────────────────────────────

def build_product_list_key(query_params: dict) -> str:
    """
    Deterministic cache key from URL query parameters.

    Example: ?category=Electronics&page=2 → 'products:list:a3f9c1d8b7e62041'
    Sorted before hashing so ?a=1&b=2 and ?b=2&a=1 produce the same key.
    """
    canonical = '&'.join(f'{k}={v}' for k, v in sorted(query_params.items()))
    params_hash = hashlib.md5(canonical.encode(), usedforsecurity=False).hexdigest()[:16]
    return f'{PRODUCT_LIST_PREFIX}:{params_hash}'


def build_product_detail_key(product_id: int) -> str:
    return f'{PRODUCT_DETAIL_PREFIX}:{product_id}'


# ── Core cache helpers ───────────────────────────────────────────────────────

def get_or_set_cache(key: str, fetch_fn, ttl: int = CACHE_TTL):
    """
    Try to get `key` from cache. On miss, call fetch_fn() and store the result.

    Args:
        key:      Full cache key string.
        fetch_fn: Zero-argument callable → returns the data to cache.
        ttl:      Timeout in seconds.

    Returns:
        Tuple[data, is_hit]  —  data is the cached or freshly fetched value,
                                is_hit is True when served from cache.
    """
    cached = cache.get(key)
    if cached is not None:
        set_cache_status('HIT')
        logger.debug('[CACHE HIT]  %s', key)
        return cached, True

    set_cache_status('MISS')
    logger.debug('[CACHE MISS] %s', key)
    data = fetch_fn()
    if data is not None:
        cache.set(key, data, ttl)
    return data, False


# ── Invalidation helpers ─────────────────────────────────────────────────────

def invalidate_product_list_cache() -> None:
    """
    Delete all cached product list pages.

    Uses django-redis delete_pattern() which issues Redis SCAN — safe for production
    (non-blocking, iterative). Falls back to cache.clear() for non-Redis backends
    (e.g. LocMemCache in unit tests).
    """
    try:
        count = cache.delete_pattern(f'{PRODUCT_LIST_PREFIX}:*')
        logger.debug('[CACHE INVALIDATED] %s product list keys deleted', count)
    except AttributeError:
        # delete_pattern is a django-redis extension; not on LocMemCache
        cache.clear()
        logger.debug('[CACHE INVALIDATED] cache.clear() called (non-Redis backend)')


def invalidate_product_detail_cache(product_id: int) -> None:
    """Delete the cached detail for a single product."""
    key = build_product_detail_key(product_id)
    cache.delete(key)
    logger.debug('[CACHE INVALIDATED] product detail id=%s', product_id)


def invalidate_product_cache(product_id: int) -> None:
    """
    Full invalidation for one product: removes its detail key AND all list pages.
    Called by signals whenever a product is saved or deleted.
    """
    invalidate_product_detail_cache(product_id)
    invalidate_product_list_cache()


def invalidate_category_cache() -> None:
    """Delete the categories key (stale after any product save/delete)."""
    cache.delete(CATEGORIES_KEY)
    logger.debug('[CACHE INVALIDATED] categories key')


def get_cached_categories(fetch_fn):
    """
    Return {category: [subcategory, ...]} from cache or fetch fresh.
    TTL is longer (1 hour) because category structure changes infrequently.
    """
    cached = cache.get(CATEGORIES_KEY)
    if cached is not None:
        set_cache_status('HIT')
        logger.debug('[CACHE HIT]  %s', CATEGORIES_KEY)
        return cached

    set_cache_status('MISS')
    logger.debug('[CACHE MISS] %s', CATEGORIES_KEY)
    data = fetch_fn()
    cache.set(CATEGORIES_KEY, data, CATEGORIES_TTL)
    return data
