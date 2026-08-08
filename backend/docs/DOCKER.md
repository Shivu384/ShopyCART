# Docker Setup — ShopyCart

This document explains how to run the full ShopyCart stack locally using Docker Compose and outlines the key image optimization decisions.

---

## Prerequisites

- Docker Desktop ≥ 4.25 (or Docker Engine + Compose plugin on Linux)
- A copy of `backend/.env` filled from `backend/.env.example`

---

## Quick Start

```bash
# 1. Clone the repo and enter the monorepo root
cd _E-COMMERCE_

# 2. Create backend environment file
cp backend/.env.example backend/.env
# — Edit backend/.env and set SECRET_KEY, EMAIL credentials, etc.
# — Leave DATABASE_URL and REDIS_URL commented out;
#   docker-compose overrides them to point at the local postgres/redis services.

# 3. Build and start all services
docker-compose up --build

# 4. Open the app
open http://localhost        # → Next.js storefront via nginx
open http://localhost/api/v1/products/   # → DRF API
open http://localhost/admin/             # → Django admin
```

> First run will take ~3 minutes. The sentence-transformers model (~90MB) downloads into the `hf_cache` Docker volume on first boot and is cached for all subsequent starts.

---

## Service Map

| Service | Port (host) | Purpose |
|---------|-------------|---------|
| `nginx` | **80** | Reverse proxy — entry point for all traffic |
| `frontend` | internal 3000 | Next.js production server (`node server.js`) |
| `backend` | internal 8000 | Django/DRF via gunicorn (4 workers) |
| `celery-worker` | — | Async task processor (email, PDF, embeddings) |
| `celery-beat` | — | Periodic scheduler (daily order flagging) |
| `postgres` | 5432 | Local PostgreSQL 16 (dev only) |
| `redis` | 6379 | Local Redis 7 (dev only) |

---

## Useful Commands

```bash
# Tail logs for all services
docker-compose logs -f

# Run Django management commands
docker-compose exec backend python manage.py migrate
docker-compose exec backend python manage.py seed_products
docker-compose exec backend python manage.py ingest_faq_documents

# Open a Django shell
docker-compose exec backend python manage.py shell

# Stop and remove containers + volumes (resets local DB)
docker-compose down -v
```

---

## Image Size Optimization Decisions

### 1. Multi-stage Builds
Both Dockerfiles use separate `builder` and `runtime` stages.

- The **builder** stage installs `gcc`, `libpq-dev`, and all Python/Node build tools.
- The **runtime** stage copies only the compiled output — no compilers, no build tools.
- Result: the backend image is ~**380MB** instead of ~700MB with a single-stage build.

### 2. Slim Base Images
- Backend: `python:3.12-slim` (Debian slim — no dev tools, no docs)
- Frontend: `node:20-alpine` (Alpine Linux — ~5MB base vs ~900MB full Debian node)

### 3. Next.js Standalone Output
`next.config.ts` sets `output: 'standalone'`. This tells Next.js to trace and copy only the minimal set of files needed to run the app into `.next/standalone/`. The Docker runner stage copies this directory instead of the full `node_modules` (saves ~300MB).

### 4. Layer Cache Order
Dependencies are installed **before** application code is copied. This means:
- If you change only source files (the common case), Docker reuses the cached pip/npm install layer.
- Only a `requirements.txt` or `package.json` change triggers a full reinstall.

### 5. `.dockerignore` Files
Both services have `.dockerignore` files that exclude `node_modules/`, `venv/`, `.env`, `db.sqlite3`, `.git/`, and test artifacts. This prevents Docker from sending hundreds of MB of irrelevant files to the build daemon.

### 6. HuggingFace Model Volume
The `sentence-transformers` model (~90MB) is downloaded at runtime into the `hf_cache` named volume. This avoids baking a ~1.5GB PyTorch + model layer into the image, keeping the backend image lean.

---

## Production Differences

In production, the compose `postgres` and `redis` services are replaced by:
- **PostgreSQL** → [Neon.tech](https://neon.tech) (set `DATABASE_URL` in `.env`)
- **Redis** → [Upstash](https://upstash.com) (set `REDIS_URL=rediss://...` in `.env`)

The backend and frontend containers are deployed via **Render** and **Vercel** respectively (see `docs/CICD.md`).
