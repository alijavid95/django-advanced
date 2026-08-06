from django.contrib import messages
from django.shortcuts import get_object_or_404, redirect, render
from django.views.decorators.http import require_POST

from apps.catalog.models import Product

from .cart import Cart


def cart_detail(request):
    return render(request, "cart/detail.html", {"cart": Cart(request)})


@require_POST
def cart_add(request, product_id):
    cart = Cart(request)
    product = get_object_or_404(Product, id=product_id, is_active=True)
    try:
        quantity = int(request.POST.get("quantity", 1))
    except ValueError:
        quantity = 1

    if not product.in_stock:
        messages.error(request, f"{product.name} is out of stock.")
    else:
        cart.add(product=product, quantity=max(1, quantity))
        messages.success(request, f"Added {product.name} to your cart.")
    return redirect(request.POST.get("next") or "cart:detail")


@require_POST
def cart_update(request, product_id):
    cart = Cart(request)
    product = get_object_or_404(Product, id=product_id)
    try:
        quantity = int(request.POST.get("quantity", 1))
    except ValueError:
        quantity = 1
    cart.add(product=product, quantity=quantity, override_quantity=True)
    return redirect("cart:detail")


@require_POST
def cart_remove(request, product_id):
    cart = Cart(request)
    product = get_object_or_404(Product, id=product_id)
    cart.remove(product)
    messages.info(request, f"Removed {product.name} from your cart.")
    return redirect("cart:detail")
