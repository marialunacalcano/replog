# RepLog

A workout tracker: log workouts by date, record each set's reps and weight, and see your progress.

## Run locally (development)

```bash
cp .env.example .env   # then fill in the values
docker compose up --build
```

Open http://localhost/.

## Deploy to EC2

Production uses `docker-compose.prod.yml`: Django runs under Gunicorn, and Nginx serves the built React app and proxies `/api/`, `/admin/` and `/static/` to Django. Only port 80 is open to the internet.

### 1. Connect to the server

```bash
chmod 600 replog-key.pem
ssh -i replog-key.pem ubuntu@<ec2-ip>
```

### 2. Install Docker (Ubuntu 24.04)

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
sudo usermod -aG docker ubuntu
exit   # log out and SSH back in so the docker group applies
```

`systemctl is-enabled docker` should print `enabled`. That means Docker starts on boot, and `restart: always` then brings the containers back.

### 3. Clone the repo

```bash
git clone https://github.com/<your-user>/replog.git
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
| `ALLOWED_HOSTS` | `<ec2-ip>` (comma-separated; add the domain later) |
| `CSRF_TRUSTED_ORIGINS` | `http://<ec2-ip>` |
| `CORS_ALLOWED_ORIGINS` | `http://<ec2-ip>` |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Your choice; use a strong password |
| `DATABASE_URL` | `postgres://<POSTGRES_USER>:<POSTGRES_PASSWORD>@db:5432/<POSTGRES_DB>` |
| `REDIS_URL` | `redis://redis:6379/0` |
| `YOUTUBE_API_KEY` | Your key |

Never commit this file.

### 5. Start the app

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

The backend runs `migrate` every time it starts, then starts Gunicorn. To create an admin user:

```bash
docker compose -f docker-compose.prod.yml exec backend python manage.py createsuperuser
```

### 6. Check it

- `http://<ec2-ip>/` shows the app; you can register and log in
- `http://<ec2-ip>/admin/` shows the styled admin login
- `sudo reboot`, wait a minute, and the app is back by itself

### Update after a new push

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

### Logs

```bash
docker compose -f docker-compose.prod.yml logs -f backend
docker compose -f docker-compose.prod.yml logs -f nginx
```
