# =============================================================================
# Dockerfile — ShopyCart Django backend
#
# Build: docker build -t shopycart-backend .
# Run:   docker run -p 8000:8000 --env-file .env shopycart-backend
# =============================================================================

FROM python:3.12-slim

# System dependencies (no PostgreSQL client needed — psycopg3 ships its own)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies first (layer-cached until requirements.txt changes)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Create media directory
RUN mkdir -p media/invoices

EXPOSE 8000

# Default command (overridden by docker-compose for worker / beat)
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
