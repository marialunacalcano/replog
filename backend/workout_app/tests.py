from django.db import connection
from django.test.utils import CaptureQueriesContext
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

    def test_list_workouts_impossible_date(self):
        response = self.client.get(reverse("all_workouts"), {"date": "2026-02-30"})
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

    def test_total_weight_converts_lb_to_kg(self):
        self.add_set(self.workout, reps=10, weight="100.00", unit="lb", completed=True)
        # 1000 lb / 2.20462 = 453.59 kg
        self.assertEqual(self.get_total(), 453.6)

    def test_total_weight_rounds_half_up(self):
        self.add_set(self.workout, reps=1, weight="10.25", completed=True)
        self.assertEqual(self.get_total(), 10.3)

    def test_total_weight_unit_is_preferred_unit(self):
        url = reverse("a_workout", args=[self.workout.id])
        self.assertEqual(self.client.get(url).data["total_weight_unit"], "kg")
        self.user.preferred_unit = "lb"
        self.user.save()
        self.assertEqual(self.client.get(url).data["total_weight_unit"], "lb")


class RepeatWorkoutTests(WorkoutTestCase):
    def setUp(self):
        super().setUp()
        self.workout.notes = "Felt strong"
        self.workout.save()
        self.add_set(self.workout, order=1, exercise_id=192, reps=10, weight="50.00", completed=True)
        self.add_set(self.workout, order=2, exercise_name="Dips", reps=12, weight="20.00", unit="lb", completed=True)
        self.url = reverse("repeat_workout", args=[self.workout.id])

    def test_repeat_workout(self):
        response = self.client.post(self.url, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertNotEqual(response.data["id"], self.workout.id)
        self.assertEqual(response.data["name"], "Push")
        self.assertEqual(response.data["notes"], "Felt strong")
        self.assertEqual(response.data["date"], timezone.localdate().isoformat())
        sets = [
            (s["exercise_id"], s["exercise_name"], s["reps"], s["weight"], s["unit"], s["order"], s["completed"])
            for s in response.data["sets"]
        ]
        self.assertEqual(sets, [
            (192, "Bench press", 10, "50.00", "kg", 1, False),
            (None, "Dips", 12, "20.00", "lb", 2, False),
        ])
        self.assertEqual(response.data["total_weight"], 0.0)

    def test_repeat_workout_with_date(self):
        response = self.client.post(self.url, {"date": "2026-03-01"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["date"], "2026-03-01")

    def test_repeat_workout_bad_date(self):
        response = self.client.post(self.url, {"date": "2026-02-30"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("date", response.data)
        self.assertEqual(Workout.objects.filter(user=self.user).count(), 1)

    def test_repeat_workout_non_iso_date(self):
        response = self.client.post(self.url, {"date": "20260301"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_repeat_workout_body_not_an_object(self):
        response = self.client.post(self.url, [], format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Workout.objects.filter(user=self.user).count(), 1)

    def test_repeat_workout_does_not_change_original(self):
        self.client.post(self.url, format="json")
        self.workout.refresh_from_db()
        self.assertEqual(str(self.workout.date), "2026-01-05")
        self.assertEqual(self.workout.sets.count(), 2)
        self.assertTrue(all(s.completed for s in self.workout.sets.all()))

    def test_repeat_other_users_workout(self):
        response = self.client.post(reverse("repeat_workout", args=[self.other_workout.id]), format="json")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(Workout.objects.filter(user=self.user).count(), 1)
        self.assertEqual(Workout.objects.filter(user=self.other_user).count(), 1)

    def test_repeat_workout_without_token(self):
        self.client.credentials()
        response = self.client.post(self.url, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class MyWorkoutsTests(WorkoutTestCase):
    def test_my_workouts_latest_per_name_newest_first(self):
        legs = Workout.objects.create(user=self.user, name="Legs", date="2026-01-06")
        latest_push = Workout.objects.create(user=self.user, name=" push  day ", date="2026-01-08")
        Workout.objects.create(user=self.user, name="Push Day", date="2026-01-07")
        response = self.client.get(reverse("my_workouts"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [
            {"id": latest_push.id, "name": " push  day ", "last_date": "2026-01-08"},
            {"id": legs.id, "name": "Legs", "last_date": "2026-01-06"},
            {"id": self.workout.id, "name": "Push", "last_date": "2026-01-05"},
        ])

    def test_my_workouts_same_date_uses_newest_id(self):
        newer = Workout.objects.create(user=self.user, name="push", date="2026-01-05")
        response = self.client.get(reverse("my_workouts"))
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], newer.id)

    def test_my_workouts_only_own(self):
        response = self.client.get(reverse("my_workouts"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([w["name"] for w in response.data], ["Push"])

    def test_my_workouts_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("my_workouts"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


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


class DashboardTests(APITestCase):
    """GET /api/v1/dashboard/ — the user starts with no workouts."""

    def setUp(self):
        self.user = User.objects.create_user(email="maria@replog.com", password=PASSWORD)
        token = Token.objects.get(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")
        self.other_user = User.objects.create_user(email="other@replog.com", password=PASSWORD)

    def add_workout(self, date, name="Push", user=None):
        return Workout.objects.create(user=user or self.user, name=name, date=date)

    def add_set(self, workout, reps=10, weight="50.00", unit="kg", completed=True, name="Bench press"):
        order = workout.sets.count() + 1
        return WorkoutSet.objects.create(
            workout=workout, exercise_name=name, reps=reps, weight=weight,
            unit=unit, completed=completed, order=order,
        )

    def get_dashboard(self, today="2026-12-13"):
        return self.client.get(reverse("dashboard"), {"today": today})

    def test_dashboard_new_user(self):
        response = self.get_dashboard()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {
            "unit": "kg",
            "workouts_this_week": 0,
            "workouts_this_month": 0,
            "weight_this_week": 0.0,
            "last_workout": None,
            "recent_workouts": [],
            "personal_records": [],
        })

    def test_dashboard_week_is_monday_to_sunday(self):
        self.add_workout("2026-12-06")  # Sunday of the week before
        self.add_workout("2026-12-07")  # Monday
        self.add_workout("2026-12-13")  # Sunday
        self.add_workout("2026-12-14")  # Monday of the week after
        self.assertEqual(self.get_dashboard("2026-12-07").data["workouts_this_week"], 2)
        self.assertEqual(self.get_dashboard("2026-12-13").data["workouts_this_week"], 2)
        self.assertEqual(self.get_dashboard("2026-12-14").data["workouts_this_week"], 1)

    def test_dashboard_month_is_calendar_month(self):
        self.add_workout("2026-11-30")
        self.add_workout("2026-12-01")
        self.add_workout("2026-12-31")
        self.add_workout("2027-01-01")
        self.assertEqual(self.get_dashboard("2026-12-01").data["workouts_this_month"], 2)
        self.assertEqual(self.get_dashboard("2026-12-31").data["workouts_this_month"], 2)

    def test_dashboard_month_february(self):
        self.add_workout("2027-02-28")
        self.add_workout("2027-03-01")
        self.assertEqual(self.get_dashboard("2027-02-10").data["workouts_this_month"], 1)

    def test_dashboard_weight_this_week_only_completed_sets(self):
        workout = self.add_workout("2026-12-10")
        self.add_set(workout, reps=10, weight="50.00")
        self.add_set(workout, reps=10, weight="100.00", completed=False)
        last_week = self.add_workout("2026-12-06")
        self.add_set(last_week, reps=10, weight="80.00")
        self.assertEqual(self.get_dashboard().data["weight_this_week"], 500.0)

    def test_dashboard_converts_kg_to_lb(self):
        self.user.preferred_unit = "lb"
        self.user.save()
        workout = self.add_workout("2026-12-10")
        self.add_set(workout, reps=1, weight="100.00", unit="kg")
        self.add_set(workout, reps=1, weight="10.00", unit="lb")
        data = self.get_dashboard().data
        self.assertEqual(data["unit"], "lb")
        self.assertEqual(data["weight_this_week"], 230.5)  # 220.462 + 10
        self.assertEqual(data["last_workout"]["total_weight"], 230.5)
        self.assertEqual(data["personal_records"][0]["weight"], 220.5)

    def test_dashboard_converts_lb_to_kg(self):
        workout = self.add_workout("2026-12-10")
        self.add_set(workout, reps=1, weight="225.00", unit="lb")
        data = self.get_dashboard().data
        self.assertEqual(data["weight_this_week"], 102.1)  # 225 / 2.20462 = 102.06
        self.assertEqual(data["personal_records"][0]["weight"], 102.1)

    def test_dashboard_personal_records(self):
        first = self.add_workout("2026-11-01")
        self.add_set(first, reps=5, weight="100.00", unit="kg")
        self.add_set(first, reps=8, weight="60.00", name="Squat")
        second = self.add_workout("2026-12-01")
        self.add_set(second, reps=3, weight="225.00", unit="lb", name="bench  Press")  # 102 kg: heavier
        self.add_set(second, reps=10, weight="60.00", name="Squat")  # same weight, more reps
        self.add_set(second, reps=1, weight="200.00", name="Squat", completed=False)
        response = self.get_dashboard()
        self.assertEqual(response.data["personal_records"], [
            {"exercise_name": "bench Press", "weight": 102.1, "reps": 3, "date": "2026-12-01"},
            {"exercise_name": "Squat", "weight": 60.0, "reps": 10, "date": "2026-12-01"},
        ])

    def test_dashboard_personal_record_tie_keeps_earliest_date(self):
        first = self.add_workout("2026-11-01")
        self.add_set(first, reps=5, weight="100.00")
        second = self.add_workout("2026-12-01")
        self.add_set(second, reps=5, weight="100.00")
        record = self.get_dashboard().data["personal_records"][0]
        self.assertEqual(record["date"], "2026-11-01")

    def test_dashboard_recent_limited_to_five_newest_first(self):
        for day in range(1, 8):
            self.add_workout(f"2026-12-0{day}", name=f"Day {day}")
        data = self.get_dashboard().data
        self.assertEqual([w["name"] for w in data["recent_workouts"]], ["Day 7", "Day 6", "Day 5", "Day 4", "Day 3"])
        self.assertEqual(data["last_workout"], data["recent_workouts"][0])
        self.assertEqual(set(data["last_workout"]), {"id", "name", "date", "total_weight"})

    def test_dashboard_ignores_other_users_data(self):
        mine = self.add_workout("2026-12-10")
        self.add_set(mine, reps=10, weight="50.00")
        other = self.add_workout("2026-12-10", name="Legs", user=self.other_user)
        self.add_set(other, reps=10, weight="200.00")
        data = self.get_dashboard().data
        self.assertEqual(data["workouts_this_week"], 1)
        self.assertEqual(data["workouts_this_month"], 1)
        self.assertEqual(data["weight_this_week"], 500.0)
        self.assertEqual([w["id"] for w in data["recent_workouts"]], [mine.id])
        self.assertEqual(data["personal_records"][0]["weight"], 50.0)

    def test_dashboard_query_count_does_not_grow(self):
        self.add_set(self.add_workout("2026-12-10"))
        with CaptureQueriesContext(connection) as one_workout:
            self.get_dashboard()
        for day in range(1, 10):
            self.add_set(self.add_workout(f"2026-12-0{day}"))
        with CaptureQueriesContext(connection) as ten_workouts:
            self.get_dashboard()
        self.assertEqual(len(one_workout), len(ten_workouts))

    def test_dashboard_today_defaults_to_server_date(self):
        self.add_workout(timezone.localdate())
        response = self.client.get(reverse("dashboard"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["workouts_this_week"], 1)

    def test_dashboard_bad_today(self):
        response = self.get_dashboard("yesterday")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_dashboard_impossible_today(self):
        response = self.get_dashboard("2026-02-30")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_dashboard_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("dashboard"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
