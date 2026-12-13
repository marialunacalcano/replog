from decimal import ROUND_HALF_UP, Decimal

from rest_framework import serializers

from .models import Workout, WorkoutSet

LB_PER_KG = Decimal("2.20462")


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
        # Sum reps x weight of completed sets, each converted to the owner's preferred unit
        preferred_unit = obj.user.preferred_unit
        total = Decimal("0")
        for workout_set in obj.sets.all():
            if not workout_set.completed:
                continue
            weight = workout_set.reps * workout_set.weight
            if workout_set.unit == "kg" and preferred_unit == "lb":
                weight = weight * LB_PER_KG
            elif workout_set.unit == "lb" and preferred_unit == "kg":
                weight = weight / LB_PER_KG
            total += weight
        return float(total.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))

    def get_total_weight_unit(self, obj):
        return obj.user.preferred_unit


class MyWorkoutSerializer(serializers.ModelSerializer):
    last_date = serializers.DateField(source="date")

    class Meta:
        model = Workout
        fields = ["id", "name", "last_date"]
