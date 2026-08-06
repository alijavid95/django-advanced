from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase
from django.urls import reverse

User = get_user_model()


class SignUpTests(TestCase):
    def test_signup_creates_user_and_logs_in(self):
        response = self.client.post(
            reverse("accounts:signup"),
            {
                "email": "new@example.com",
                "first_name": "New",
                "last_name": "User",
                "password1": "Sup3rSecret!23",
                "password2": "Sup3rSecret!23",
            },
        )
        self.assertEqual(response.status_code, 302)
        self.assertTrue(User.objects.filter(email="new@example.com").exists())
        self.assertTrue(response.wsgi_request.user.is_authenticated)

    def test_duplicate_email_rejected(self):
        User.objects.create_user(email="taken@example.com", password="Sup3rSecret!23")
        response = self.client.post(
            reverse("accounts:signup"),
            {
                "email": "taken@example.com",
                "first_name": "New",
                "last_name": "User",
                "password1": "Sup3rSecret!23",
                "password2": "Sup3rSecret!23",
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.filter(email="taken@example.com").count() > 1)


class LoginTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="login@example.com", password="Sup3rSecret!23")

    def test_login_with_email(self):
        response = self.client.post(
            reverse("accounts:login"),
            {"username": "login@example.com", "password": "Sup3rSecret!23"},
        )
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.wsgi_request.user.is_authenticated)


class PasswordResetTests(TestCase):
    def test_requesting_reset_sends_email_for_known_address(self):
        User.objects.create_user(email="reset@example.com", password="Sup3rSecret!23")
        response = self.client.post(reverse("accounts:password_reset"), {"email": "reset@example.com"})
        self.assertRedirects(response, reverse("accounts:password_reset_done"))
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("reset@example.com", mail.outbox[0].to)

    def test_requesting_reset_for_unknown_address_does_not_error(self):
        response = self.client.post(reverse("accounts:password_reset"), {"email": "nobody@example.com"})
        self.assertRedirects(response, reverse("accounts:password_reset_done"))
        self.assertEqual(len(mail.outbox), 0)
