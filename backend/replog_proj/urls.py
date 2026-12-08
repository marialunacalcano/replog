from django.contrib import admin
from django.urls import include, path

from .views import TestView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/test/', TestView.as_view(), name='test'),
    path('api/v1/users/', include('user_app.urls')),
    path('api/v1/workouts/', include('workout_app.urls')),
]
