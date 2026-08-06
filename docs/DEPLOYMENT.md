# Deployment Guide

This document walks through taking ShopSphere from "runs on my machine" to
"runs on a real server," using the production Compose stack already in this
repo (`docker-compose.prod.yml`): gunicorn behind an nginx reverse proxy,
PostgreSQL, and hardened Django settings (`config/settings/prod.py`).

It assumes a Linux server (a cheap VPS from any provider — DigitalOcean,
Hetzner, Linode, a home server, etc. — all work the same way) with Docker and
Docker Compose installed, and a domain name pointed at the server's IP if you
want HTTPS with a real certificate.

## 1. Get the code onto the server

```bash
git clone git@github.com:<your-username>/django-advanced.git
cd django-advanced
```

(See [DOCKER_AND_GIT_GUIDE.md](DOCKER_AND_GIT_GUIDE.md) if you haven't set up
an SSH key for GitHub yet.)

## 2. Configure production environment variables

```bash
cp .env.example .env
```

Edit `.env` and set, at minimum:

- `DJANGO_SECRET_KEY` — generate a real one:
  ```bash
  python3 -c "import secrets; print(secrets.token_urlsafe(50))"
  ```
  `prod.py` deliberately has **no fallback** for this — the app refuses to
  start without it, rather than silently running with a guessable key.
- `DJANGO_DEBUG=False`
- `DJANGO_ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com`
- `DJANGO_CSRF_TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com`
- `POSTGRES_PASSWORD` — a real password, not the `shopsphere` default.
- `DJANGO_SECURE_SSL_REDIRECT=True` once HTTPS is actually working end to end
  (leave `False` until then, or every request will redirect-loop).

## 3. Build and start the stack

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

This starts three containers:

- `db` — PostgreSQL, data persisted in the `postgres_data` named volume.
- `web` — gunicorn running the Django app. Not exposed to the host directly;
  only `nginx` can reach it (see `docker-compose.prod.yml`).
- `nginx` — reverse proxy on port 80. Serves `/static/` and `/media/`
  directly from shared volumes (fast, no Python involved) and forwards
  everything else to `web`.

The entrypoint script (`docker/django/entrypoint.sh`) runs `migrate` and
`collectstatic` automatically on every start, so there's no separate manual
step for those.

Check it's healthy:

```bash
docker compose ps
curl http://localhost/health/
```

## 4. Create an admin user and load demo data (optional)

```bash
docker compose exec web python manage.py createsuperuser
docker compose exec web python manage.py seed_data   # demo catalog, optional
```

## 5. Put HTTPS in front of it

The bundled `nginx.conf` serves plain HTTP on port 80 — enough to prove the
stack works, not enough to ship. The simplest way to add a real TLS
certificate without hand-rolling certbot renewal cron jobs is to put
[Caddy](https://caddyserver.com/) in front of this stack as an additional
reverse proxy (it gets a Let's Encrypt certificate and renews it
automatically). A minimal `Caddyfile` for that:

```
yourdomain.com {
    reverse_proxy localhost:80
}
```

Run Caddy directly on the host (not in Compose) so it can bind ports 80/443
before your app's nginx container does, or point Caddy at the app's nginx
container by service name if you add Caddy as its own Compose service on the
same network. Either way, once Caddy is handling TLS termination, set
`DJANGO_SECURE_SSL_REDIRECT=True` and add `X-Forwarded-Proto` passthrough
(Caddy does this by default) so Django's `SECURE_PROXY_SSL_HEADER` setting
(already configured in `prod.py`) correctly detects HTTPS.

## 6. Backups

Postgres data lives in the `postgres_data` Docker volume. A simple manual
backup:

```bash
docker compose exec db pg_dump -U shopsphere shopsphere > backup-$(date +%F).sql
```

Automate this with a cron job calling the same command, and copy the dump
off the server (e.g. to object storage) — a backup that only lives on the
server it's backing up isn't a backup.

## 7. Deploying updates

```bash
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

This rebuilds the `web` image and recreates the container; `db` and `nginx`
are untouched unless their config changed. There's a brief window of
downtime during the swap — fine for a learning project, but if that matters
for your use case, look into rolling deploys or a platform that does this
for you (Railway, Render, Fly.io, etc. all support Dockerfile-based deploys
directly from this repo with minimal extra config).

## Adding real payments (Stripe)

Checkout currently marks every order `paid` immediately (see
`apps/orders/views.py`, `_place_order`) — there's no payment processor
involved, by design, so the project runs entirely offline. To add Stripe:

1. `pip install stripe`, add `STRIPE_SECRET_KEY`/`STRIPE_PUBLISHABLE_KEY` to
   settings and `.env`.
2. In the checkout view, create a Stripe Checkout Session for the cart total
   instead of immediately creating a `Order.Status.PAID` order — create the
   `Order` as `PENDING` first, redirect the user to the Stripe-hosted
   checkout page.
3. Add a webhook endpoint (`stripe.Webhook.construct_event`) that listens
   for `checkout.session.completed` and flips the matching order to `PAID`
   — this is the only reliable way to know payment succeeded, since the
   user's browser redirect back to your success URL is not itself proof of
   payment.
4. Keep the stock-decrement logic (`select_for_update` in `_place_order`)
   inside that webhook handler, not before — you don't want to reserve stock
   for a checkout session the shopper never completes.
