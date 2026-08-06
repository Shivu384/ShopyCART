# Backend — Django Ecommerce API

Django 5.1 backend for the ecommerce monorepo.  
Serves the existing template-rendered storefront and will expose a DRF REST API for the Next.js frontend (Phase 1).

---

## Project Structure

```
backend/
├── ecommerce/          # Django project config (settings, urls, wsgi, asgi)
├── ecommerceapp/       # Products, orders, checkout, Paytm payment
├── authcart/           # Signup, login, logout, email activation, password reset
├── PayTm/              # Paytm Checksum integration library
├── templates/          # Django HTML templates (will be retired in Phase 1)
├── static/             # CSS / JS / images served by Django
├── media/              # User-uploaded files — git-ignored, created at runtime
├── manage.py
├── requirements.txt    # Pinned Python dependencies
├── .env                # Real secrets — git-ignored, copy from .env.example
└── .env.example        # Template — committed, no real values
```

---

## Prerequisites

| Tool       | Version  |
|------------|----------|
| Python     | 3.10+    |
| Node.js    | 18+      |
| pip        | 23+      |
| PostgreSQL | 15+ *(production only — SQLite used locally)* |

---

## Local Development Setup

### 1. Clone & activate the virtual environment

```powershell
# From the repo root (_E-COMMERCE_/)
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install backend dependencies
pip install -r backend/requirements.txt
```

### 2. Configure environment variables

```powershell
# Copy the template
Copy-Item backend\.env.example backend\.env

# Edit backend/.env and fill in your real values:
# - SECRET_KEY       (generate one — see .env.example for the command)
# - EMAIL_HOST_USER / EMAIL_HOST_PASSWORD  (Gmail App Password)
# - PAYTM_MID / PAYTM_MK                  (from Paytm merchant dashboard)
```

### 3. Run migrations & create superuser

```powershell
cd backend
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

### 4. Start the development server

```powershell
# Still inside backend/
python manage.py runserver
```

Server starts at **http://127.0.0.1:8000/**

---

## Key URLs

| URL                          | Description                          |
|------------------------------|--------------------------------------|
| `/`                          | Home — product listing               |
| `/admin/`                    | Django admin panel                   |
| `/auth/login/`               | Login page                           |
| `/auth/signup/`              | Signup + email activation            |
| `/checkout/`                 | Checkout with Paytm integration      |
| `/handlerequest/`            | Paytm payment callback               |
| `/profile/`                  | User order history                   |

---

## Environment Variables Reference

| Variable                | Required | Default                        | Description                              |
|-------------------------|----------|--------------------------------|------------------------------------------|
| `SECRET_KEY`            | ✅ Yes   | —                              | Django secret key                        |
| `DEBUG`                 | No       | `False`                        | Set `True` for local dev                 |
| `DJANGO_ALLOWED_HOSTS`  | No       | `[]`                           | Comma-separated hostnames                |
| `DATABASE_URL`          | No       | `sqlite:///db.sqlite3`         | DB connection string                     |
| `CORS_ALLOWED_ORIGINS`  | No       | `[]`                           | Frontend origin(s) for CORS              |
| `CORS_ALLOW_CREDENTIALS`| No       | `True`                         | Allow cookies in CORS requests           |
| `EMAIL_BACKEND`         | No       | `console.EmailBackend`         | Email backend class                      |
| `EMAIL_HOST`            | No       | `smtp.gmail.com`               | SMTP host                                |
| `EMAIL_PORT`            | No       | `587`                          | SMTP port                                |
| `EMAIL_USE_TLS`         | No       | `True`                         | Use TLS for SMTP                         |
| `EMAIL_HOST_USER`       | No       | `''`                           | Sender email address                     |
| `EMAIL_HOST_PASSWORD`   | No       | `''`                           | Gmail App Password (not account password)|
| `PAYTM_MID`             | No       | `''`                           | Paytm Merchant ID                        |
| `PAYTM_MK`              | No       | `''`                           | Paytm Merchant Key                       |

---

## Switching to PostgreSQL (Production)

1. Uncomment `psycopg2-binary==2.9.10` in `requirements.txt` and `pip install` it  
   *(requires PostgreSQL client libraries — `pg_config` must be in PATH)*
2. Set `DATABASE_URL` in `.env`:
   ```
   DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DB_NAME
   ```
3. Run `python manage.py migrate`

---

## Phase 1 — Next.js Frontend

The `frontend/` directory at the repo root is reserved for the Next.js app.  
Once created, Django will run as a pure API backend (DRF) and the templates in `backend/templates/` will be retired.
