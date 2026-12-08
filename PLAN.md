# RepLog — Build Plan (Phase 1)

RepLog is a workout tracker: users log workouts by date, record each set's reps and weight (kg or lb), watch a proper-form video for any exercise, repeat past workouts, and see their progress on a dashboard.

Work on one step at a time. A step is done only when its **Done when** checks pass and the work is committed.

| # | Step | What gets built | Done when |
|---|---|---|---|
| 1 | **Setup** | Repo structure (`backend/`, `frontend/`, `nginx/`), `.gitignore`, `.env.example`, Docker Compose with `db`, `redis`, `backend`, `frontend`, `nginx`; Django project `replog_proj` (no migrations run); Vite + React app; Nginx proxies `/api/` to Django and `/` to Vite | `docker compose up` starts all 5 services; `http://localhost/` shows the React page; `http://localhost/api/v1/test/` returns JSON from Django; `.env` is not tracked by git |
| 2 | **Claude Code config** | `.claude/settings.json` (permissions), one project skill in `.claude/skills/`, one agent in `.claude/agents/`, `.mcp.json` (secrets as env vars only) | All four files committed and specific to RepLog |
| 3 | **Authentication** | `user_app`: custom `User` (email login, `preferred_unit` kg/lb) + `UserManager` + Token, set as `AUTH_USER_MODEL` **before the first migrate**; endpoints `POST /api/v1/users/create/`, `POST /api/v1/users/login/`, `POST /api/v1/users/logout/`, `GET` and `PATCH /api/v1/users/`; token auth + `IsAuthenticated` as defaults; tests | Register, log in, log out, and update account work; no token → 401; tests pass |
| 4 | **Workouts + Sets CRUD** | `workout_app`: `Workout` and `Set` models, serializers (with `total_weight`), views scoped to the logged-in user: `/api/v1/workouts/`, `/api/v1/workouts/<id>/`, `/api/v1/workouts/<id>/sets/`, `/api/v1/workouts/<id>/sets/<set_id>/`; tests | Full CRUD on both resources; another user's workout → 404; tests pass |
| 5 | **Minimal frontend** | `utilities.jsx` (`api` axios instance, auth + workout functions), `router.jsx` with loaders, Auth page (register/login), Workouts page (list, create, edit, delete), log out; remove the Step 1 `/api/v1/test/` endpoint (`TestView` and its URL) once `App.jsx` no longer calls it | A user can register, log in, manage workouts, and log out in the browser |
| 6 | **First deploy (AWS EC2)** | AWS account secured (root MFA, IAM admin user with MFA, billing alerts, monthly budget); EC2 Ubuntu Server 24.04 LTS, t3.micro, `.pem` key (`chmod 600`), security group: SSH from My IP, HTTP + HTTPS from anywhere; Docker installed; repo cloned; `.env` created on the server; production settings from env (`SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, CORS), Gunicorn, Nginx serving the React build; `restart: always` on every service; `docker compose up -d` and migrations | App works at `http://<ec2-ip>/` and comes back by itself after an EC2 reboot |
| 7 | **Workout features** | Repeat workout (`POST /api/v1/workouts/<id>/repeat/`), My workouts (latest workout per name), filter by date, kg/lb preference in totals | Features work; tests pass |
| 8 | **External APIs + Redis** | `api_app`: wger exercise library and YouTube form video, called from Django with `requests` (timeout, key from `.env`); responses cached in Redis | Exercise search and videos work; the YouTube key never reaches the browser or git |
| 9 | **Dashboard** | `GET /api/v1/dashboard/`: workouts this week/month, weight lifted this week, last workout, personal records, recent workouts | Endpoint returns correct numbers in the user's unit |
| 10 | **Full frontend** | All pages from the design (Dashboard, Workouts with History / My workouts tabs, Workout detail with sets, Exercise library, Exercise detail with video, Account); full CRUD for workouts and sets in the UI; empty, loading, and error states; works on a phone | Every feature usable in the browser; consistent design |
| 11 | **HTTPS + submission** | Domain pointed at EC2, Let's Encrypt certificate with Certbot, Nginx on 443 with 80 → 443 redirect; README (description, APIs, how to run with `docker compose up`), complete `.env.example` | Live HTTPS URL works; README and repo ready to submit |

## Out of scope for Phase 1
Workout plans and routines (templates), profile with BMR/TDEE/calorie targets, body measurements, social features.
