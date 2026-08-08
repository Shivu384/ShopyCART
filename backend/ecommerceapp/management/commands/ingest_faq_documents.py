import hashlib
from django.core.management.base import BaseCommand
from ecommerceapp.models import KnowledgeChunk

# Static FAQ & policy documents for the RAG ingestion pipeline
FAQ_DOCUMENTS = [
    {
        "title": "Shipping Policy & Delivery Times",
        "source_type": KnowledgeChunk.SOURCE_POLICY,
        "content": (
            "We offer free standard shipping across India on all orders over ₹1,500. "
            "For orders under ₹1,500, a flat shipping fee of ₹100 is applied at checkout. "
            "Deliveries to major metro cities (Mumbai, Delhi, Bangalore, etc.) typically take 3 to 5 business days. "
            "Deliveries to other regions take 5 to 7 business days. "
            "Once your order is shipped, a tracking link is generated and sent via email."
        ),
    },
    {
        "title": "Returns & Refund Policy",
        "source_type": KnowledgeChunk.SOURCE_POLICY,
        "content": (
            "We provide a 30-day returns window. You can return any item within 30 days of delivery "
            "for a full refund, no questions asked. The items must be returned unused, with all tags intact, "
            "and in their original packaging. Return pickups are completely free of charge. "
            "Refunds are processed to the original payment source within 5 to 7 business days after the returned "
            "package undergoes standard warehouse inspection."
        ),
    },
    {
        "title": "Supported Payment Methods",
        "source_type": KnowledgeChunk.SOURCE_FAQ,
        "content": (
            "ShopyCart supports payments via Paytm Wallet, UPI (Google Pay, PhonePe, Paytm UPI), Net Banking, "
            "and all major Credit and Debit cards (Visa, MasterCard, American Express, RuPay). "
            "All transaction checkouts are processed securely through Paytm's secure gateway. "
            "Please note that Cash on Delivery (COD) is not supported at this time."
        ),
    },
    {
        "title": "Order Tracking & Status Updates",
        "source_type": KnowledgeChunk.SOURCE_FAQ,
        "content": (
            "You can track the status of your order by visiting the 'My Dashboard' section in your account. "
            "Once a payment is successfully processed, the order enters 'PENDING' status. "
            "We dispatch orders within 24-48 hours. As your order moves, tracking logs (e.g., 'Shipped', 'Out for Delivery', "
            "'Delivered') are added to the updates section."
        ),
    },
]

class Command(BaseCommand):
    help = "Ingests FAQ and policy documents into KnowledgeChunk vector store with embeddings."

    def handle(self, *args, **options):
        self.stdout.write("Loading sentence-transformers (all-MiniLM-L6-v2)...")
        try:
            from sentence_transformers import SentenceTransformer
            model = SentenceTransformer("all-MiniLM-L6-v2")
        except ImportError:
            self.stderr.write("Error: sentence-transformers package is missing.")
            return

        count_created = 0
        count_updated = 0

        for doc in FAQ_DOCUMENTS:
            content = doc["content"]
            title = doc["title"]
            source_type = doc["source_type"]

            # Generate embedding
            embedding_vector = model.encode(content).tolist()

            # Find existing or create
            chunk, created = KnowledgeChunk.objects.get_or_create(
                content=content,
                defaults={
                    "source_type": source_type,
                    "metadata": {"title": title},
                    "embedding": embedding_vector,
                },
            )

            if not created:
                # Update embedding
                chunk.embedding = embedding_vector
                chunk.metadata = {"title": title}
                chunk.source_type = source_type
                chunk.save()
                count_updated += 1
                self.stdout.write(f"Updated FAQ: {title}")
            else:
                count_created += 1
                self.stdout.write(f"Ingested FAQ: {title}")

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully ingested RAG Knowledge Base. Created: {count_created}, Updated: {count_updated}"
            )
        )
