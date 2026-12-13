# RepLog — project conventions

Write simple, explicit code that follows the patterns below. Prefer readable over clever or short. If a task needs a library or pattern not listed here, ask before using it. The build order is in `PLAN.md`.

## Stack
Docker Compose · PostgreSQL · Redis · Nginx · Gunicorn · WhiteNoise · Django · Django REST Framework · Psycopg3 · dj-database-url · django-cors-headers · requests · React · Vite · React Router DOM · axios · Tailwind CSS · Inter (@fontsource-variable/inter) · Lucide React (lucide-react)

## Project structure
- Backend apps: `user_app` (custom user + auth), `workout_app` (Workout, Set), `api_app` (third-party APIs: wger, YouTube)
- Frontend: `src/router.jsx`, `src/App.jsx`, `src/utilities.jsx`, `src/pages/`, `src/components/`
- Nginx on port 80 serves the React app and proxies `/api/` to the Django container

## Backend (Django / DRF)
- **URLs:** under `/api/v1/`, plural nouns, trailing slash, no verbs. Allowed exceptions: `users/create/`, `users/login/`, `users/logout/`, `workouts/my/`, `workouts/<id>/repeat/`, `exercises/filters/`, `exercises/<wger_id>/video/`, `dashboard/` (read-only summary, GET only).
- **Views:** `APIView` classes only. One class for the collection and one for a single record: `AllWorkouts` / `AWorkout`, `WorkoutSets` / `AWorkoutSet`. No ViewSets, routers, generic views, or mixins.
- **Read one:** `get_object_or_404(Workout, id=id, user=request.user)` — every lookup is scoped to the logged-in user; another user's record returns 404.
- **Read many:** `Workout.objects.filter(user=request.user)`; filters with `request.query_params.get(...)`.
- **Create:** `Serializer(data=request.data)` → `is_valid(raise_exception=True)` → `save(...)` → `Response(serializer.data, status=status.HTTP_201_CREATED)`.
- **Update:** `Serializer(instance, data=request.data)` for PUT, add `partial=True` for PATCH → 200 with the updated record.
- **Delete:** `instance.delete()` → `Response(status=status.HTTP_204_NO_CONTENT)`.
- **Nested resources:** the URL decides the parent — `data = {**request.data, "workout": workout.id}`.
- **Models:** field validators (`MinValueValidator`), `choices` for fixed values, `ForeignKey(..., on_delete=models.CASCADE, related_name=...)`, `settings.AUTH_USER_MODEL` for the user.
- **Serializers:** `ModelSerializer`; `write_only` / `read_only`; `SerializerMethodField` for calculated values (`token`, `total_weight`).
- **Auth:**
  - `User(AbstractBaseUser, PermissionsMixin)` with `email` as `USERNAME_FIELD`, `is_staff`, `is_active`, `preferred_unit`; `UserManager(BaseUserManager)` with `create_user` (normalize email, `set_password`, save, `Token.objects.create`) and `create_superuser`.
  - `AUTH_USER_MODEL` is set before the first `migrate`.
  - `REST_FRAMEWORK` defaults: `TokenAuthentication` + `IsAuthenticated`.
  - Sign up and log in views: `authentication_classes = []`, `permission_classes = [AllowAny]`; log in uses `authenticate()` and `Token.objects.get_or_create`; log out deletes `request.user.auth_token`.
  - Serializer `create()` calls `create_user`; `update()` pops the password and uses `set_password`.
- **Third-party APIs:** `APIView` in `api_app/views.py`; `requests.get(url, params=..., headers=..., timeout=10)`; check `response.status_code` before `response.json()`; return only the fields the frontend needs; keys from `os.environ.get("YOUTUBE_API_KEY")`; `.env` loaded with `load_dotenv()` in settings.
- **Settings from the environment:** `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL` read with `os.environ`; Gunicorn in the Dockerfile CMD; `runserver` only in `docker-compose.yml` for development.
- **Tests:** `APITestCase`; `setUp` creates a user with `create_user` and calls `self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")`; `reverse(...)`; `format="json"`; one passing and one failing test per endpoint.

## Frontend (React)
- Function components with `useState` / `useEffect`; `async` / `await`; axios only (no `fetch`).
- `utilities.jsx`:
  - `export const api = axios.create({ baseURL: "/api/v1/" })`
  - `userAuth(email, password, create)`, `userConfirmation()`, `userLogOut()`
  - one function per API call (`getWorkouts`, `createWorkout`, `updateWorkout`, `deleteWorkout`, …): check `response.status`, return the data, or `null` / `[]` on failure
  - check the exact status code the backend returns: 200 (read / update / login), 201 (create / register), 204 (delete / logout)
- Token saved in `localStorage` and set with `api.defaults.headers.common["Authorization"] = \`Token ${token}\``.
- `router.jsx` with `createBrowserRouter`; loaders fetch data before a page renders (`loader: userConfirmation` on `/`, `loader: getWorkouts` on the workouts page); pages start state with `useState(useLoaderData())`.
- `user` state lives in `App.jsx` and is shared with `<Outlet context={{ user, setUser }} />` and `useOutletContext()`.
- Redirect guard in `App.jsx`: `useEffect` with `useNavigate` + `useLocation`.
- After a successful API call, update state directly (add / replace / remove the item) instead of refetching.

## Design
- The frontend follows `DESIGN.md` (colors, fonts, components, Tailwind classes) and the mockup images in `design/` (one per screen).
- Inputs use at least 16px text (`text-base` or larger) so phones don't zoom in on focus.

## Not used in this project
ViewSets, routers, generic views, mixins, JWT / SimpleJWT, Celery, signals, GraphQL, Redux, Zustand, React Query, TypeScript, Context API, class components, `fetch`, axios interceptors, styled-components, React Bootstrap / Bootstrap.

## Redis, Nginx HTTPS, Certbot
Use the simplest documented setup, in as few lines as possible, and explain what it does when you add it.

## Working rules
- Work on one step of `PLAN.md` at a time. Show the plan for the step before writing code.
- Keep functions and files short; follow the naming above.
- No comment on every line; comments only where the code isn't obvious.
- Never put secrets in code. `.env` is in `.gitignore`; `.env.example` lists every variable with no values.
- After each step: list the files changed and explain each block (what it does, which request triggers it, what status codes it returns).
- Run `docker compose exec backend python manage.py test` before saying a step is done (from Step 3 on).
