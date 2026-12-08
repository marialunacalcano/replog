from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class Workout(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="workouts")
    name = models.CharField(max_length=100)
    date = models.DateField(default=timezone.localdate)
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"{self.name} ({self.date})"


class WorkoutSet(models.Model):
    UNIT_CHOICES = [("kg", "kg"), ("lb", "lb")]

    workout = models.ForeignKey(Workout, on_delete=models.CASCADE, related_name="sets")
    exercise_id = models.PositiveIntegerField(null=True, blank=True)
    exercise_name = models.CharField(max_length=100)
    reps = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    weight = models.DecimalField(max_digits=6, decimal_places=2, validators=[MinValueValidator(0)])
    unit = models.CharField(max_length=2, choices=UNIT_CHOICES, default="kg")
    completed = models.BooleanField(default=False)
    order = models.PositiveIntegerField()

    class Meta:
        ordering = ["order"]

    def __str__(self):
        return f"{self.exercise_name}: {self.reps} x {self.weight} {self.unit}"
