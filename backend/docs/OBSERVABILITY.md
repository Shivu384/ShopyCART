# Observability — ShopyCart

This document describes the monitoring, logging, and error tracking strategy for the ShopyCart backend.

---

## Overview

The observability stack consists of four layers:

| Layer | Tool | Purpose |
|-------|------|---------|
| **Error tracking** | Sentry | Capture unhandled exceptions in production, with stack traces linked to git commits |
| **Structured logging** | python-json-logger | JSON-formatted logs readable by any log aggregation tool |
| **Request correlation** | `X-Request-ID` middleware | Trace a single user request through Django, Celery, and nginx logs |
| **Health probes** | `/health/` + `/health/ready/` | Kubernetes liveness/readiness, UptimeRobot uptime monitoring |

---

## 1. Sentry Error Tracking

### Setup

1. Create a free Sentry account at [sentry.io](https://sentry.io)
2. Create a new **Django** project → copy the DSN
3. Add to `backend/.env`:
   ```
   SENTRY_DSN=https://your-key@o123456.ingest.sentry.io/789
   ```

Sentry is initialized in `settings.py` and is **completely disabled** when `SENTRY_DSN` is empty (safe for local dev).

### What gets captured

- Unhandled exceptions in Django views
- Unhandled exceptions in Celery tasks
- Slow database queries (via `traces_sample_rate`)
- Redis errors via the `RedisIntegration`

### Configuration choices

```python
sentry_sdk.init(
    release=GIT_COMMIT,         # Links errors to the exact git commit
    environment='production',   # Filters by environment in Sentry dashboard
    traces_sample_rate=0.1,     # Capture 10% of requests for performance tracing
    send_default_pii=False,     # Strip user emails/IPs (GDPR compliance)
)
```

> **Interview talking point**: "I set `traces_sample_rate=0.1` in production — capturing 100% of traces is expensive and generates too much data. 10% gives statistically significant performance data while keeping Sentry costs near zero on the free tier."

---

## 2. Structured JSON Logging

### Why JSON logs?

Plain-text logs like `INFO 2024-01-15 Processing order #42` are human-readable but:
- **Not searchable** programmatically (what if you want all errors for user X?)
- **Not parseable** by log aggregation tools (Datadog, Loki, CloudWatch Logs Insights)

JSON logs solve this:
```json
{
  "asctime": "2024-01-15T10:30:00Z",
  "levelname": "ERROR",
  "name": "ecommerceapp.views",
  "message": "Payment processing failed",
  "order_id": 42,
  "request_id": "8f14e45f-ceea-467a-a866-098da28b89e7"
}
```

### Configuration

In `settings.py`, the `LOGGING` dict uses `python-json-logger` in production (`DEBUG=False`) and a human-readable verbose formatter in development (`DEBUG=True`). No code changes needed — the formatter switches based on the `DEBUG` flag.

---

## 3. Request ID Correlation

### The Problem

A `PlaceOrder` request triggers:
1. A Django view (order creation)
2. A Celery task (email notification)
3. A second Celery task (PDF invoice generation)
4. A cache invalidation signal

Without a correlation ID, these 4 log lines are interleaved with logs from other concurrent requests — impossible to untangle.

### The Solution

`RequestIDMiddleware` (in `ecommerceapp/request_id_middleware.py`):
1. Reads `X-Request-ID` from the incoming HTTP header (set by nginx or the frontend)
2. If not present, generates a UUID4
3. Stores it in **thread-local** so it's accessible anywhere in the current thread without passing it as a parameter
4. Echoes it back in the response `X-Request-ID` header

### Usage

To include the request ID in a log message:
```python
from ecommerceapp.request_id_middleware import get_current_request_id
import logging

logger = logging.getLogger(__name__)

logger.info("Processing payment", extra={"request_id": get_current_request_id()})
```

### Tracing across logs

```bash
# Find all log lines for a single request
docker-compose logs backend | grep '"request_id": "8f14e45f-ceea-467a-a866-098da28b89e7"'
```

---

## 4. Health Endpoints

### `GET /health/` — Liveness

- Returns `200 {"status": "ok"}` **always**, as long as the process is alive
- Makes **no database or cache calls**
- Used by Kubernetes liveness probe — failure triggers container restart
- Used by UptimeRobot basic uptime monitoring

### `GET /health/ready/` — Readiness

- Checks **database** via `connection.ensure_connection()`
- Checks **Redis/cache** via `cache.set()` + `cache.get()`
- Returns `200 {"status": "ready"}` if both pass
- Returns `503 {"status": "degraded", "checks": {...}}` if either fails
- Used by Kubernetes readiness probe — failure removes pod from Service endpoints (stops traffic) without restarting it

### Why two separate endpoints?

| Scenario | Liveness | Readiness |
|----------|----------|-----------|
| Process is alive | ✅ 200 | — |
| DB temporarily unreachable | ✅ 200 (no restart) | ❌ 503 (stop traffic) |
| Process deadlock / OOM | ❌ fails (triggers restart) | — |

---

## 5. UptimeRobot Setup

1. Create a free account at [uptimerobot.com](https://uptimerobot.com)
2. Add a new **HTTP(s)** monitor:
   - URL: `https://your-backend.onrender.com/health/ready/`
   - Monitoring interval: **5 minutes**
   - Alert contacts: your email
3. Add a second monitor for the frontend:
   - URL: `https://your-frontend.vercel.app/`
   - Monitoring interval: **5 minutes**

UptimeRobot will send an alert email if the readiness endpoint returns non-200, which catches:
- Database connectivity issues
- Redis downtime
- Process crashes (before Render restarts the service)
