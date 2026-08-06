# Caching Strategy & Architecture

This document describes the caching implementation for the ShopyCart ecommerce backend, using Redis via `django-redis` as the cache store (compatible with Upstash).

---

## 🚀 Strategy Overview

We use an **Application-Level Cache-Aside** (Lazy Loading) pattern. Instead of caching entire HTML pages, we cache the serialized JSON responses of our API endpoints. This enables:
1. Faster response times (under 10ms for cache hits vs. 150-300ms for database queries).
2. Clean separation between data formatting (JSON) and presentation (Next.js frontend).
3. Highly granular cache invalidation.

---

## 🔑 Cache Keys & TTLs

| Cached Data | Key Format | TTL | Invalidation Trigger |
| :--- | :--- | :--- | :--- |
| **Product List (filtered/paginated)** | `shopycart:products:list:<md5_params_hash>` | 5 minutes (`300s`) | Any Product `post_save` or `post_delete` signal |
| **Product Detail** | `shopycart:products:detail:<product_id>` | 5 minutes (`300s`) | Modified Product `post_save` or `post_delete` signal |
| **Categories & Subcategories Map** | `shopycart:products:categories` | 1 hour (`3600s`) | Any Product `post_save` or `post_delete` signal |

### Why MD5 Hash for List Keys?
The product list API supports filtering by category, subcategory, price ranges, and search keywords.
To map these query parameters uniquely and deterministically to a cache key, we:
1. Sort the query parameter dictionary keys alphabetically (e.g. `?category=electronics&page=1` is canonicalized).
2. Join them into a query string: `category=electronics&page=1`.
3. Compute an MD5 checksum of the string and take the first 16 characters.
This prevents key collision, handles ordering variations (e.g., `?page=1&category=x` vs `?category=x&page=1`), and keeps keys short.

---

## 🔄 Cache Invalidation Flow

We use a **Write-Through Invalidation** mechanism powered by Django signals (`django.db.models.signals.post_save` and `post_delete`).

1. **Signals Hook**: In `ecommerceapp/signals.py`, we listen for changes to the `Product` model.
2. **Detail Invalidation**: When product ID `15` is updated, we call `cache.delete('shopycart:products:detail:15')`.
3. **List Invalidation**: Since a product update could change pagination order, prices, categories, or search matches, we invalidate all cached lists using a pattern-based match:
   ```python
   cache.delete_pattern('shopycart:products:list:*')
   ```
   *Note: `delete_pattern()` is a `django-redis` feature that uses the Redis `SCAN` command. This is safe for production, unlike `KEYS *` which blocks the Redis single-threaded event loop.*

---

## 🛠️ Verification & Monitoring (X-Cache Header)

To verify caching behavior in development, we added a custom `CacheLoggingMiddleware`. 
In `DEBUG` mode, this middleware:
- Inspects thread-local tracking to see if the request resulted in a cache `HIT` or `MISS`.
- Injects an `X-Cache` HTTP header into the response (visible in browser DevTools / Postman).
- Prints structured logs to the console:
  ```bash
  [CACHE MISS] GET /api/v1/products/ → HTTP 200 (145.2ms)
  [CACHE HIT]  GET /api/v1/products/ → HTTP 200 (4.8ms)
  ```

---

## 🗣️ Interview Q&A Cheatsheet

### Q: Why cache serializeable JSON data instead of Django's built-in `@cache_page` view decorator?
> `@cache_page` caches the entire HTTP response (including headers, cookies, and HTML template blocks). Since this project is moving to a headless monorepo where Django only serves a REST API, caching the raw serialized JSON data is more flexible. The Next.js frontend handles formatting, and we save server memory by not storing bloated HTML strings in Redis.

### Q: What is the risk of using `KEYS` for cache invalidation, and how did you solve it?
> Using the standard Redis `KEYS` command blocks the entire Redis server while it scans the keyspace, which degrades application performance. We solved this by using `django-redis`'s `delete_pattern` helper, which relies on the `SCAN` command. `SCAN` is non-blocking and works incrementally using cursors.

### Q: What happens if your Redis cache goes down? How does the app handle it?
> We configure the cache backend with `IGNORE_EXCEPTIONS: False` (or `True` depending on configuration resilience goals). In this setup, we handle redis-specific connection errors gracefully, or fallback to the database. Django sessions are stored in the cache (`SESSION_ENGINE = 'django.contrib.sessions.backends.cache'`), meaning Redis is a critical path for authentication. For a production environment, we would use a Redis cluster or replication to ensure high availability.
