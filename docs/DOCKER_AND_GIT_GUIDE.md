# Git, GitHub (SSH), and Docker — a step-by-step guide

This guide is for anyone working with this repository for the first time:
setting up an SSH key so you can push to GitHub without typing a password
every time, the day-to-day git workflow, and how to run this project with
Docker Compose. It assumes no prior experience with any of these tools.

## Part 1 — Git & GitHub with SSH

### 1.1 Why SSH instead of HTTPS

GitHub lets you clone/push over HTTPS (username + password/token every
time) or over SSH (a cryptographic key pair, set up once, never typed
again). SSH is the more common setup for day-to-day development, so that's
what this guide covers.

### 1.2 Generate an SSH key

Check if you already have one first:

```bash
ls ~/.ssh/id_ed25519.pub 2>/dev/null && echo "You already have a key" || echo "No key yet"
```

If you don't have one:

```bash
ssh-keygen -t ed25519 -C "your_email@example.com"
```

- When it asks for a file location, press Enter to accept the default
  (`~/.ssh/id_ed25519`).
- When it asks for a passphrase, either press Enter twice for none, or set
  one for extra security (you'll need it once per session, or every time if
  you don't use an SSH agent).

This creates two files:
- `~/.ssh/id_ed25519` — your **private** key. Never share this, never
  commit it to a repo.
- `~/.ssh/id_ed25519.pub` — your **public** key. This is what you give to
  GitHub.

### 1.3 Add the key to the ssh-agent (so you're not prompted every time)

```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
```

### 1.4 Add the public key to your GitHub account

```bash
cat ~/.ssh/id_ed25519.pub
```

Copy the entire output (starts with `ssh-ed25519`). Then in GitHub:
**Settings → SSH and GPG keys → New SSH key** → paste it → **Add SSH key**.

### 1.5 Test the connection

```bash
ssh -T git@github.com
```

The first time, it'll ask you to confirm GitHub's host fingerprint — type
`yes`. You should see:
`Hi <your-username>! You've successfully authenticated...`

### 1.6 Clone this repo over SSH

```bash
git clone git@github.com:<your-username>/django-advanced.git
cd django-advanced
```

If you already cloned it over HTTPS and want to switch the remote to SSH:

```bash
git remote set-url origin git@github.com:<your-username>/django-advanced.git
```

### 1.7 Everyday workflow

```bash
git status                      # what changed?
git checkout -b my-feature      # create + switch to a new branch
# ... make changes ...
git add <files>                 # stage specific files (avoid `git add .` blindly)
git commit -m "Short, clear description of the change"
git push -u origin my-feature   # first push on a new branch
git push                        # subsequent pushes
```

To get other people's changes (or your own from another machine):

```bash
git pull origin main
```

Open a Pull Request on GitHub's website to merge `my-feature` into `main`
once it's ready — this is also where GitHub Actions CI (see
[.github/workflows/ci.yml](../.github/workflows/ci.yml)) runs automatically
and shows you pass/fail before you merge.

## Part 2 — Docker & Docker Compose

### 2.1 The core ideas

- **Image** — a snapshot/recipe for a piece of software and everything it
  needs to run (this project's is built from
  [docker/django/Dockerfile](../docker/django/Dockerfile)).
- **Container** — a running instance of an image. You can start/stop/delete
  containers freely; the image itself doesn't change.
- **Volume** — a persistent storage location outside the container, so data
  (like your Postgres database) survives even if the container is deleted
  and recreated.
- **Compose file** — a YAML file (`docker-compose.yml`) that describes a
  group of containers that work together (here: `db` + `web`), so you start
  them all with one command instead of many `docker run ...` invocations.

### 2.2 Install Docker

Install Docker Desktop (Mac/Windows) or Docker Engine + the Compose plugin
(Linux) from https://docs.docker.com/get-docker/. Verify:

```bash
docker --version
docker compose version
```

### 2.3 Start this project

```bash
cp .env.example .env
docker compose up --build
```

What happens, in order:
1. Docker builds the `web` image from `docker/django/Dockerfile`.
2. It starts the `db` container (Postgres) and waits until it reports
   healthy (`healthcheck` in `docker-compose.yml`).
3. It starts `web`, which runs `docker/django/entrypoint.sh` — that script
   waits for the database, runs `migrate`, then starts the Django dev
   server.

You'll see interleaved logs from both containers. Press `Ctrl+C` to stop.
Add `-d` (`docker compose up --build -d`) to run in the background instead.

### 2.4 Useful day-to-day commands

```bash
docker compose ps                        # what's running
docker compose logs -f web               # follow the web container's logs
docker compose exec web bash             # open a shell inside the running container
docker compose exec web python manage.py shell   # Django shell inside the container
docker compose exec web python manage.py createsuperuser
docker compose down                      # stop and remove containers (keeps volumes/data)
docker compose down -v                   # also delete volumes — THIS WIPES YOUR DATABASE
```

### 2.5 Making code changes

`docker-compose.yml` mounts your project directory into the container
(`.:/app`), so editing files on your host machine takes effect immediately
— the Django dev server auto-reloads, same as running it without Docker.
You do **not** need to rebuild the image for ordinary code changes; you only
need `--build` again when you change `requirements/*.txt` or the
`Dockerfile` itself.

### 2.6 Production mode

`docker-compose.prod.yml` is an *override* file — it changes specific
settings (gunicorn instead of the dev server, no source bind-mount, adds an
nginx reverse proxy) on top of the base file, rather than duplicating it:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for the full production walkthrough,
including environment variables you must change before doing this for real.

## Part 3 — Putting it together

A typical loop once everything above is set up:

1. `git pull` to get the latest code.
2. `docker compose up -d` to make sure your local environment is running.
3. Make a change, see it live at http://localhost:8000/.
4. `docker compose exec web python -m pytest` to make sure you didn't break
   anything.
5. `git add`, `git commit`, `git push` your branch.
6. Open a Pull Request; let CI run; merge once it's green.
7. On the server: `git pull` + rebuild (see Part 2.6 / DEPLOYMENT.md) to
   ship the change.
