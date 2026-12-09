from django.urls import reverse
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .models import User

PASSWORD = "Squat-Rack-2026"


class UserTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="maria@replog.com", password=PASSWORD)
        self.token = Token.objects.get(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

    # POST /api/v1/users/create/
    def test_signup(self):
        self.client.credentials()
        data = {"email": "new@replog.com", "password": PASSWORD}
        response = self.client.post(reverse("signup"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["preferred_unit"], "kg")
        self.assertIn("token", response.data)
        self.assertNotIn("password", response.data)

    def test_signup_email_taken(self):
        self.client.credentials()
        data = {"email": "maria@replog.com", "password": PASSWORD}
        response = self.client.post(reverse("signup"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_signup_email_taken_different_case(self):
        self.client.credentials()
        data = {"email": "Maria@replog.com", "password": PASSWORD}
        response = self.client.post(reverse("signup"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_signup_missing_password(self):
        self.client.credentials()
        response = self.client.post(reverse("signup"), {"email": "new@replog.com"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_signup_weak_password(self):
        self.client.credentials()
        data = {"email": "new@replog.com", "password": "12345678"}
        response = self.client.post(reverse("signup"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_signup_password_too_similar_to_email(self):
        self.client.credentials()
        data = {"email": "maria.luna@replog.com", "password": "maria-luna-replog"}
        response = self.client.post(reverse("signup"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)

    # POST /api/v1/users/login/
    def test_login(self):
        self.client.credentials()
        data = {"email": "Maria@replog.com", "password": PASSWORD}
        response = self.client.post(reverse("login"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "maria@replog.com")
        self.assertEqual(response.data["token"], self.token.key)
        self.assertEqual(response.data["id"], self.user.id)
        self.assertEqual(response.data["preferred_unit"], "kg")
        self.assertNotIn("password", response.data)

    def test_login_wrong_password(self):
        self.client.credentials()
        data = {"email": "maria@replog.com", "password": "wrong-password"}
        response = self.client.post(reverse("login"), data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data["detail"], "Invalid email or password")

    def test_login_missing_fields(self):
        self.client.credentials()
        response = self.client.post(reverse("login"), {"email": "maria@replog.com"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_email_not_text(self):
        self.client.credentials()
        response = self.client.post(reverse("login"), {"email": 123, "password": PASSWORD}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # POST /api/v1/users/logout/
    def test_logout(self):
        response = self.client.post(reverse("logout"))
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Token.objects.filter(user=self.user).exists())

    def test_logout_without_token(self):
        self.client.credentials()
        response = self.client.post(reverse("logout"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # GET /api/v1/users/
    def test_get_user(self):
        response = self.client.get(reverse("user_info"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "maria@replog.com")
        self.assertNotIn("password", response.data)

    def test_get_user_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("user_info"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # PATCH /api/v1/users/
    def test_update_preferred_unit(self):
        response = self.client.patch(reverse("user_info"), {"preferred_unit": "lb"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["preferred_unit"], "lb")

    def test_update_invalid_unit(self):
        response = self.client.patch(reverse("user_info"), {"preferred_unit": "stone"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_without_token(self):
        self.client.credentials()
        response = self.client.patch(reverse("user_info"), {"preferred_unit": "lb"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_update_email_to_another_users_email(self):
        User.objects.create_user(email="other@replog.com", password=PASSWORD)
        response = self.client.patch(reverse("user_info"), {"email": "Other@replog.com"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_email_keeps_own_email(self):
        response = self.client.patch(reverse("user_info"), {"email": "Maria@replog.com"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["email"], "maria@replog.com")

    def test_update_password_then_login(self):
        new_password = "Bench-Press-2027"
        response = self.client.patch(reverse("user_info"), {"password": new_password}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.client.credentials()
        new_login = {"email": "maria@replog.com", "password": new_password}
        response = self.client.post(reverse("login"), new_login, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        old_login = {"email": "maria@replog.com", "password": PASSWORD}
        response = self.client.post(reverse("login"), old_login, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_update_password_replaces_token(self):
        old_token = self.token.key
        response = self.client.patch(reverse("user_info"), {"password": "Bench-Press-2027"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        new_token = response.data["token"]
        self.assertNotEqual(new_token, old_token)

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {old_token}")
        response = self.client.get(reverse("user_info"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        self.client.credentials(HTTP_AUTHORIZATION=f"Token {new_token}")
        response = self.client.get(reverse("user_info"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_update_unit_keeps_token(self):
        response = self.client.patch(reverse("user_info"), {"preferred_unit": "lb"}, format="json")
        self.assertEqual(response.data["token"], self.token.key)
