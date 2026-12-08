from datetime import date

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Workout, WorkoutSet
from .serializers import WorkoutSerializer, WorkoutSetSerializer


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
            try:
                workouts = workouts.filter(date=date.fromisoformat(date_param))
            except ValueError:
                return Response({"date": "Use YYYY-MM-DD."}, status=status.HTTP_400_BAD_REQUEST)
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
