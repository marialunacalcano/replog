from rest_framework import serializers


class ExerciseSearchSerializer(serializers.Serializer):
    """Checks the query parameters of GET /api/v1/exercises/ (400 if a filter is not a whole number)."""

    search = serializers.CharField(required=False, allow_blank=True, max_length=100)
    category = serializers.IntegerField(required=False, min_value=1)
    muscle = serializers.IntegerField(required=False, min_value=1)
    equipment = serializers.IntegerField(required=False, min_value=1)
