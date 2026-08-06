from django.core.exceptions import ValidationError
from django.test import TestCase
from django.urls import reverse

from .models import Category, Product


class ProductModelTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Audio")

    def test_slug_is_generated_from_name(self):
        product = Product.objects.create(
            category=self.category, name="Wireless Headphones", description="...", price=100
        )
        self.assertEqual(product.slug, "wireless-headphones")

    def test_duplicate_names_get_unique_slugs(self):
        Product.objects.create(category=self.category, name="Speaker", description="...", price=50)
        second = Product.objects.create(category=self.category, name="Speaker", description="...", price=60)
        self.assertEqual(second.slug, "speaker-2")

    def test_current_price_uses_discount_when_lower(self):
        product = Product.objects.create(
            category=self.category, name="Headset", description="...", price=100, discount_price=80
        )
        self.assertTrue(product.is_on_sale)
        self.assertEqual(product.current_price, 80)

    def test_current_price_ignores_discount_when_not_lower(self):
        product = Product.objects.create(
            category=self.category, name="Mic", description="...", price=100, discount_price=120
        )
        self.assertFalse(product.is_on_sale)
        self.assertEqual(product.current_price, 100)

    def test_discount_price_must_be_lower_than_price(self):
        product = Product(
            category=self.category, name="Overpriced Sale", description="...", price=100, discount_price=150
        )
        with self.assertRaises(ValidationError):
            product.full_clean()


class ProductViewTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Computing")
        self.product = Product.objects.create(
            category=self.category, name="Keyboard", description="...", price=50, stock=5
        )
        self.inactive_product = Product.objects.create(
            category=self.category,
            name="Retired Mouse",
            description="...",
            price=20,
            stock=5,
            is_active=False,
        )

    def test_product_list_shows_only_active_products(self):
        response = self.client.get(reverse("catalog:product_list"))
        self.assertContains(response, "Keyboard")
        self.assertNotContains(response, "Retired Mouse")

    def test_product_detail_page(self):
        response = self.client.get(self.product.get_absolute_url())
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Keyboard")

    def test_inactive_product_returns_404(self):
        response = self.client.get(self.inactive_product.get_absolute_url())
        self.assertEqual(response.status_code, 404)

    def test_search_filters_by_name(self):
        response = self.client.get(reverse("catalog:product_list"), {"q": "Keyboard"})
        self.assertContains(response, "Keyboard")

        response = self.client.get(reverse("catalog:product_list"), {"q": "Nonexistent"})
        self.assertNotContains(response, "Keyboard")

    def test_product_list_query_count_does_not_grow_with_product_count(self):
        # Regression guard: primary_image/average_rating/review_count must
        # read from prefetch_related/annotate rather than issuing one query
        # per product, or this grid page turns into an N+1 as the catalog
        # grows. Two extra products should not add two extra queries.
        for i in range(2):
            Product.objects.create(
                category=self.category, name=f"Extra Product {i}", description="...", price=10, stock=1
            )

        # Prime the session so the count below reflects page-rendering
        # queries only, not the one-time session-creation write.
        self.client.get(reverse("catalog:product_list"))

        with self.assertNumQueries(5):
            self.client.get(reverse("catalog:product_list"))
