"""
ecommerce package init — ensures Celery app is loaded with Django startup.

Importing the celery app here means it is initialised whenever Django starts
(dev server, gunicorn, management commands, etc.), so task autodiscovery
and signal connections work correctly even without an explicit celery worker.
"""
from .celery import app as celery_app

__all__ = ('celery_app',)
