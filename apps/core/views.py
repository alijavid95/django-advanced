from django.http import HttpResponse
from django.shortcuts import render

from apps.catalog.models import Category, Product


def home(request):
    featured_products = Product.objects.active().with_related().filter(is_featured=True)[:8]
    latest_products = Product.objects.active().with_related()[:8]
    categories = Category.objects.all()[:6]

    context = {
        "featured_products": featured_products,
        "latest_products": latest_products,
        "categories": categories,
    }
    return render(request, "core/home.html", context)


def about(request):
    return render(request, "core/about.html")


def health(request):
    """Liveness probe for Docker/orchestrators — deliberately does not
    touch the database, so it stays green during DB failover and only
    reports whether the Django process itself is up."""
    return HttpResponse("OK", content_type="text/plain")
