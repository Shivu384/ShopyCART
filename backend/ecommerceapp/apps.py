"""ecommerceapp Django application configuration."""
from django.apps import AppConfig


class EcommerceappConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'ecommerceapp'
    verbose_name = 'Ecommerce'

    def ready(self) -> None:
        """
        Import signal handlers when Django finishes loading all apps.
        Must be here (not at module level) to avoid AppRegistryNotReady errors.
        """
        import ecommerceapp.signals  # noqa: F401 — side-effect import registers handlers
