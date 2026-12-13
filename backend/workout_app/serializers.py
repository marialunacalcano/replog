from decimal import ROUND_HALF_UP, Decimal

from rest_framework import serializers

from .models import Workout, WorkoutSet

LB_PER_KG = Decimal("2.20462")


def convert_weight(weight, from_unit, to_unit):
    """Convert a Decimal weight between kg and lb."""
    if from_unit == "kg" and to_unit == "lb":
        return weight * LB_PER_KG
    if from_unit == "lb" and to_unit == "kg":
        return weight / LB_PER_KG
    return weight


def round_weight(value):
    """Round half up to 1 decimal (12.25 -> 12.3) and return a float for JSON."""
    return float(value.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def workout_total_weight(workout, unit):
    """Sum reps x weight of a workout's completed sets, in the given unit."""
    total = Decimal("0")
    for workout_set in workout.sets.all():
        if workout_set.completed:
            total += convert_weight(workout_set.reps * workout_set.weight, workout_set.unit, unit)
    return round_weight(total)


class WorkoutSetSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkoutSet
        fields = [
            "id", "workout", "exercise_id", "exercise_name",
            "reps", "weight", "unit", "completed", "order",
        ]
        read_only_fields = ["order"]


class WorkoutSerializer(serializers.ModelSerializer):
    sets = WorkoutSetSerializer(many=True, read_only=True)
    total_weight = serializers.SerializerMethodField()
    total_weight_unit = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = ["id", "name", "date", "notes", "sets", "total_weight", "total_weight_unit"]

    def get_total_weight(self, obj):
        return workout_total_weight(obj, obj.user.preferred_unit)

    def get_total_weight_unit(self, obj):
        return obj.user.preferred_unit


class MyWorkoutSerializer(serializers.ModelSerializer):
    last_date = serializers.DateField(source="date")

    class Meta:
        model = Workout
        fields = ["id", "name", "last_date"]


class WorkoutSummarySerializer(serializers.ModelSerializer):
    total_weight = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = ["id", "name", "date", "total_weight"]

    def get_total_weight(self, obj):
        return workout_total_weight(obj, obj.user.preferred_unit)
