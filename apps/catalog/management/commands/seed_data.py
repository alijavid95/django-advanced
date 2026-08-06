"""Seed the database with demo categories, products, and placeholder images.

Placeholder product photos are generated on the fly with Pillow instead of
being downloaded, so the command works offline and ships no binary assets
in the repository. Swap ``generate_placeholder_image`` for real uploads in
a production catalog.
"""

import io
import random

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.db import transaction
from PIL import Image, ImageDraw, ImageFont

from apps.catalog.models import Category, Product, ProductImage

CATEGORIES = {
    "Audio": {
        "color": (35, 92, 128),
        "products": [
            (
                "Wireless Noise-Cancelling Headphones",
                199.99,
                149.99,
                "Over-ear headphones with active noise cancellation and 30-hour battery life.",
            ),
            (
                "True Wireless Earbuds",
                89.99,
                None,
                "Compact earbuds with touch controls and a charging case.",
            ),
            (
                "Portable Bluetooth Speaker",
                59.99,
                44.99,
                "Water-resistant speaker with 12 hours of playback.",
            ),
            (
                "Studio Monitor Speakers (Pair)",
                249.99,
                None,
                "Flat-response monitors for accurate mixing and mastering.",
            ),
        ],
    },
    "Computing": {
        "color": (46, 125, 87),
        "products": [
            (
                "Mechanical Keyboard",
                129.99,
                99.99,
                "Hot-swappable mechanical keyboard with per-key RGB lighting.",
            ),
            ("Wireless Ergonomic Mouse", 49.99, None, "Vertical mouse designed to reduce wrist strain."),
            (
                "27-inch 4K Monitor",
                379.99,
                329.99,
                "IPS panel with 99% sRGB coverage and USB-C connectivity.",
            ),
            ("1TB Portable SSD", 109.99, None, "Pocket-sized drive with read speeds up to 1050 MB/s."),
        ],
    },
    "Photography": {
        "color": (128, 74, 35),
        "products": [
            (
                "Mirrorless Camera Body",
                1299.00,
                1149.00,
                "24MP full-frame sensor with in-body image stabilization.",
            ),
            (
                "50mm f/1.8 Prime Lens",
                199.00,
                None,
                "Lightweight prime lens ideal for portraits and low light.",
            ),
            ("Aluminum Travel Tripod", 89.00, 69.00, "Compact tripod that folds to 16 inches for travel."),
            ("Camera Backpack", 79.00, None, "Weatherproof backpack with padded compartments."),
        ],
    },
    "Home Office": {
        "color": (95, 60, 128),
        "products": [
            (
                "Adjustable Standing Desk",
                429.00,
                379.00,
                "Electric sit-stand desk with programmable height presets.",
            ),
            ("Ergonomic Office Chair", 259.00, None, "Mesh-back chair with adjustable lumbar support."),
            ("Monitor Arm (Single)", 69.00, 54.00, "Gas-spring arm that frees up desk space."),
            ("LED Desk Lamp", 39.00, None, "Dimmable lamp with adjustable color temperature."),
        ],
    },
}


def generate_placeholder_image(text: str, color: tuple[int, int, int]) -> ContentFile:
    width, height = 800, 800
    image = Image.new("RGB", (width, height), color=color)
    draw = ImageDraw.Draw(image)

    accent = tuple(min(c + 40, 255) for c in color)
    draw.rectangle([0, height - 140, width, height], fill=accent)

    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 42)
    except OSError:
        font = ImageFont.load_default()

    wrapped = text if len(text) <= 22 else text[:19] + "..."
    bbox = draw.textbbox((0, 0), wrapped, font=font)
    text_w = bbox[2] - bbox[0]
    draw.text(((width - text_w) / 2, height - 100), wrapped, font=font, fill="white")

    buffer = io.BytesIO()
    image.save(buffer, format="JPEG", quality=85)
    return ContentFile(buffer.getvalue(), name="placeholder.jpg")


class Command(BaseCommand):
    help = "Populate the database with demo categories and products (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--flush",
            action="store_true",
            help="Delete existing catalog data before seeding.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options["flush"]:
            ProductImage.objects.all().delete()
            Product.objects.all().delete()
            Category.objects.all().delete()
            self.stdout.write(self.style.WARNING("Cleared existing catalog data."))

        random.seed(42)
        created_products = 0

        for category_name, data in CATEGORIES.items():
            category, _ = Category.objects.get_or_create(
                name=category_name,
                defaults={"description": f"Everything you need in {category_name.lower()}."},
            )

            for name, price, discount_price, description in data["products"]:
                if Product.objects.filter(name=name).exists():
                    continue

                product = Product.objects.create(
                    category=category,
                    name=name,
                    description=description,
                    price=price,
                    discount_price=discount_price,
                    stock=random.randint(0, 60),
                    is_featured=random.random() < 0.3,
                )
                image_file = generate_placeholder_image(name, data["color"])
                image = ProductImage(product=product, alt_text=name, is_primary=True)
                image.image.save(image_file.name, image_file, save=True)
                created_products += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete: {Category.objects.count()} categories, "
                f"{created_products} new products created."
            )
        )
