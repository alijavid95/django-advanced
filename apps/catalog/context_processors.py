from .models import Category


def categories(request):
    """Expose the category list to every template (used by the navbar)."""
    return {"nav_categories": Category.objects.all()}
