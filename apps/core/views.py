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
