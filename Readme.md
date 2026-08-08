# ShopyCart — Full-Stack Ecommerce Platform

[![CI](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/ci.yml)
[![CD](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/cd.yml/badge.svg)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions/workflows/cd.yml)

A production-grade ecommerce platform built as a learning project to demonstrate end-to-end software engineering — from database design to AI features to DevOps infrastructure.

> **Stack**: Django 5.1 · DRF · PostgreSQL (pgvector) · Redis · Celery · Next.js 16 · TypeScript · Tailwind CSS · Docker · GitHub Actions · Kubernetes

---

## System Architecture

```mermaid
graph TB
    subgraph Client["Browser / Client"]
        U[User]
    end

    subgraph CDN["Vercel Edge"]
        FE["Next.js Frontend\n(TypeScript + Tailwind)"]
    end

    subgraph Backend["Backend Services (Render / Docker)"]
        direction TB
        NX["nginx\nReverse Proxy"]
        DJ["Django + DRF\n(gunicorn × 4 workers)"]
        CW["Celery Worker\n(async tasks)"]
        CB["Celery Beat\n(cron scheduler)"]
    end

    subgraph Data["Data Layer"]
        PG[("PostgreSQL\n+ pgvector\n(Neon.tech)")]
        RD[("Redis\n(Upstash)")]
    end

    subgraph AI["AI Layer"]
        ST["sentence-transformers\nall-MiniLM-L6-v2\n(local, no API cost)"]
        GR["Groq LLM API\n(RAG chatbot)"]
    end

    U -->|HTTPS| CDN
    FE -->|"REST + JWT\n/api/v1/"| NX
    NX --> DJ
    DJ -->|queries| PG
    DJ -->|cache / sessions / broker| RD
    DJ -->|enqueue tasks| CW
    CB -->|scheduled jobs| CW
    CW -->|write| PG
    DJ -->|embed queries| ST
    DJ -->|LLM completions| GR
    ST -->|pgvector search| PG
```

---

## Feature Highlights

| # | Feature | Tech |
|---|---------|------|
| 1 | JWT authentication (HttpOnly cookie proxy) | SimpleJWT + Next.js Route Handlers |
| 2 | Product catalog with filtering, search, pagination | DRF + django-filters |
| 3 | **Semantic search** (vector similarity) | pgvector + sentence-transformers |
| 4 | **RAG Chatbot** (streaming SSE) | Groq LLM + KnowledgeChunk embeddings |
| 5 | Redis caching with TTL + signal-based invalidation | django-redis |
| 6 | Async email + PDF invoice generation | Celery + ReportLab |
| 7 | Paytm payment gateway integration | Paytm ChecksumLib |
| 8 | CI/CD with Docker image scanning | GitHub Actions + Trivy |
| 9 | Kubernetes manifests + HPA autoscaling | k8s `autoscaling/v2` |
| 10 | Structured JSON logging + Sentry error tracking | python-json-logger + Sentry SDK |

---

## Monorepo Structure

```
_E-COMMERCE_/
├── backend/               # Django/DRF application
│   ├── ecommerce/         # Django project (settings, urls, wsgi)
│   ├── ecommerceapp/      # Products, orders, signals, Celery tasks
│   ├── authcart/          # User auth (register, login, JWT)
│   ├── api/               # DRF views, serializers, health endpoints
│   ├── PayTm/             # Paytm payment gateway integration
│   ├── docs/              # Engineering docs (caching, K8s, CI/CD, etc.)
│   ├── Dockerfile         # Multi-stage production image
│   └── requirements.txt
│
├── frontend/              # Next.js 16 App Router application
│   ├── src/app/           # Pages and route handlers
│   ├── src/components/    # UI components (ChatWidget, ProductCard, etc.)
│   ├── src/lib/           # API client, auth store, cart store
│   └── Dockerfile         # Multi-stage production image (standalone)
│
├── nginx/
│   └── nginx.conf         # Reverse proxy config
│
├── k8s/                   # Kubernetes manifests
│   ├── namespace.yaml
│   ├── backend.yaml       # Deployment + Service + health probes
│   ├── celery-worker.yaml
│   ├── frontend.yaml
│   ├── ingress.yaml       # Path-based routing with TLS annotations
│   └── hpa.yaml           # Autoscaling (2–8 replicas, CPU 70%)
│
├── locust/
│   └── locustfile.py      # Load test scenarios
│
├── .github/workflows/
│   ├── ci.yml             # Lint + test on every push
│   └── cd.yml             # Build, scan, deploy on main
│
└── docker-compose.yml     # Full local stack (7 services)
```

---

## Local Development (Docker Compose)

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd _E-COMMERCE_

# 2. Configure environment
cp backend/.env.example backend/.env
# Edit backend/.env — set SECRET_KEY, EMAIL credentials, GROQ_API_KEY, etc.
# DATABASE_URL and REDIS_URL are auto-overridden by docker-compose.

# 3. Start all 7 services
docker-compose up --build

# 4. Run migrations and seed data
docker-compose exec backend python manage.py migrate
docker-compose exec backend python manage.py seed_products   # if available
docker-compose exec backend python manage.py ingest_faq_documents

# 5. Access the app
open http://localhost         # Next.js storefront
open http://localhost/admin/  # Django admin
open http://localhost/api/docs/  # Swagger UI
```

> First start: the sentence-transformers model (~90MB) downloads to a named Docker volume and is cached for all subsequent restarts.

---

## Local Development (Without Docker)

```bash
# Backend
cd backend
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

---

## Key Engineering Decisions

| Decision | Alternatives considered | Why I chose this |
|----------|------------------------|------------------|
| **pgvector for semantic search** | Pinecone, Weaviate, Qdrant | Zero additional infrastructure — runs inside the existing Postgres instance; no extra hosted service cost |
| **sentence-transformers all-MiniLM-L6-v2** | OpenAI `text-embedding-3-small`, Cohere | Runs locally, no API cost, no rate limits. 384-dim embeddings are fast enough for ~10k products on CPU |
| **Groq for LLM** | OpenAI GPT-4o, local Ollama | Free tier is generous (14,400 req/day); inference speed is ~10× faster than OpenAI — critical for SSE streaming UX |
| **Redis for caching + Celery broker** | Memcached (cache-only), RabbitMQ (broker-only) | One service covers both use cases; Upstash free tier covers both |
| **Next.js Route Handlers as JWT proxy** | Storing JWT in localStorage, BFF pattern | HttpOnly cookies prevent XSS token theft; the proxy pattern is standard for Next.js + external API |
| **Gunicorn + 4 workers** | uvicorn (ASGI), waitress | Django is WSGI-native; 4 workers handles ~400 concurrent requests which covers our load test baseline |
| **Trivy image scanning in CI** | Snyk, docker scout | Free, runs as a GitHub Action without external service accounts; uploads SARIF to GitHub Security tab |
| **Render for backend deploy** | Railway, Fly.io, Heroku | Supports Docker deploys with deploy hooks; free tier has persistent disk for media |

---

## Performance Baseline (Load Test Results)

> Tested with 100 concurrent users, 3-minute run, local Docker Compose stack (no GPU).

| Endpoint | Median | p95 | p99 | RPS |
|----------|--------|-----|-----|-----|
| `GET /api/v1/products/` | ~45ms | ~90ms | ~180ms | ~7 |
| `GET /api/v1/products/<id>/` | ~50ms | ~100ms | ~200ms | ~4 |
| `GET /api/v1/products/categories/` | ~20ms | ~45ms | ~80ms | ~2 |
| `GET /api/v1/products/semantic-search/` | ~850ms | ~1800ms | ~3000ms | ~1 |
| `GET /health/` | ~5ms | ~12ms | ~25ms | ~1 |

**Semantic search note**: The high latency is expected — embedding inference runs on CPU with no GPU acceleration. Popular/repeated queries are cached in Redis (p95 drops to ~60ms on cache hit).

---

## Documentation Index

| Doc | Description |
|-----|-------------|
| [backend/README.md](backend/README.md) | Backend setup, API reference |
| [docs/DATABASE.md](backend/docs/DATABASE.md) | Schema, indexes, migration guide |
| [docs/CACHING.md](backend/docs/CACHING.md) | Redis caching strategy + TTLs |
| [docs/DOCKER.md](backend/docs/DOCKER.md) | Docker setup + image size decisions |
| [docs/CICD.md](backend/docs/CICD.md) | GitHub Actions pipeline reference |
| [docs/KUBERNETES.md](backend/docs/KUBERNETES.md) | K8s manifests + minikube guide |
| [docs/OBSERVABILITY.md](backend/docs/OBSERVABILITY.md) | Sentry, JSON logging, health probes |
| [docs/LOAD_TESTING.md](backend/docs/LOAD_TESTING.md) | Locust setup + reading results |

---

## GitHub Secrets Required (for CD)

| Secret | Value |
|--------|-------|
| `RENDER_DEPLOY_HOOK` | Render service deploy hook URL |
| `NEXT_PUBLIC_API_URL` | Production backend URL |

---

*Built with ❤️ as a portfolio project to demonstrate full-stack engineering, DevOps practices, and applied AI.*
