from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render

from apps.cart.cart import Cart
from apps.catalog.models import Product

from .forms import CheckoutForm
from .models import Order, OrderItem


class InsufficientStockError(Exception):
    def __init__(self, product_name, available):
        self.product_name = product_name
        self.available = available


@login_required
def checkout(request):
    cart = Cart(request)
    if len(cart) == 0:
        messages.warning(request, "Your cart is empty.")
        return redirect("cart:detail")

    initial = {"full_name": request.user.get_full_name(), "email": request.user.email}

    if request.method == "POST":
        form = CheckoutForm(request.POST, initial=initial)
        if form.is_valid():
            cart_items = list(cart)
            try:
                order = _place_order(request.user, form, cart_items)
            except InsufficientStockError as exc:
                messages.error(
                    request,
                    f'Sorry, only {exc.available} of "{exc.product_name}" left in stock — '
                    "please update your cart and try again.",
                )
                return redirect("cart:detail")

            cart.clear()
            messages.success(request, f"Order #{order.id} placed successfully!")
            return redirect("orders:detail", order_id=order.id)
    else:
        form = CheckoutForm(initial=initial)

    return render(request, "orders/checkout.html", {"form": form, "cart": cart})


def _place_order(user, form, cart_items):
    """Create the order inside a locked transaction so stock can't be oversold.

    ``select_for_update`` locks each product row until commit, so two
    concurrent checkouts for the last unit of the same product can't both
    succeed — the second one re-reads the post-lock stock and raises.
    """
    with transaction.atomic():
        order = form.save(commit=False)
        order.user = user
        order.status = Order.Status.PAID  # mock payment — see README for real Stripe integration
        order.save()

        for item in cart_items:
            product = Product.objects.select_for_update().get(pk=item["product"].pk)
            if product.stock < item["quantity"]:
                raise InsufficientStockError(product.name, product.stock)

            OrderItem.objects.create(
                order=order,
                product=product,
                price=item["unit_price"],
                quantity=item["quantity"],
            )
            product.stock -= item["quantity"]
            product.save(update_fields=["stock"])

    return order


@login_required
def order_history(request):
    orders = request.user.orders.prefetch_related("items__product")
    return render(request, "orders/history.html", {"orders": orders})


@login_required
def order_detail(request, order_id):
    order = get_object_or_404(
        Order.objects.prefetch_related("items__product"), id=order_id, user=request.user
    )
    return render(request, "orders/detail.html", {"order": order})
