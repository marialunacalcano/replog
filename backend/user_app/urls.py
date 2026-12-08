from django.urls import path

from .views import LogIn, LogOut, SignUp, UserInfo

urlpatterns = [
    path("", UserInfo.as_view(), name="user_info"),
    path("create/", SignUp.as_view(), name="signup"),
    path("login/", LogIn.as_view(), name="login"),
    path("logout/", LogOut.as_view(), name="logout"),
]
