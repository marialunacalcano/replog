from decimal import Decimal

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

    class Meta:
        model = Workout
        fields = ["id", "name", "date", "notes", "sets", "total_weight"]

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
        return float(round(total, 1))
