from django.urls import path

from .views import AExercise, AllExercises, ExerciseFilters, ExerciseVideo

urlpatterns = [
    path("", AllExercises.as_view(), name="all_exercises"),
    path("filters/", ExerciseFilters.as_view(), name="exercise_filters"),
    path("<int:wger_id>/", AExercise.as_view(), name="an_exercise"),
    path("<int:wger_id>/video/", ExerciseVideo.as_view(), name="exercise_video"),
]
