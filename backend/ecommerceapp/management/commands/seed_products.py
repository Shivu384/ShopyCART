from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from ecommerceapp.models import Product
from django.core.management import call_command

PRODUCTS_DATA = [
    {
        "product_name": "Premium Noise Cancelling Headphones",
        "category": "Electronics",
        "subcategory": "Audio",
        "price": 24900,
        "desc": "Experience pure audio with advanced active noise cancellation, high-fidelity sound, and 30-hour battery life.",
    },
    {
        "product_name": "Minimalist Canvas Backpack",
        "category": "Fashion",
        "subcategory": "Bags",
        "price": 4500,
        "desc": "Crafted from weather-resistant materials with modern compartments for daily commutes. Features dedicated padded laptop compartment.",
    },
    {
        "product_name": "Compact Mechanical Keyboard",
        "category": "Electronics",
        "subcategory": "Keyboards",
        "price": 8900,
        "desc": "Tactile mechanical switches with pre-lubed stabilizers and PBT keycaps for smooth, satisfying typing feedback.",
    },
    {
        "product_name": "Organic Cotton Hoodie",
        "category": "Fashion",
        "subcategory": "Clothing",
        "price": 3200,
        "desc": "Spun from 100% sustainable organic cotton loops for ultimate everyday comfort and relaxed fit.",
    },
    {
        "product_name": "Studio Reference Monitor Speakers",
        "category": "Electronics",
        "subcategory": "Audio",
        "price": 34900,
        "desc": "Flat frequency response active studio monitors for audio engineers, music producers, and critical listeners.",
    },
    {
        "product_name": "Waterproof Travel Duffle Bag",
        "category": "Fashion",
        "subcategory": "Bags",
        "price": 6200,
        "desc": "Expandable waterproof travel duffle bag with a separate shoe compartment, wet pocket, and adjustable shoulder straps.",
    },
    {
        "product_name": "Wireless Ergonomic Mouse",
        "category": "Electronics",
        "subcategory": "Accessories",
        "price": 4900,
        "desc": "Precision optical sensor with customizable thumb buttons and ergonomic wrist support for all-day productivity.",
    },
    {
        "product_name": "Ultra-light Running Sneakers",
        "category": "Footwear",
        "subcategory": "Athletic",
        "price": 7800,
        "desc": "Breathable knit upper with responsive foam cushioning designed for long-distance comfort and traction.",
    },
    {
        "product_name": "Leather Cardholder Wallet",
        "category": "Fashion",
        "subcategory": "Accessories",
        "price": 2200,
        "desc": "Hand-stitched full-grain leather slim cardholder with RFID protection and space for 8 cards.",
    },
    {
        "product_name": "Minimalist Desk Lamp",
        "category": "Home",
        "subcategory": "Lighting",
        "price": 3800,
        "desc": "Dimmable LED architect desk lamp with touch controls, adjustable color temperature, and built-in USB wireless charging pad.",
    },
    {
        "product_name": "Ceramic Coffee Dripper Set",
        "category": "Home",
        "subcategory": "Kitchen",
        "price": 2900,
        "desc": "Artisanal heat-retentive ceramic pour-over coffee carafe set with stainless steel mesh filter.",
    },
    {
        "product_name": "Noise Isolating In-Ear Monitors",
        "category": "Electronics",
        "subcategory": "Audio",
        "price": 12500,
        "desc": "Dual armature drivers producing crystal-clear high-res audio playback with detachable MMCX cables.",
    },
    {
        "product_name": "Merino Wool Sweater",
        "category": "Fashion",
        "subcategory": "Clothing",
        "price": 5400,
        "desc": "Ultra-soft Italian merino wool crewneck sweater providing natural thermal regulation and lightweight warmth.",
    },
    {
        "product_name": "Smart Fitness Watch",
        "category": "Electronics",
        "subcategory": "Wearables",
        "price": 15900,
        "desc": "AMOLED touch display tracking heart rate, SPO2 levels, sleep stages, and standalone GPS workout routes.",
    },
]

class Command(BaseCommand):
    help = "Seeds products database with initial curated items and triggers embedding generation."

    def handle(self, *args, **options):
        self.stdout.write("Seeding products...")
        count_created = 0

        for p_data in PRODUCTS_DATA:
            product, created = Product.objects.get_or_create(
                product_name=p_data["product_name"],
                defaults={
                    "category": p_data["category"],
                    "subcategory": p_data["subcategory"],
                    "price": p_data["price"],
                    "desc": p_data["desc"],
                }
            )
            
            if created:
                dummy_pixel = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'
                product.image.save("pixel.png", ContentFile(dummy_pixel), save=True)
                count_created += 1
                self.stdout.write(f"Created: {product.product_name}")

        self.stdout.write(self.style.SUCCESS(f"Seeding completed. Created {count_created} new products."))

        self.stdout.write("Running generate_product_embeddings command...")
        call_command("generate_product_embeddings")
