from django import forms

from .models import Order


class CheckoutForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = ["full_name", "email", "phone_number", "address", "city", "postal_code", "country"]
        widgets = {"address": forms.Textarea(attrs={"rows": 2})}
