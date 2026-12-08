from django.urls import path

from .views import AllWorkouts, AWorkout, AWorkoutSet, WorkoutSets

urlpatterns = [
    path("", AllWorkouts.as_view(), name="all_workouts"),
    path("<int:id>/", AWorkout.as_view(), name="a_workout"),
    path("<int:id>/sets/", WorkoutSets.as_view(), name="workout_sets"),
    path("<int:id>/sets/<int:set_id>/", AWorkoutSet.as_view(), name="a_workout_set"),
]
