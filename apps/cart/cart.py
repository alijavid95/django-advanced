from decimal import Decimal

from django.conf import settings

from apps.catalog.models import Product


class Cart:
    """A session-backed shopping cart.

    Storing only ``{product_id: quantity}`` in the session keeps it small
    and immune to stale price data — prices are always re-read from the
    database when the cart is rendered or checked out.
    """

    def __init__(self, request):
        self.session = request.session
        cart = self.session.get(settings.CART_SESSION_ID)
        if cart is None:
            cart = self.session[settings.CART_SESSION_ID] = {}
        self.cart = cart

    def add(self, product: Product, quantity: int = 1, override_quantity: bool = False):
        product_id = str(product.id)
        if product_id not in self.cart:
            self.cart[product_id] = {"quantity": 0}

        if override_quantity:
            self.cart[product_id]["quantity"] = quantity
        else:
            self.cart[product_id]["quantity"] += quantity

        self.cart[product_id]["quantity"] = max(0, min(self.cart[product_id]["quantity"], product.stock))
        if self.cart[product_id]["quantity"] == 0:
            del self.cart[product_id]
        self.save()

    def remove(self, product: Product):
        product_id = str(product.id)
        if product_id in self.cart:
            del self.cart[product_id]
            self.save()

    def save(self):
        self.session.modified = True

    def clear(self):
        self.session[settings.CART_SESSION_ID] = {}
        self.save()

    def __iter__(self):
        product_ids = self.cart.keys()
        products = Product.objects.active().filter(id__in=product_ids).with_related()
        products_by_id = {str(p.id): p for p in products}

        for product_id, item in self.cart.items():
            product = products_by_id.get(product_id)
            if product is None:
                continue
            quantity = item["quantity"]
            yield {
                "product": product,
                "quantity": quantity,
                "unit_price": product.current_price,
                "total_price": product.current_price * quantity,
            }

    def __len__(self):
        # Route through __iter__ rather than the raw session dict so a
        # product that was deactivated after being added doesn't inflate
        # the badge count shown in the navbar.
        return sum(item["quantity"] for item in self)

    def get_total_price(self) -> Decimal:
        return sum((item["total_price"] for item in self), Decimal("0.00"))
