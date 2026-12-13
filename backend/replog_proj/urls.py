from django.contrib import admin
from django.urls import include, path

from workout_app.views import Dashboard

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/users/', include('user_app.urls')),
    path('api/v1/workouts/', include('workout_app.urls')),
    path('api/v1/exercises/', include('api_app.urls')),
    path('api/v1/dashboard/', Dashboard.as_view(), name='dashboard'),
]
