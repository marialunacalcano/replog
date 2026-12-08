from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from user_app.models import User

from .models import Workout, WorkoutSet

PASSWORD = "Squat-Rack-2026"


class WorkoutTestCase(APITestCase):
    """Shared setUp: a logged-in user with one workout, and another user with one workout."""

    def setUp(self):
        self.user = User.objects.create_user(email="maria@replog.com", password=PASSWORD)
        token = Token.objects.get(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        self.workout = Workout.objects.create(user=self.user, name="Push", date="2026-01-05")

        self.other_user = User.objects.create_user(email="other@replog.com", password=PASSWORD)
        self.other_workout = Workout.objects.create(user=self.other_user, name="Legs", date="2026-01-05")

    def add_set(self, workout, order=1, **fields):
        values = {"exercise_name": "Bench press", "reps": 10, "weight": "50.00", "order": order}
        values.update(fields)
        return WorkoutSet.objects.create(workout=workout, **values)


class WorkoutTests(WorkoutTestCase):
    # GET /api/v1/workouts/
    def test_list_workouts_newest_first(self):
        Workout.objects.create(user=self.user, name="Pull", date="2026-01-07")
        response = self.client.get(reverse("all_workouts"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([w["name"] for w in response.data], ["Pull", "Push"])

    def test_list_workouts_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("all_workouts"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_list_workouts_filter_by_date(self):
        Workout.objects.create(user=self.user, name="Pull", date="2026-01-07")
        response = self.client.get(reverse("all_workouts"), {"date": "2026-01-07"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([w["name"] for w in response.data], ["Pull"])

    def test_list_workouts_bad_date(self):
        response = self.client.get(reverse("all_workouts"), {"date": "yesterday"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # POST /api/v1/workouts/
    def test_create_workout(self):
        data = {"name": "Pull", "date": "2026-01-06", "notes": "Felt strong"}
        response = self.client.post(reverse("all_workouts"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Workout.objects.get(id=response.data["id"]).user, self.user)

    def test_create_workout_date_defaults_to_today(self):
        response = self.client.post(reverse("all_workouts"), {"name": "Pull"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["date"], timezone.localdate().isoformat())

    def test_create_workout_missing_name(self):
        response = self.client.post(reverse("all_workouts"), {"date": "2026-01-06"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("name", response.data)

    # GET /api/v1/workouts/<id>/
    def test_get_workout(self):
        response = self.client.get(reverse("a_workout", args=[self.workout.id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "Push")

    def test_get_other_users_workout(self):
        response = self.client.get(reverse("a_workout", args=[self.other_workout.id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # PUT /api/v1/workouts/<id>/
    def test_put_workout(self):
        data = {"name": "Push A", "date": "2026-01-08", "notes": ""}
        response = self.client.put(reverse("a_workout", args=[self.workout.id]), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "Push A")

    def test_put_other_users_workout(self):
        data = {"name": "Hacked", "date": "2026-01-08"}
        response = self.client.put(reverse("a_workout", args=[self.other_workout.id]), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.other_workout.refresh_from_db()
        self.assertEqual(self.other_workout.name, "Legs")

    # PATCH /api/v1/workouts/<id>/
    def test_patch_workout(self):
        response = self.client.patch(reverse("a_workout", args=[self.workout.id]), {"notes": "Deload"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["notes"], "Deload")
        self.assertEqual(response.data["name"], "Push")

    def test_patch_other_users_workout(self):
        response = self.client.patch(reverse("a_workout", args=[self.other_workout.id]), {"name": "Hacked"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.other_workout.refresh_from_db()
        self.assertEqual(self.other_workout.name, "Legs")

    def test_patch_workout_blank_name(self):
        response = self.client.patch(reverse("a_workout", args=[self.workout.id]), {"name": ""}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # DELETE /api/v1/workouts/<id>/
    def test_delete_workout_also_deletes_sets(self):
        workout_set = self.add_set(self.workout)
        response = self.client.delete(reverse("a_workout", args=[self.workout.id]))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Workout.objects.filter(id=self.workout.id).exists())
        self.assertFalse(WorkoutSet.objects.filter(id=workout_set.id).exists())

    def test_delete_other_users_workout(self):
        response = self.client.delete(reverse("a_workout", args=[self.other_workout.id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Workout.objects.filter(id=self.other_workout.id).exists())


class TotalWeightTests(WorkoutTestCase):
    def get_total(self):
        response = self.client.get(reverse("a_workout", args=[self.workout.id]))
        return response.data["total_weight"]

    def test_total_weight_counts_only_completed_sets(self):
        self.add_set(self.workout, order=1, reps=10, weight="50.00", completed=True)
        self.add_set(self.workout, order=2, reps=8, weight="60.00", completed=False)
        self.assertEqual(self.get_total(), 500.0)

    def test_total_weight_converts_kg_to_lb(self):
        self.user.preferred_unit = "lb"
        self.user.save()
        self.add_set(self.workout, reps=10, weight="50.00", unit="kg", completed=True)
        # 500 kg x 2.20462 = 1102.31 lb
        self.assertEqual(self.get_total(), 1102.3)

    def test_total_weight_mixes_units(self):
        self.add_set(self.workout, order=1, reps=10, weight="50.00", unit="kg", completed=True)
        self.add_set(self.workout, order=2, reps=2, weight="110.23", unit="lb", completed=True)
        # 500 kg + 220.46 lb (about 100 kg) = 600 kg
        self.assertEqual(self.get_total(), 600.0)

    def test_total_weight_no_sets(self):
        self.assertEqual(self.get_total(), 0.0)


class WorkoutSetTests(WorkoutTestCase):
    def setUp(self):
        super().setUp()
        self.workout_set = self.add_set(self.workout)
        self.other_set = self.add_set(self.other_workout)

    def set_url(self, workout, workout_set):
        return reverse("a_workout_set", args=[workout.id, workout_set.id])

    # GET /api/v1/workouts/<id>/sets/
    def test_list_sets(self):
        self.add_set(self.workout, order=2, exercise_name="Dips")
        response = self.client.get(reverse("workout_sets", args=[self.workout.id]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([s["exercise_name"] for s in response.data], ["Bench press", "Dips"])

    def test_list_sets_other_users_workout(self):
        response = self.client.get(reverse("workout_sets", args=[self.other_workout.id]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # POST /api/v1/workouts/<id>/sets/
    def test_create_set(self):
        data = {"exercise_name": "Dips", "reps": 12, "weight": "0", "exercise_id": 82}
        response = self.client.post(reverse("workout_sets", args=[self.workout.id]), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["workout"], self.workout.id)
        self.assertEqual(response.data["unit"], "kg")
        self.assertFalse(response.data["completed"])

    def test_create_set_order_is_next_number(self):
        url = reverse("workout_sets", args=[self.workout.id])
        data = {"exercise_name": "Dips", "reps": 12, "weight": "0"}
        second = self.client.post(url, data, format="json")
        third = self.client.post(url, data, format="json")
        self.assertEqual(second.data["order"], 2)
        self.assertEqual(third.data["order"], 3)

    def test_create_set_ignores_workout_in_body(self):
        data = {"exercise_name": "Dips", "reps": 12, "weight": "0", "workout": self.other_workout.id}
        response = self.client.post(reverse("workout_sets", args=[self.workout.id]), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["workout"], self.workout.id)
        self.assertEqual(self.other_workout.sets.count(), 1)

    def test_create_set_zero_reps(self):
        data = {"exercise_name": "Dips", "reps": 0, "weight": "0"}
        response = self.client.post(reverse("workout_sets", args=[self.workout.id]), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("reps", response.data)

    def test_create_set_other_users_workout(self):
        data = {"exercise_name": "Dips", "reps": 12, "weight": "0"}
        response = self.client.post(reverse("workout_sets", args=[self.other_workout.id]), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.other_workout.sets.count(), 1)

    # GET /api/v1/workouts/<id>/sets/<set_id>/
    def test_get_set(self):
        response = self.client.get(self.set_url(self.workout, self.workout_set))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["exercise_name"], "Bench press")

    def test_get_set_from_other_users_workout(self):
        # Own workout id in the URL, but a set that belongs to someone else
        response = self.client.get(self.set_url(self.workout, self.other_set))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # PUT /api/v1/workouts/<id>/sets/<set_id>/
    def test_put_set(self):
        data = {"exercise_name": "Incline press", "reps": 8, "weight": "40.00", "unit": "kg", "completed": True}
        response = self.client.put(self.set_url(self.workout, self.workout_set), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["exercise_name"], "Incline press")
        self.assertEqual(response.data["order"], 1)

    def test_put_set_negative_weight(self):
        data = {"exercise_name": "Bench press", "reps": 8, "weight": "-5"}
        response = self.client.put(self.set_url(self.workout, self.workout_set), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("weight", response.data)

    def test_put_set_in_other_users_workout(self):
        data = {"exercise_name": "Hacked", "reps": 1, "weight": "0"}
        response = self.client.put(self.set_url(self.other_workout, self.other_set), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.other_set.refresh_from_db()
        self.assertEqual(self.other_set.exercise_name, "Bench press")

    # PATCH /api/v1/workouts/<id>/sets/<set_id>/
    def test_patch_set_completed(self):
        response = self.client.patch(self.set_url(self.workout, self.workout_set), {"completed": True}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["completed"])

    def test_patch_set_cannot_move_to_other_workout(self):
        url = self.set_url(self.workout, self.workout_set)
        response = self.client.patch(url, {"workout": self.other_workout.id}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.workout_set.refresh_from_db()
        self.assertEqual(self.workout_set.workout, self.workout)

    def test_patch_set_in_other_users_workout(self):
        response = self.client.patch(self.set_url(self.other_workout, self.other_set), {"reps": 99}, format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.other_set.refresh_from_db()
        self.assertEqual(self.other_set.reps, 10)

    def test_patch_set_bad_unit(self):
        response = self.client.patch(self.set_url(self.workout, self.workout_set), {"unit": "stone"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # DELETE /api/v1/workouts/<id>/sets/<set_id>/
    def test_delete_set(self):
        response = self.client.delete(self.set_url(self.workout, self.workout_set))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(WorkoutSet.objects.filter(id=self.workout_set.id).exists())

    def test_delete_set_in_other_users_workout(self):
        response = self.client.delete(self.set_url(self.other_workout, self.other_set))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(WorkoutSet.objects.filter(id=self.other_set.id).exists())
