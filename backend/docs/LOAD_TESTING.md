# Load Testing — ShopyCart

This document explains how to run load tests with Locust, how to interpret the results, and what to look for.

---

## Setup

```bash
# Install locust in a virtualenv (separate from the backend venv)
python -m venv locust-env
locust-env\Scripts\activate    # Windows PowerShell

pip install -r locust/requirements.txt
```

---

## Running Tests

### Interactive Web UI (recommended for exploration)

```bash
cd locust
locust -f locustfile.py --host=http://localhost:8000
# Open http://localhost:8089 in your browser
# Set: Users=50, Spawn rate=5, then click Start
```

### Headless CLI (for CI / documented benchmarks)

```bash
# Storefront user scenario — 100 concurrent users, 3-min run
locust -f locust/locustfile.py \
  --host=http://localhost:8000 \
  --users=100 --spawn-rate=5 --run-time=3m \
  --headless \
  --only-summary \
  --html=locust/report_storefront.html

# Semantic search stress test — 30 concurrent users
locust -f locust/locustfile.py \
  --host=http://localhost:8000 \
  --users=30 --spawn-rate=3 --run-time=2m \
  --headless \
  --tags semantic-search \
  --only-summary \
  --html=locust/report_semantic.html
```

---

## Test Scenarios

### `StorefrontUser` — Realistic Shopping Journey

Simulates an anonymous user browsing the store. Task weights reflect real ecommerce traffic patterns:

| Task | Weight | Endpoint |
|------|--------|----------|
| Browse product list | 10 | `GET /api/v1/products/` |
| View product detail | 5 | `GET /api/v1/products/<id>/` |
| Keyword search | 3 | `GET /api/v1/products/?search=...` |
| Fetch categories | 2 | `GET /api/v1/products/categories/` |
| Health check | 1 | `GET /health/` |

Wait time: `between(1, 5)` seconds — simulates human reading time. Without this, load tests measure pure concurrency rather than realistic throughput.

### `SemanticSearchUser` — Search Stress Test

Hammers `GET /api/v1/products/semantic-search/?q=...` with natural-language queries. More aggressive `wait_time=between(0.5, 2)` to measure maximum throughput.

**Purpose**: Compare p95 latency of semantic search vs keyword search to justify the Redis caching layer added in Phase 4.

---

## How to Read the Results

When the run completes, Locust prints a summary table:

```
Name                          # reqs  # fails  | Avg    Min    Max   Med | req/s  failures/s
---------------------------------------------------------------------------------------------
GET /api/v1/products/ [list]    1240      0    |  48     12    312    41  | 6.9    0.00
GET /api/v1/products/[id]/       620      0    |  55     15    420    48  | 3.5    0.00
GET /api/v1/products/semantic...  186      0    | 890    240   3200   810  | 1.0    0.00
```

### Key Metrics to Document

| Metric | What it means | Good target |
|--------|---------------|-------------|
| **p50 (Median)** | Half of requests are faster than this | < 100ms for cached endpoints |
| **p95** | 95% of requests complete within this time | < 500ms for API endpoints |
| **p99** | Worst-case latency excluding outliers | < 2000ms |
| **req/s (RPS)** | Requests per second at the tested concurrency | Depends on infra |
| **Failures** | Requests that returned 5xx or timed out | 0% |

### Expected Findings

| Endpoint | Expected p95 | Reason |
|----------|-------------|--------|
| Product list (cached) | ~50ms | Redis cache hit after first request |
| Product detail (cached) | ~60ms | Redis cache hit |
| Category list (cached) | ~30ms | Small, long TTL |
| Keyword search | ~80ms | DB query + LIKE |
| **Semantic search** | **~800–2000ms** | Embedding inference on CPU (no GPU) |

The semantic search latency is the **bottleneck to document** — and the justification for:
1. The Redis cache added in Phase 4 (repeated queries served from cache)
2. Moving embedding inference to a GPU worker in production (future work)

---

## Bottleneck Analysis Table

Fill this in after running your own load tests:

| Bottleneck | Evidence | Fix applied | Fix evidence |
|------------|---------|-------------|--------------|
| Semantic search CPU-bound | p95 ~1800ms | Redis caching for repeated queries | p95 drops to ~60ms on cache hit |
| DB connection pool exhaustion | Errors at 200+ users | `CONN_MAX_AGE=60` in DATABASE settings | Errors eliminated |
| Image serving | High latency on /media/ | Serve from object storage (Cloudflare R2) | Future work |

---

## Interpreting the HTML Report

Open `locust/report_storefront.html` in a browser after the run. Key sections:

1. **Response time chart** — look for latency spikes that correlate with user count ramp-up
2. **Requests per second chart** — should plateau as workers saturate; a cliff indicates connection exhaustion
3. **Failures chart** — any non-zero failures need investigation before presenting results
