# RepLog

**Live app:** https://myreplog.duckdns.org

RepLog is a workout tracker for people who lift weights and want a simple way to log their training and see their progress, without spreadsheets or a paper notebook. You log a workout for a date, add sets with reps and weight, and RepLog keeps the history, totals and personal records for you. An exercise library with form videos helps you pick exercises and do them correctly.

## Features

- Sign up, log in and log out (token authentication); every workout is private to its owner
- Log workouts by date, each with sets of reps and weight in **kg or lb** (preferred unit saved per user)
- Edit and delete workouts and sets
- **Repeat** a past workout to copy its sets to today
- **Total weight lifted** for each workout
- **Dashboard** with progress over time and personal records
- **Exercise library**: search and filter by category, muscle and equipment; see each exercise's description and muscles worked
- **Form videos**: a YouTube video showing proper form for each exercise

## External APIs

Both APIs are called **server-side** from Django (`api_app`) with `requests`, so the browser never talks to them directly and no key reaches the frontend. Responses are cached in **Redis** to keep the app fast and stay inside the YouTube quota.

| API | Used for | Key | Cache |
|---|---|---|---|
| [wger](https://wger.de/en/software/api) | Exercise library: search and filter exercises by category, muscle and equipment; descriptions and muscles worked | Public, no key | 24 hours |
| [YouTube Data API v3](https://developers.google.com/youtube/v3) | Finds a proper-form video for each exercise | `YOUTUBE_API_KEY`, kept on the server | 7 days |

If either API is down or times out, the endpoint returns `503` with a friendly message.

## Tech stack

| Layer | Tools |
|---|---|
| Infrastructure | Docker Compose, Nginx, Gunicorn |
| Backend | Django, Django REST Framework, Psycopg3, requests |
| Data | PostgreSQL, Redis (cache) |
| Frontend | React, Vite, Tailwind CSS, axios |

Nginx serves the React app and proxies `/api/` to the Django container. In production it serves HTTPS on port 443 and redirects port 80 to it.

## Run locally

**Requirements:** Docker Desktop (includes Docker Compose) and Git.

1. Clone the repo:

   ```bash
   git clone https://github.com/marialunacalcano/replog.git
   cd replog
   ```

2. Create your `.env` and fill in the values (see [Environment variables](#environment-variables)):

   ```bash
   cp .env.example .env
   ```

   - **`SECRET_KEY`**: generate one with
     ```bash
     python3 -c "import secrets; print(secrets.token_urlsafe(50))"
     ```
   - **`YOUTUBE_API_KEY`**: in the [Google Cloud Console](https://console.cloud.google.com/), create a project, open **APIs & Services → Library**, enable **YouTube Data API v3**, then go to **Credentials → Create credentials → API key**. Copy the key into `.env`. The free quota allows about 100 searches a day.
   - Example local values: `DEBUG=True`, `ALLOWED_HOSTS=localhost,127.0.0.1`, `CSRF_TRUSTED_ORIGINS=http://localhost`, `CORS_ALLOWED_ORIGINS=http://localhost`, `DATABASE_URL=postgres://<POSTGRES_USER>:<POSTGRES_PASSWORD>@db:5432/<POSTGRES_DB>`, `REDIS_URL=redis://redis:6379/0`.

3. Start the app and create the database tables:

   ```bash
   docker compose up --build
   docker compose exec backend python manage.py migrate   # in a second terminal, first run only
   ```

4. Open **http://localhost** and sign up.

### Run the tests

```bash
docker compose exec backend python manage.py test
```

The tests use `APITestCase` and mock the wger and YouTube calls, so they don't need internet access or an API key.

## Environment variables

Every variable in `.env.example`. Never commit `.env`.

| Variable | What it's for |
|---|---|
| `SECRET_KEY` | Django's secret key for signing; a long random string |
| `DEBUG` | `True` for local development, `False` in production |
| `ALLOWED_HOSTS` | Comma-separated hostnames Django will serve (e.g. `localhost`, the server IP, the domain) |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated origins trusted for CSRF (e.g. `http://localhost`, `https://<domain>`) |
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins allowed to call the API from a browser |
| `POSTGRES_DB` | Name of the PostgreSQL database the `db` container creates |
| `POSTGRES_USER` | PostgreSQL user |
| `POSTGRES_PASSWORD` | PostgreSQL password |
| `DATABASE_URL` | Connection string Django uses: `postgres://<user>:<password>@db:5432/<db>` |
| `REDIS_URL` | Redis connection for the cache: `redis://redis:6379/0` |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key for form videos (server-side only) |

## API endpoints

All under `/api/v1/`. Every endpoint except sign up and log in needs the header `Authorization: Token <token>`. Workouts and sets are scoped to the logged-in user; another user's record returns `404`.

| Method | Endpoint | What it does |
|---|---|---|
| POST | `users/create/` | Sign up → `201` with token |
| POST | `users/login/` | Log in → `200` with token |
| POST | `users/logout/` | Log out (deletes the token) → `204` |
| GET, PATCH | `users/` | Current user; update e.g. preferred unit |
| GET, POST | `workouts/` | List workouts (`?date=YYYY-MM-DD` filter) / create one |
| GET, PUT, PATCH, DELETE | `workouts/<id>/` | Read, update or delete one workout |
| GET | `workouts/my/` | Latest workout of each name (the "My workouts" templates) |
| POST | `workouts/<id>/repeat/` | Copy a workout and its sets to a new workout → `201` |
| GET, POST | `workouts/<id>/sets/` | List / add sets of a workout |
| GET, PUT, PATCH, DELETE | `workouts/<id>/sets/<set_id>/` | Read, update or delete one set |
| GET | `dashboard/` | Progress and personal records summary |
| GET | `exercises/` | Search wger exercises (`?search=`, `?category=`, `?muscle=`, `?equipment=`) |
| GET | `exercises/filters/` | Categories, muscles and equipment for the filters |
| GET | `exercises/<wger_id>/` | One exercise: description and muscles worked |
| GET | `exercises/<wger_id>/video/` | A YouTube form video for the exercise |

## Claude Code configuration

This project was built with [Claude Code](https://claude.com/claude-code). The configuration is checked in so anyone working on the repo gets the same setup. Project conventions are in `CLAUDE.md`.

- **`.claude/settings.json`**: permissions. *Allows* `docker compose exec backend python manage.py test` to run without a prompt; *denies* reading `.env` (`Read(./.env)`, `Read(./**/.env)`, `cat .env`) so secrets never enter the conversation.
- **Skills (`.claude/skills/`)**
  - `drf-endpoint`: the recipe for adding or changing a REST endpoint the RepLog way: model, serializer, `AllX` / `AX` APIViews scoped to `request.user`, `/api/v1/` URLs, status codes, and `APITestCase` tests.
  - `save-step`: end-of-step save, run only when typed as `/save-step [message]`: runs the backend tests, checks `git status` for secrets, commits and pushes to `main`.
- **Agent (`.claude/agents/`)**
  - `api-reviewer`: a read-only reviewer (Read, Grep, Glob) that checks the Django endpoints for REST URLs, status codes, per-user ownership, `400` validation, success and failure tests, and secrets in code. It reports problems and never edits files.
- **MCP server (`.mcp.json`)**
  - `playwright` (`npx @playwright/mcp@latest`): lets Claude open the app in a real browser to click through pages and take screenshots to check the UI.

## Deploy to EC2

Production uses `docker-compose.prod.yml`: Django runs under Gunicorn, and Nginx serves the built React app and proxies `/api/`, `/admin/` and `/static/` to Django. Nginx listens on ports 80 and 443; port 80 only redirects to `https://myreplog.duckdns.org`.

### 1. Connect to the server

```bash
chmod 600 replog-key.pem
ssh -i replog-key.pem ubuntu@<ec2-ip>
```

### 2. Install Docker (Ubuntu 24.04)

Docker's official apt repository, with the `docker-ce` packages (Engine, CLI and the Compose plugin):

```bash
# Docker's GPG key
sudo apt update
sudo apt install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

# Docker's apt repository
sudo tee /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF

sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl status docker   # should show "active (running)"
```

Optional check: `sudo docker run hello-world`.

Docker commands on the server are run with `sudo`. `systemctl is-enabled docker` should print `enabled`. That means Docker starts on boot, and `restart: always` then brings the containers back.

### 3. Clone the repo

```bash
git clone https://github.com/marialunacalcano/replog.git
cd replog
```

### 4. Create `.env` on the server

```bash
cp .env.example .env
nano .env
```

| Variable | Production value |
|---|---|
| `SECRET_KEY` | A new long random string: `python3 -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `<ec2-ip>` (comma-separated; the domain is added in step 7) |
| `CSRF_TRUSTED_ORIGINS` | `http://<ec2-ip>` |
| `CORS_ALLOWED_ORIGINS` | `http://<ec2-ip>` |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Your choice; use a strong password |
| `DATABASE_URL` | `postgres://<POSTGRES_USER>:<POSTGRES_PASSWORD>@db:5432/<POSTGRES_DB>` |
| `REDIS_URL` | `redis://redis:6379/0` |
| `YOUTUBE_API_KEY` | Your key |

Never commit this file.

### 5. Start the app

```bash
sudo docker compose -f docker-compose.prod.yml up -d --build
```

The backend runs `migrate` every time it starts, then starts Gunicorn. To create an admin user:

```bash
sudo docker compose -f docker-compose.prod.yml exec backend python manage.py createsuperuser
```

### 6. Check it

- `http://<ec2-ip>/` shows the app; you can register and log in
- `http://<ec2-ip>/admin/` shows the styled admin login
- `sudo reboot`, wait a minute, and the app is back by itself

### 7. HTTPS with Let's Encrypt

The domain `myreplog.duckdns.org` points at the EC2 IP. Certbot's **standalone** mode briefly runs its own web server on port 80 to prove you own the domain, so the containers are stopped while it runs. The certificate is saved in `/etc/letsencrypt/live/myreplog.duckdns.org/`, which `docker-compose.prod.yml` mounts read-only into the Nginx container.

**a. Check disk space and clean up Docker.** A small instance fills up with old images and build cache:

```bash
df -h
sudo docker system prune -a   # removes stopped containers, unused images and build cache; volumes (the database) are kept
```

**b. Install Certbot with snap:**

```bash
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
```

**c. Stop the containers** so port 80 is free:

```bash
cd ~/replog
sudo docker compose -f docker-compose.prod.yml down
```

**d. Get the certificate:**

```bash
sudo certbot certonly --standalone -d myreplog.duckdns.org
```

**e. Add the renewal hooks.** Certbot renews the certificate automatically before it expires (every 90 days). Renewal also needs port 80, so these hooks stop the app before renewing and start it again afterwards. `sudo sh -c '... > file'` makes the `>` redirect run as root, so the files are actually created:

```bash
sudo sh -c 'printf "#!/bin/sh\ndocker compose -f /home/ubuntu/replog/docker-compose.prod.yml down\n" > /etc/letsencrypt/renewal-hooks/pre/replog-down.sh'
sudo sh -c 'printf "#!/bin/sh\ndocker compose -f /home/ubuntu/replog/docker-compose.prod.yml up -d\n" > /etc/letsencrypt/renewal-hooks/post/replog-up.sh'
sudo chmod +x /etc/letsencrypt/renewal-hooks/pre/replog-down.sh /etc/letsencrypt/renewal-hooks/post/replog-up.sh
cat /etc/letsencrypt/renewal-hooks/pre/replog-down.sh /etc/letsencrypt/renewal-hooks/post/replog-up.sh   # check both files
sudo certbot renew --dry-run   # test a renewal, hooks included
```

**f. Update `.env`** (`nano .env`):

| Variable | Value |
|---|---|
| `ALLOWED_HOSTS` | `myreplog.duckdns.org,<ec2-ip>` |
| `CSRF_TRUSTED_ORIGINS` | `https://myreplog.duckdns.org` |
| `CORS_ALLOWED_ORIGINS` | `https://myreplog.duckdns.org` |

**g. Get the HTTPS config and start the app:**

```bash
git pull
sudo docker compose -f docker-compose.prod.yml up -d --build
```

**h. Check Nginx's config:**

```bash
sudo docker exec nginx-container nginx -t
```

Then open **https://myreplog.duckdns.org**. `http://myreplog.duckdns.org` and `http://<ec2-ip>` should redirect to it.

**i. If HTTPS doesn't load**, the subnet's Network ACL may be blocking port 443 (even when the security group allows it). In the AWS console go to **VPC → Subnets →** your instance's subnet **→ Network ACL → Edit inbound rules** and add a rule allowing **HTTPS (TCP 443)** from `0.0.0.0/0`.

### Update after a new push

```bash
git pull
sudo docker compose -f docker-compose.prod.yml up -d --build
```

### Logs

```bash
sudo docker compose -f docker-compose.prod.yml logs -f backend
sudo docker compose -f docker-compose.prod.yml logs -f nginx
```
