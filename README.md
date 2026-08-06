# ShopSphere

A full e-commerce demo store built with Django, written as a learning project
to show what a reasonably "production-shaped" Django app looks like: a real
project layout, a custom user model, a catalog with categories and reviews, a
session-based cart, a checkout flow that creates real orders, Docker/Compose
for local dev and production, tests, and CI.

![ShopSphere home page](docs/screenshots/home.png)

<details>
<summary>More screenshots</summary>

![Product detail page with reviews](docs/screenshots/product-detail.png)
![Checkout page](docs/screenshots/checkout.png)

</details>

## Features

- **Catalog** — categories, products with sale pricing, multiple images per
  product, customer star ratings and reviews.
- **Accounts** — email-based login (custom user model), signup, profile
  editing, password reset by email.
- **Cart** — session-based, no login required to browse or add to cart.
- **Checkout** — creates a real `Order`/`OrderItem` record, decrements stock
  under a row lock (`select_for_update`) so two shoppers can't oversell the
  last unit, and shows an order history/detail page. Payment is mocked (the
  order is marked paid immediately) — see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
  for notes on wiring up a real processor like Stripe.
- **Admin** — Django admin, customized for managing products, images, orders.
- **SEO/ops basics** — `sitemap.xml`, `robots.txt`, a `/health/` endpoint,
  branded 404/500 pages.

## Tech stack

| Layer      | Choice                                                        |
|------------|-----------------------------------------------------------------|
| Backend    | Django 5, Python 3.12                                          |
| Database   | PostgreSQL 16 (SQLite for local dev without Docker)             |
| Frontend   | Django templates, Bootstrap 5 + Bootstrap Icons (self-hosted, not CDN) |
| Forms      | django-crispy-forms                                             |
| Static/media | WhiteNoise (static), local filesystem (media)                 |
| Containers | Docker, Docker Compose (separate dev/prod compose files, nginx reverse proxy in prod) |
| Tests      | pytest-django                                                   |
| CI         | GitHub Actions (lint, migration check, tests)                   |

## Project structure

```
config/                  # Django project package (settings, root urls, wsgi/asgi)
  settings/
    base.py               # shared settings
    dev.py                 # local dev (SQLite by default, debug toolbar)
    prod.py                 # hardened settings for deployment
apps/
  accounts/               # custom User model, auth views, password reset
  catalog/                # Category, Product, ProductImage, Review + seed_data command
  cart/                   # session-based cart
  orders/                 # checkout, Order/OrderItem
  core/                   # home page, health check, shared templates context
templates/                # base.html, navbar/footer, 404/500, robots.txt
static/                   # custom CSS/JS + vendor/ (self-hosted Bootstrap)
docker/                   # Dockerfile, entrypoint.sh, nginx.conf
requirements/             # base / dev / prod pip requirements
```

Each Django app owns its own `models.py`, `views.py`, `urls.py`, `admin.py`,
`tests.py`, and `templates/<app_name>/`, which is the standard way to keep a
multi-app Django project navigable as it grows.

## Getting started (without Docker)

Requires Python 3.12+.

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements/dev.txt

cp .env.example .env               # defaults work as-is for local dev (SQLite)

python manage.py migrate
python manage.py seed_data         # creates demo categories/products/images
python manage.py createsuperuser   # optional, for /admin/

python manage.py runserver
```

Visit http://127.0.0.1:8000/. Admin is at http://127.0.0.1:8000/admin/.

## Getting started (with Docker Compose)

Requires Docker and Docker Compose. See
[docs/DOCKER_AND_GIT_GUIDE.md](docs/DOCKER_AND_GIT_GUIDE.md) for a full,
beginner-friendly walkthrough of every command below.

```bash
cp .env.example .env
docker compose up --build
```

This starts a PostgreSQL container and a Django dev server container. On
first boot the Django container waits for Postgres, then runs migrations
automatically (see `docker/django/entrypoint.sh`). In another terminal:

```bash
docker compose exec web python manage.py seed_data
docker compose exec web python manage.py createsuperuser
```

Visit http://localhost:8000/.

For a production-style run (gunicorn + nginx reverse proxy, hardened
settings) see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Running tests

```bash
python -m pytest              # or: docker compose exec web python -m pytest
flake8 apps config manage.py
black --check apps config manage.py
```

CI runs all three (plus `makemigrations --check`) on every push — see
[.github/workflows/ci.yml](.github/workflows/ci.yml).

## Environment variables

See [.env.example](.env.example) for the full list with comments. The
important ones:

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | Required in production; dev has an insecure fallback. |
| `DATABASE_URL` | `postgres://user:pass@host:port/db`. Unset = SQLite in dev. |
| `DJANGO_ALLOWED_HOSTS` / `DJANGO_CSRF_TRUSTED_ORIGINS` | Comma-separated, required in prod. |
| `DJANGO_SECURE_SSL_REDIRECT` | Set `False` if you're not behind HTTPS yet. |

## Known limitations / ideas to extend it

This is a learning project, scoped deliberately. Natural next steps if you
want to keep building on it:

- Payment is mocked — integrate Stripe Checkout or a similar processor.
- No guest checkout — an account is required to buy.
- No inventory beyond a single `stock` integer (no variants/SKUs).
- No rate limiting on login/signup — add `django-ratelimit` or similar before
  exposing this publicly.
- Media files are stored on local disk — swap in `django-storages` + S3 (or
  equivalent) for a multi-server deployment.

## License

MIT — see [LICENSE](LICENSE).
