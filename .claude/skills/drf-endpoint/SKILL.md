---
name: drf-endpoint
description: How to add a new REST API endpoint to RepLog (Django + DRF) — model, serializer, AllX / AX APIViews scoped to request.user, /api/v1/ URLs, status codes, and APITestCase tests. Use whenever adding or changing an endpoint in user_app, workout_app, or api_app.
---

# Adding an API endpoint to RepLog

Follow CLAUDE.md exactly. Show the plan for the endpoint before writing code. The examples use `Workout` and `Set` from `workout_app`; swap in the real resource name.

## 1. Model (`<app>/models.py`)

- Validators on numbers (`MinValueValidator`), `choices` for fixed values.
- The owner is `settings.AUTH_USER_MODEL`; children point at their parent with `ForeignKey(..., on_delete=models.CASCADE, related_name=...)`.

```python
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class Workout(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workouts")
    name = models.CharField(max_length=100)
    date = models.DateField()


class Set(models.Model):
    UNIT_CHOICES = [("kg", "kg"), ("lb", "lb")]

    workout = models.ForeignKey(Workout, on_delete=models.CASCADE, related_name="sets")
    exercise = models.CharField(max_length=100)
    reps = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    weight = models.DecimalField(max_digits=6, decimal_places=2, validators=[MinValueValidator(0)])
    unit = models.CharField(max_length=2, choices=UNIT_CHOICES, default="kg")
```

Then run `docker compose exec backend python manage.py makemigrations <app>` and `migrate`.

## 2. Serializer (`<app>/serializers.py`)

- `ModelSerializer`. The owner (`user`) is `read_only`: it comes from `request.user`, never from the request body.
- Calculated values use `SerializerMethodField` (`total_weight`, `token`).

```python
from rest_framework import serializers
from .models import Workout, Set


class WorkoutSerializer(serializers.ModelSerializer):
    total_weight = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = ["id", "name", "date", "total_weight"]

    def get_total_weight(self, obj):
        return sum(s.reps * s.weight for s in obj.sets.all())
```

## 3. Views (`<app>/views.py`)

- `APIView` only. One class for the collection (`AllWorkouts`, `WorkoutSets`) and one for a single record (`AWorkout`, `AWorkoutSet`).
- **Every** lookup is scoped to `request.user`. Another user's record returns 404, not 403.
- `TokenAuthentication` + `IsAuthenticated` come from the `REST_FRAMEWORK` defaults, so a missing token returns 401 automatically.
- `is_valid(raise_exception=True)` turns invalid data into a 400 with the field errors.

```python
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Workout
from .serializers import WorkoutSerializer


class AllWorkouts(APIView):
    def get(self, request):
        workouts = Workout.objects.filter(user=request.user)
        date = request.query_params.get("date")
        if date:
            workouts = workouts.filter(date=date)
        return Response(WorkoutSerializer(workouts, many=True).data)  # 200

    def post(self, request):
        serializer = WorkoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)  # 400
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AWorkout(APIView):
    def get(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)  # 404
        return Response(WorkoutSerializer(workout).data)

    def put(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        serializer = WorkoutSerializer(workout, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)  # 200

    def patch(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        serializer = WorkoutSerializer(workout, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        workout.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
```

**Nested resources (sets):** the URL decides the parent. First look up the parent scoped to the user, then the child scoped to that parent:

```python
class WorkoutSets(APIView):
    def post(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        data = {**request.data, "workout": workout.id}
        serializer = SetSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AWorkoutSet(APIView):
    def get_set(self, request, id, set_id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        return get_object_or_404(Set, id=set_id, workout=workout)
```

## 4. URLs

- Plural nouns, under `/api/v1/`, with a trailing slash and a `name` for `reverse()`.
- The app gets its own `urls.py`, included from `replog_proj/urls.py`:

```python
# replog_proj/urls.py
path("api/v1/workouts/", include("workout_app.urls")),

# workout_app/urls.py
urlpatterns = [
    path("", AllWorkouts.as_view(), name="all_workouts"),
    path("<int:id>/", AWorkout.as_view(), name="a_workout"),
    path("<int:id>/sets/", WorkoutSets.as_view(), name="workout_sets"),
    path("<int:id>/sets/<int:set_id>/", AWorkoutSet.as_view(), name="a_workout_set"),
]
```

No verbs in URLs (`/workouts/<id>/delete/` is wrong; use `DELETE /workouts/<id>/`). The one action exception is `POST /api/v1/workouts/<id>/repeat/` from PLAN.md.

## 5. Status codes

| Situation | Code |
|---|---|
| GET list / GET one / PUT / PATCH succeeds | 200 |
| POST creates a record | 201 |
| DELETE succeeds | 204 (no body) |
| Invalid or missing fields | 400 |
| No token or bad token | 401 |
| Record doesn't exist **or belongs to another user** | 404 |

## 6. Tests (`<app>/tests.py`)

- `APITestCase`. `setUp` creates the user with `create_user` and sets the token header.
- `reverse(...)` for URLs, `format="json"` for bodies.
- **One passing and one failing test per method.** Typical failing tests are: bad data → 400, no token → 401, another user's record → 404.

```python
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase
from .models import Workout

User = get_user_model()


class WorkoutTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="a@test.com", password="pass1234")
        token = Token.objects.get(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.workout = Workout.objects.create(user=self.user, name="Push", date="2026-01-05")

    def test_create_workout(self):
        response = self.client.post(reverse("all_workouts"), {"name": "Pull", "date": "2026-01-06"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_create_workout_missing_name(self):
        response = self.client.post(reverse("all_workouts"), {"date": "2026-01-06"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_list_workouts_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("all_workouts"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_get_other_users_workout(self):
        other = User.objects.create_user(email="b@test.com", password="pass1234")
        theirs = Workout.objects.create(user=other, name="Legs", date="2026-01-05")
        response = self.client.get(reverse("a_workout", args=[theirs.id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
```

## 7. Finish

1. Run `docker compose exec backend python manage.py test`. All tests must pass.
2. Optionally ask the `api-reviewer` agent to check the new endpoint.
3. List the changed files and explain each block: what it does, which request triggers it, and which status codes it returns.

## Not allowed

ViewSets, routers, generic views, mixins, JWT, signals. Never use a lookup without `user=request.user` (directly or through the parent workout).
