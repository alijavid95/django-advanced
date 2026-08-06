from django.test import TestCase
from django.urls import reverse

from apps.catalog.models import Category, Product


class CartTests(TestCase):
    def setUp(self):
        category = Category.objects.create(name="Audio")
        self.product = Product.objects.create(
            category=category, name="Earbuds", description="...", price=50, stock=3
        )

    def test_add_to_cart(self):
        self.client.post(reverse("cart:add", args=[self.product.id]), {"quantity": 2})
        response = self.client.get(reverse("cart:detail"))
        self.assertContains(response, "Earbuds")
        self.assertContains(response, "100.00")  # 2 x $50

    def test_cannot_exceed_available_stock(self):
        self.client.post(reverse("cart:add", args=[self.product.id]), {"quantity": 99})
        session = self.client.session
        self.assertEqual(session["cart"][str(self.product.id)]["quantity"], self.product.stock)

    def test_remove_from_cart(self):
        self.client.post(reverse("cart:add", args=[self.product.id]), {"quantity": 1})
        self.client.post(reverse("cart:remove", args=[self.product.id]))
        session = self.client.session
        self.assertEqual(session.get("cart", {}), {})
