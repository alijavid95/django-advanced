from django.contrib.auth.models import AbstractUser
from django.db import models

from .managers import UserManager


class User(AbstractUser):
    """Custom user model that authenticates with email instead of username.

    Keeping ``username`` (auto-generated from email) avoids touching every
    place Django's ecosystem assumes a username exists, while login itself
    goes through email — the field shoppers actually remember.
    """

    username = models.CharField(max_length=150, unique=True, blank=True)
    email = models.EmailField("email address", unique=True)
    phone_number = models.CharField(max_length=20, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    objects = UserManager()

    class Meta:
        ordering = ["-date_joined"]

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        if not self.username:
            self.username = self.email
        super().save(*args, **kwargs)
