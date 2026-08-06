from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render

from apps.cart.cart import Cart

from .forms import CheckoutForm
from .models import Order, OrderItem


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
            with transaction.atomic():
                order = form.save(commit=False)
                order.user = request.user
                order.status = Order.Status.PAID  # mock payment — see README for real Stripe integration
                order.save()

                for item in cart:
                    OrderItem.objects.create(
                        order=order,
                        product=item["product"],
                        price=item["unit_price"],
                        quantity=item["quantity"],
                    )
                    product = item["product"]
                    product.stock = max(0, product.stock - item["quantity"])
                    product.save(update_fields=["stock"])

            cart.clear()
            messages.success(request, f"Order #{order.id} placed successfully!")
            return redirect("orders:detail", order_id=order.id)
    else:
        form = CheckoutForm(initial=initial)

    return render(request, "orders/checkout.html", {"form": form, "cart": cart})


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
