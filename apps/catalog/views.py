from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render
from django.core.paginator import Paginator

from .forms import ReviewForm
from .models import Category, Product


def product_list(request):
    products = Product.objects.active().with_related()

    query = request.GET.get("q", "").strip()
    if query:
        products = products.filter(Q(name__icontains=query) | Q(description__icontains=query))

    sort = request.GET.get("sort", "newest")
    sort_map = {
        "newest": "-created_at",
        "price_asc": "price",
        "price_desc": "-price",
        "name": "name",
    }
    products = products.order_by(sort_map.get(sort, "-created_at"))

    paginator = Paginator(products, 12)
    page_obj = paginator.get_page(request.GET.get("page"))

    context = {
        "page_obj": page_obj,
        "products": page_obj.object_list,
        "query": query,
        "sort": sort,
        "category": None,
    }
    return render(request, "catalog/product_list.html", context)


def category_detail(request, slug):
    category = get_object_or_404(Category, slug=slug)
    products = Product.objects.active().with_related().filter(category=category).order_by("-created_at")

    paginator = Paginator(products, 12)
    page_obj = paginator.get_page(request.GET.get("page"))

    context = {
        "page_obj": page_obj,
        "products": page_obj.object_list,
        "category": category,
        "query": "",
        "sort": "newest",
    }
    return render(request, "catalog/product_list.html", context)


def product_detail(request, slug):
    product = get_object_or_404(
        Product.objects.active().with_related().prefetch_related("reviews__user"), slug=slug
    )
    related_products = (
        Product.objects.active().with_related().filter(category=product.category).exclude(pk=product.pk)[:4]
    )

    user_review = None
    if request.user.is_authenticated:
        user_review = product.reviews.filter(user=request.user).first()

    review_form = ReviewForm(instance=user_review)

    context = {
        "product": product,
        "related_products": related_products,
        "reviews": product.reviews.select_related("user").exclude(pk=getattr(user_review, "pk", None)),
        "user_review": user_review,
        "review_form": review_form,
    }
    return render(request, "catalog/product_detail.html", context)


@login_required
def submit_review(request, slug):
    product = get_object_or_404(Product, slug=slug)
    instance = product.reviews.filter(user=request.user).first()

    if request.method == "POST":
        form = ReviewForm(request.POST, instance=instance)
        if form.is_valid():
            review = form.save(commit=False)
            review.product = product
            review.user = request.user
            review.save()
            messages.success(request, "Thanks — your review has been saved.")
    return redirect(product.get_absolute_url())
