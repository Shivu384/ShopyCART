"""
Django settings for the ecommerce backend.

Environment variables are loaded from backend/.env via django-environ.
Copy backend/.env.example to backend/.env and fill in real values.

Django 5.1.6 | Python 3.14+
"""

import environ
from datetime import timedelta
from pathlib import Path
from celery.schedules import crontab

# ---------------------------------------------------------------------------
# Base directory: backend/ folder
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent

# Initialise environ and read .env from backend root
env = environ.Env(
    DEBUG=(bool, False),
    DJANGO_ALLOWED_HOSTS=(list, []),
    CORS_ALLOWED_ORIGINS=(list, []),
    CORS_ALLOW_CREDENTIALS=(bool, True),
    EMAIL_PORT=(int, 587),
    EMAIL_USE_TLS=(bool, True),
    CACHE_TTL=(int, 300),   # 5 minutes
)
environ.Env.read_env(BASE_DIR / '.env')

# ---------------------------------------------------------------------------
# Core security settings
# ---------------------------------------------------------------------------
SECRET_KEY    = env('SECRET_KEY')
DEBUG         = env('DEBUG')
ALLOWED_HOSTS = env('DJANGO_ALLOWED_HOSTS')

# ---------------------------------------------------------------------------
# Application definition
# ---------------------------------------------------------------------------
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Third-party
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'django_filters',
    'drf_spectacular',
    # Local apps
    'ecommerceapp',
    'authcart',
    'api',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    # Request-ID correlation: must be FIRST so all subsequent logs include the ID
    'ecommerceapp.request_id_middleware.RequestIDMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    # Cache HIT/MISS logging (no-op when DEBUG=False)
    'ecommerceapp.middleware.CacheLoggingMiddleware',
]

ROOT_URLCONF = 'ecommerce.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'ecommerce.wsgi.application'

# ---------------------------------------------------------------------------
# Database
# SQLite locally → set DATABASE_URL to Neon Postgres in production.
# For psycopg3 + Neon: postgresql+psycopg://user:pass@host/db?sslmode=require
# ---------------------------------------------------------------------------
DATABASES = {
    'default': env.db(
        'DATABASE_URL',
        default=f'sqlite:///{BASE_DIR / "db.sqlite3"}',
    )
}

# ---------------------------------------------------------------------------
# Redis — shared by cache, sessions, and Celery broker
# Local dev:  redis://127.0.0.1:6379/0
# Upstash:    rediss://default:<token>@<host>:6379   (note: rediss:// with TLS)
# ---------------------------------------------------------------------------
REDIS_URL = env('REDIS_URL', default='redis://127.0.0.1:6379/0')

# ---------------------------------------------------------------------------
# Cache — django-redis backend
# ---------------------------------------------------------------------------
CACHE_TTL = env('CACHE_TTL')   # seconds, default 300 (5 min)

CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': REDIS_URL,
        'OPTIONS': {
            'CLIENT_CLASS': 'django_redis.client.DefaultClient',
            'CONNECTION_POOL_KWARGS': {},
            # Graceful degradation: if Redis is down, raise exception rather than silently fail.
            'IGNORE_EXCEPTIONS': False,
        },
        'KEY_PREFIX': 'shopycart',     # all keys: shopycart:<key>
        'TIMEOUT': CACHE_TTL,
    }
}

# Only configure SSL certificate requirements if using TLS (rediss://)
if REDIS_URL.startswith('rediss'):
    CACHES['default']['OPTIONS']['CONNECTION_POOL_KWARGS']['ssl_cert_reqs'] = None


# Store Django sessions in Redis (same instance, DB 0)
SESSION_ENGINE      = 'django.contrib.sessions.backends.cache'
SESSION_CACHE_ALIAS = 'default'

# ---------------------------------------------------------------------------
# Password validation
# ---------------------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# ---------------------------------------------------------------------------
# Internationalisation
# ---------------------------------------------------------------------------
LANGUAGE_CODE = 'en-us'
TIME_ZONE     = 'UTC'
USE_I18N      = True
USE_TZ        = True

# ---------------------------------------------------------------------------
# Static & media files
# ---------------------------------------------------------------------------
STATIC_URL       = '/static/'
STATICFILES_DIRS = [BASE_DIR / 'static']
MEDIA_URL        = '/media/'
MEDIA_ROOT       = BASE_DIR / 'media'

# ---------------------------------------------------------------------------
# Default primary key
# ---------------------------------------------------------------------------
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# ---------------------------------------------------------------------------
# Flash message tags (legacy template views)
# ---------------------------------------------------------------------------
from django.contrib.messages import constants as message_constants  # noqa: E402
MESSAGE_TAGS = {message_constants.ERROR: 'danger'}

# ---------------------------------------------------------------------------
# CORS (Next.js frontend)
# ---------------------------------------------------------------------------
CORS_ALLOWED_ORIGINS   = env('CORS_ALLOWED_ORIGINS')
CORS_ALLOW_CREDENTIALS = env('CORS_ALLOW_CREDENTIALS')

# ---------------------------------------------------------------------------
# Django REST Framework
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 12,
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}

# ---------------------------------------------------------------------------
# SimpleJWT
# ---------------------------------------------------------------------------
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME':    timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME':   timedelta(days=7),
    'ROTATE_REFRESH_TOKENS':    True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES':        ('Bearer',),
    'USER_ID_FIELD':            'id',
    'USER_ID_CLAIM':            'user_id',
}

# ---------------------------------------------------------------------------
# drf-spectacular (OpenAPI / Swagger)
# ---------------------------------------------------------------------------
SPECTACULAR_SETTINGS = {
    'TITLE':       'ShopyCart Ecommerce API',
    'DESCRIPTION': (
        'REST API for the ShopyCart ecommerce platform.\n\n'
        'Authentication: JWT Bearer tokens (obtain via /api/v1/auth/login/).\n'
        'Public: products (read), contact form, categories.\n'
        'Auth-required: cart, orders, /me.'
    ),
    'VERSION':              '1.0.0',
    'SERVE_INCLUDE_SCHEMA': False,
    'COMPONENT_SPLIT_REQUEST': True,
    'SORT_OPERATIONS':      False,
}

# ---------------------------------------------------------------------------
# Celery — async task processing
# ---------------------------------------------------------------------------
CELERY_BROKER_URL         = REDIS_URL          # Redis as message broker
CELERY_RESULT_BACKEND     = REDIS_URL          # store task results in Redis
CELERY_ACCEPT_CONTENT     = ['json']
CELERY_TASK_SERIALIZER    = 'json'
CELERY_RESULT_SERIALIZER  = 'json'
CELERY_TIMEZONE           = 'UTC'
CELERY_TASK_TRACK_STARTED = True               # tasks report STARTED state

# Celery Beat — periodic task schedule
CELERY_BEAT_SCHEDULE = {
    'flag-abandoned-orders-daily': {
        'task':     'ecommerceapp.tasks.flag_abandoned_orders',
        'schedule': crontab(hour=2, minute=0),   # every day at 02:00 UTC
        'options':  {'expires': 3600},            # expire after 1h if worker is down
    },
}

# ---------------------------------------------------------------------------
# Logging — structured console output for cache + task events
# ---------------------------------------------------------------------------
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'standard': {
            'format': '{levelname} {asctime} [{name}] {message}',
            'style': '{',
            'datefmt': '%H:%M:%S',
        },
    },
    'handlers': {
        'console': {
            'class':     'logging.StreamHandler',
            'formatter': 'standard',
        },
    },
    'loggers': {
        # Cache HIT/MISS logs
        'shopycart.cache': {
            'handlers':  ['console'],
            'level':     'DEBUG' if DEBUG else 'WARNING',
            'propagate': False,
        },
        # Cache utility internals
        'ecommerceapp.cache_utils': {
            'handlers':  ['console'],
            'level':     'DEBUG' if DEBUG else 'WARNING',
            'propagate': False,
        },
        # Signal logs
        'ecommerceapp.signals': {
            'handlers':  ['console'],
            'level':     'INFO',
            'propagate': False,
        },
        # Task execution logs
        'ecommerceapp.tasks': {
            'handlers':  ['console'],
            'level':     'INFO',
            'propagate': False,
        },
    },
}

# ---------------------------------------------------------------------------
# Email (authcart + task-based sending)
# ---------------------------------------------------------------------------
EMAIL_BACKEND       = env('EMAIL_BACKEND', default='django.core.mail.backends.console.EmailBackend')
EMAIL_HOST          = env('EMAIL_HOST',    default='smtp.gmail.com')
EMAIL_PORT          = env('EMAIL_PORT')
EMAIL_USE_TLS       = env('EMAIL_USE_TLS')
EMAIL_HOST_USER     = env('EMAIL_HOST_USER',     default='')
EMAIL_HOST_PASSWORD = env('EMAIL_HOST_PASSWORD', default='')

# ---------------------------------------------------------------------------
# Paytm payment gateway
# ---------------------------------------------------------------------------
PAYTM_MID = env('PAYTM_MID', default='')
PAYTM_MK  = env('PAYTM_MK',  default='')

# ---------------------------------------------------------------------------
# Groq AI API Key (RAG Chatbot completions)
# ---------------------------------------------------------------------------
GROQ_API_KEY = env('GROQ_API_KEY', default='')

# ---------------------------------------------------------------------------
# Sentry — error tracking (free tier)
# Set SENTRY_DSN in .env to enable. Empty string = Sentry disabled.
# ---------------------------------------------------------------------------
SENTRY_DSN = env('SENTRY_DSN', default='')
GIT_COMMIT = env('GIT_COMMIT', default='local')  # Injected by CI/CD

if SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.django import DjangoIntegration
    from sentry_sdk.integrations.celery import CeleryIntegration
    from sentry_sdk.integrations.redis import RedisIntegration

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration(), CeleryIntegration(), RedisIntegration()],
        # Attach the git SHA as the release so Sentry can link errors to commits
        release=GIT_COMMIT,
        # Tag every event with the environment name for easy filtering
        environment='development' if DEBUG else 'production',
        # Capture 10% of performance traces in production (adjust as needed)
        traces_sample_rate=0.1 if not DEBUG else 1.0,
        # Strip user PII from events (GDPR-friendly)
        send_default_pii=False,
    )

# ---------------------------------------------------------------------------
# Logging — structured JSON with request ID correlation
# Requires: python-json-logger (pip install python-json-logger)
# ---------------------------------------------------------------------------
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,

    'formatters': {
        # JSON formatter for production — parseable by log aggregation tools
        'json': {
            '()': 'pythonjsonlogger.json.JsonFormatter',
            'format': '%(asctime)s %(levelname)s %(name)s %(message)s',
        },
        # Human-readable formatter for local development
        'verbose': {
            'format': '{levelname} {asctime} [{name}] {message}',
            'style': '{',
        },
    },

    'filters': {
        'require_debug_false': {
            '()': 'django.utils.log.RequireDebugFalse',
        },
    },

    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'json' if not DEBUG else 'verbose',
        },
    },

    'loggers': {
        # Root logger — catches everything
        '': {
            'handlers': ['console'],
            'level': 'INFO',
        },
        # Silence noisy Django internals in production
        'django.db.backends': {
            'handlers': ['console'],
            'level': 'DEBUG' if DEBUG else 'WARNING',
            'propagate': False,
        },
        # Our app loggers
        'ecommerceapp': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': False,
        },
        'api': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': False,
        },
    },
}


