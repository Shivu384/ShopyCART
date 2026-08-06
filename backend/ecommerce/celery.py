"""
Celery application for the ShopyCart Django backend.

This module must be imported before any task is called.
It is imported at startup via ecommerce/__init__.py which runs before
any Django app code, ensuring Celery is initialised when the worker starts.
"""
import os
from celery import Celery
from celery.schedules import crontab

# Tell Celery which settings module to use
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'ecommerce.settings')

app = Celery('ecommerce')

# Read all CELERY_* settings from Django settings (namespace='CELERY')
app.config_from_object('django.conf:settings', namespace='CELERY')

# Auto-discover tasks in tasks.py files across all INSTALLED_APPS
app.autodiscover_tasks()


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    """Simple connectivity test: celery -A ecommerce call ecommerce.celery.debug_task"""
    print(f'Request: {self.request!r}')
