# =============================================================================
# backend/Dockerfile — ShopyCart Django backend (production multi-stage)
#
# Stage 1  builder  : installs all Python deps (needs gcc for compiled packages)
# Stage 2  runtime  : slim image with only installed packages; runs as non-root
#
# Build:  docker build -t shopycart-backend .
# Run:    docker run -p 8000:8000 --env-file .env shopycart-backend
# =============================================================================

# ── Stage 1: Builder ──────────────────────────────────────────────────────────
FROM python:3.12-slim AS builder

# gcc needed for psycopg binary, pycryptodome, numpy compilation
RUN apt-get update && apt-get install -y --no-install-recommends \
        gcc \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /build

# Copy only requirements first — this layer is cached until requirements.txt changes
COPY requirements.txt .

# Install all deps to an isolated prefix (easy to copy to runtime stage)
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt


# ── Stage 2: Runtime ─────────────────────────────────────────────────────────
FROM python:3.12-slim AS runtime

# Runtime libs only (no compiler)
RUN apt-get update && apt-get install -y --no-install-recommends \
        libpq-dev \
        curl \
    && rm -rf /var/lib/apt/lists/*

# Copy installed Python packages from builder stage
COPY --from=builder /install /usr/local

WORKDIR /app

# Copy application code (after deps to maximise layer cache hits)
COPY . .

# Create non-root user for security
RUN useradd --no-create-home --shell /bin/false django \
    && mkdir -p media/invoices media/images \
    && chown -R django:django /app

USER django

EXPOSE 8000

# Gunicorn for production: 4 workers, bind to all interfaces
# Override CMD in docker-compose to run celery worker/beat instead
CMD ["gunicorn", "ecommerce.wsgi:application", \
     "--bind", "0.0.0.0:8000", \
     "--workers", "4", \
     "--timeout", "120", \
     "--access-logfile", "-", \
     "--error-logfile", "-"]
