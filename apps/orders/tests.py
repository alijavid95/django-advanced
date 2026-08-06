from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from apps.catalog.models import Category, Product

from .models import Order

User = get_user_model()


class CheckoutTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="buyer@example.com", password="Sup3rSecret!23")
        self.client.login(username="buyer@example.com", password="Sup3rSecret!23")
        category = Category.objects.create(name="Audio")
        self.product = Product.objects.create(
            category=category, name="Speaker", description="...", price=40, stock=5
        )
        self.client.post(reverse("cart:add", args=[self.product.id]), {"quantity": 2})

    def test_checkout_requires_login(self):
        self.client.logout()
        response = self.client.get(reverse("orders:checkout"))
        self.assertEqual(response.status_code, 302)
        self.assertIn("/accounts/login/", response.url)

    def test_successful_checkout_creates_order_and_reduces_stock(self):
        response = self.client.post(
            reverse("orders:checkout"),
            {
                "full_name": "Jane Buyer",
                "email": "buyer@example.com",
                "phone_number": "1234567890",
                "address": "1 Market St",
                "city": "Metropolis",
                "postal_code": "00000",
                "country": "Wonderland",
            },
        )
        self.assertEqual(response.status_code, 302)

        order = Order.objects.get(user=self.user)
        self.assertEqual(order.status, Order.Status.PAID)
        self.assertEqual(order.items.count(), 1)
        self.assertEqual(order.total_price, 80)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

        session = self.client.session
        self.assertEqual(session.get("cart", {}), {})

    def test_checkout_with_empty_cart_redirects_to_cart(self):
        self.client.post(reverse("cart:remove", args=[self.product.id]))
        response = self.client.get(reverse("orders:checkout"))
        self.assertRedirects(response, reverse("cart:detail"))

    def test_checkout_rejects_order_when_stock_drops_after_add_to_cart(self):
        # Simulate another customer buying the stock down after this cart
        # already reserved 2 units at add-to-cart time.
        self.product.stock = 1
        self.product.save(update_fields=["stock"])

        response = self.client.post(
            reverse("orders:checkout"),
            {
                "full_name": "Jane Buyer",
                "email": "buyer@example.com",
                "phone_number": "1234567890",
                "address": "1 Market St",
                "city": "Metropolis",
                "postal_code": "00000",
                "country": "Wonderland",
            },
        )
        self.assertRedirects(response, reverse("cart:detail"))
        self.assertFalse(Order.objects.filter(user=self.user).exists())

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 1)
