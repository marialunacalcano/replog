import calendar
from datetime import datetime, timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Workout, WorkoutSet
from .serializers import (
    MyWorkoutSerializer,
    WorkoutSerializer,
    WorkoutSetSerializer,
    WorkoutSummarySerializer,
    convert_weight,
    round_weight,
)

DATE_ERROR = {"date": "Use YYYY-MM-DD."}


def parse_date(value):
    """Return a date for 'YYYY-MM-DD' text, or None if the value is anything else."""
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return None


def normalize_name(name):
    """'Bench  Press ' and 'bench press' are the same name."""
    return " ".join(name.split()).lower()


class AllWorkouts(APIView):
    def get(self, request):
        workouts = (
            Workout.objects.filter(user=request.user)
            .select_related("user")
            .prefetch_related("sets")
            .order_by("-date", "-id")
        )
        date_param = request.query_params.get("date")
        if date_param:
            workout_date = parse_date(date_param)
            if workout_date is None:
                return Response(DATE_ERROR, status=status.HTTP_400_BAD_REQUEST)
            workouts = workouts.filter(date=workout_date)
        serializer = WorkoutSerializer(workouts, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = WorkoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AWorkout(APIView):
    def get(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        return Response(WorkoutSerializer(workout).data)

    def put(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        serializer = WorkoutSerializer(workout, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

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


class RepeatWorkout(APIView):
    def post(self, request, id):
        original = get_object_or_404(Workout, id=id, user=request.user)
        # A JSON body like [] or "text" has no keys to read
        if not isinstance(request.data, dict):
            return Response({"detail": "Send a JSON object."}, status=status.HTTP_400_BAD_REQUEST)
        # The server runs in UTC, so the frontend sends the user's local date
        date_param = request.data.get("date")
        if date_param:
            new_date = parse_date(date_param)
            if new_date is None:
                return Response(DATE_ERROR, status=status.HTTP_400_BAD_REQUEST)
        else:
            new_date = timezone.localdate()

        with transaction.atomic():
            new_workout = Workout.objects.create(
                user=request.user, name=original.name, notes=original.notes, date=new_date
            )
            WorkoutSet.objects.bulk_create([
                WorkoutSet(
                    workout=new_workout,
                    exercise_id=workout_set.exercise_id,
                    exercise_name=workout_set.exercise_name,
                    reps=workout_set.reps,
                    weight=workout_set.weight,
                    unit=workout_set.unit,
                    order=workout_set.order,
                    completed=False,
                )
                for workout_set in original.sets.all()
            ])
        return Response(WorkoutSerializer(new_workout).data, status=status.HTTP_201_CREATED)


class MyWorkouts(APIView):
    def get(self, request):
        workouts = Workout.objects.filter(user=request.user).only("id", "name", "date").order_by("-date", "-id")
        # Keep the newest workout for each name; "push", " Push " and "Push" are the same name
        latest = {}
        for workout in workouts:
            key = normalize_name(workout.name)
            if key not in latest:
                latest[key] = workout
        serializer = MyWorkoutSerializer(latest.values(), many=True)
        return Response(serializer.data)


class WorkoutSets(APIView):
    def get(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        serializer = WorkoutSetSerializer(workout.sets.all(), many=True)
        return Response(serializer.data)

    def post(self, request, id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        data = {**request.data, "workout": workout.id}
        serializer = WorkoutSetSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        # New set goes after the highest order in this workout (gaps after deletes are fine)
        last_set = workout.sets.order_by("-order").first()
        next_order = last_set.order + 1 if last_set else 1
        serializer.save(order=next_order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AWorkoutSet(APIView):
    def get_workout_and_set(self, request, id, set_id):
        workout = get_object_or_404(Workout, id=id, user=request.user)
        workout_set = get_object_or_404(WorkoutSet, id=set_id, workout=workout)
        return workout, workout_set

    def get(self, request, id, set_id):
        _, workout_set = self.get_workout_and_set(request, id, set_id)
        return Response(WorkoutSetSerializer(workout_set).data)

    def put(self, request, id, set_id):
        workout, workout_set = self.get_workout_and_set(request, id, set_id)
        data = {**request.data, "workout": workout.id}
        serializer = WorkoutSetSerializer(workout_set, data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def patch(self, request, id, set_id):
        workout, workout_set = self.get_workout_and_set(request, id, set_id)
        data = {**request.data, "workout": workout.id}
        serializer = WorkoutSetSerializer(workout_set, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, id, set_id):
        _, workout_set = self.get_workout_and_set(request, id, set_id)
        workout_set.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


def personal_records(user):
    """Heaviest completed set per exercise, in the user's preferred unit."""
    sets = WorkoutSet.objects.filter(workout__user=user, completed=True).values(
        "exercise_name", "reps", "weight", "unit", "workout__date"
    )
    best = {}
    for workout_set in sets:
        # Compare in kg; a tie goes to more reps, then to the earliest date
        rank = (
            convert_weight(workout_set["weight"], workout_set["unit"], "kg"),
            workout_set["reps"],
            -workout_set["workout__date"].toordinal(),
        )
        key = normalize_name(workout_set["exercise_name"])
        if key not in best or rank > best[key]["rank"]:
            best[key] = {"rank": rank, "set": workout_set}

    records = []
    for key in sorted(best):
        workout_set = best[key]["set"]
        records.append({
            "exercise_name": " ".join(workout_set["exercise_name"].split()),
            "weight": round_weight(convert_weight(workout_set["weight"], workout_set["unit"], user.preferred_unit)),
            "reps": workout_set["reps"],
            "date": workout_set["workout__date"].isoformat(),
        })
    return records


class Dashboard(APIView):
    def get(self, request):
        # The server runs in UTC, so the frontend sends the user's local date
        today_param = request.query_params.get("today")
        if today_param:
            today = parse_date(today_param)
            if today is None:
                return Response({"today": "Use YYYY-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)
        else:
            today = timezone.localdate()

        week_start = today - timedelta(days=today.weekday())  # Monday
        week_end = week_start + timedelta(days=6)  # Sunday
        month_start = today.replace(day=1)
        month_end = today.replace(day=calendar.monthrange(today.year, today.month)[1])
        unit = request.user.preferred_unit

        workouts = Workout.objects.filter(user=request.user)
        counts = workouts.aggregate(
            week=Count("id", filter=Q(date__range=(week_start, week_end))),
            month=Count("id", filter=Q(date__range=(month_start, month_end))),
        )

        week_sets = WorkoutSet.objects.filter(
            workout__user=request.user, workout__date__range=(week_start, week_end), completed=True
        ).values("reps", "weight", "unit")
        weight_this_week = Decimal("0")
        for workout_set in week_sets:
            weight_this_week += convert_weight(workout_set["reps"] * workout_set["weight"], workout_set["unit"], unit)

        recent = workouts.select_related("user").prefetch_related("sets").order_by("-date", "-id")[:5]
        recent_data = WorkoutSummarySerializer(recent, many=True).data

        return Response({
            "unit": unit,
            "workouts_this_week": counts["week"],
            "workouts_this_month": counts["month"],
            "weight_this_week": round_weight(weight_this_week),
            "last_workout": recent_data[0] if recent_data else None,
            "recent_workouts": recent_data,
            "personal_records": personal_records(request.user),
        })
