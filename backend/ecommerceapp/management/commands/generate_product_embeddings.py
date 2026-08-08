import hashlib
import logging
from django.core.management.base import BaseCommand
from ecommerceapp.models import Product

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = "Generates and stores semantic embeddings for all products using sentence-transformers (all-MiniLM-L6-v2)."

    def handle(self, *args, **options):
        self.stdout.write("Loading sentence-transformers (all-MiniLM-L6-v2)...")
        try:
            from sentence_transformers import SentenceTransformer
            # Downloads/loads model locally (free, runs on CPU/GPU)
            model = SentenceTransformer("all-MiniLM-L6-v2")
        except ImportError:
            self.stderr.write("Error: sentence-transformers package is missing.")
            return

        products = Product.objects.all()
        count_updated = 0
        count_skipped = 0

        self.stdout.write(f"Processing {products.count()} products...")

        for product in products:
            # Combine name + desc as representation
            text = f"{product.product_name} {product.desc}".strip()
            text_hash = hashlib.md5(text.encode("utf-8"), usedforsecurity=False).hexdigest()

            # Idempotency check: skip if content has not changed and embedding exists
            if product.content_hash == text_hash and product.embedding is not None:
                count_skipped += 1
                continue

            # Generate embedding vector
            try:
                embedding_vector = model.encode(text).tolist()
                product.embedding = embedding_vector
                product.content_hash = text_hash
                product.save()
                count_updated += 1
                self.stdout.write(f"Updated embedding for: {product.product_name}")
            except Exception as e:
                self.stderr.write(f"Failed to generate embedding for {product.product_name}: {e}")

        self.stdout.write(
            self.style.SUCCESS(
                f"Completed. Updated: {count_updated}, Skipped (unchanged): {count_skipped}"
            )
        )
