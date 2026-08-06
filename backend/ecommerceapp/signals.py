"""
signals.py — Django signals for the ecommerceapp.

Purpose: automatic cache invalidation whenever a Product is created, updated, or deleted.
Using signals keeps the Model and View code free of caching concerns (SRP).

Why signals instead of overriding save()/delete()?
  - Signals fire even when admin, shell, or bulk operations modify models.
  - save() overrides are brittle: QuerySet.update() skips them entirely.
  - Signals are the idiomatic Django way for cross-cutting side effects.
"""
import logging
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from ecommerceapp.models import Product
from ecommerceapp.cache_utils import invalidate_product_cache, invalidate_category_cache

logger = logging.getLogger(__name__)


@receiver(post_save, sender=Product)
def on_product_save(sender, instance, created: bool, **kwargs) -> None:
    """
    Fires after any Product.save() — both create and update.

    Invalidates:
      - products:detail:<id>    (stale detail data)
      - products:list:*          (any paginated list may include this product)
      - products:categories      (a new product might introduce a new category)
    """
    action = 'created' if created else 'updated'
    logger.info('[SIGNAL] Product %s (id=%s) — cache invalidated', action, instance.pk)
    invalidate_product_cache(instance.pk)
    invalidate_category_cache()


@receiver(post_delete, sender=Product)
def on_product_delete(sender, instance, **kwargs) -> None:
    """
    Fires after any Product.delete().

    Invalidates detail + all list pages + category list.
    """
    logger.info('[SIGNAL] Product deleted (id=%s) — cache invalidated', instance.pk)
    invalidate_product_cache(instance.pk)
    invalidate_category_cache()
