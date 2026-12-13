import os
from unittest.mock import Mock, patch

import requests
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from user_app.models import User

FAKE_KEY = "fake-test-key-not-real"
LOCAL_CACHE = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

BENCH = {
    "id": 192,
    "category": {"id": 11, "name": "Chest"},
    "muscles": [{"id": 4, "name": "Pectoralis major", "name_en": "Chest"}],
    "equipment": [{"id": 1, "name": "Barbell"}],
    "translations": [
        {"language": 1, "name": "Bankdrücken", "description": "<p>Deutsch</p>"},
        {"language": 2, "name": "Bench Press", "description": "<p>Lie on the bench &amp; press.</p>"},
    ],
}
GERMAN_ONLY = {
    "id": 500,
    "category": {"id": 11, "name": "Chest"},
    "muscles": [],
    "equipment": [],
    "translations": [{"language": 1, "name": "Nur Deutsch", "description": ""}],
}
YOUTUBE_RESULT = {
    "items": [
        {
            "id": {"kind": "youtube#video", "videoId": "abc123"},
            "snippet": {"title": "Bench Press &amp; Form", "channelTitle": "Coach Ana"},
        }
    ]
}


def fake_response(data, status_code=200):
    return Mock(status_code=status_code, **{"json.return_value": data})


# The in-memory cache keeps tests away from the real Redis
@override_settings(CACHES=LOCAL_CACHE)
class ExerciseTestCase(APITestCase):
    def setUp(self):
        cache.clear()
        # requests.get is always mocked: no real calls to wger or YouTube
        get_patcher = patch("api_app.views.requests.get")
        self.mock_get = get_patcher.start()
        self.addCleanup(get_patcher.stop)
        env_patcher = patch.dict(os.environ, {"YOUTUBE_API_KEY": FAKE_KEY})
        env_patcher.start()
        self.addCleanup(env_patcher.stop)
        user = User.objects.create_user(email="maria@replog.com", password="Squat-Rack-2026")
        token = Token.objects.get(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")


class AllExercisesTests(ExerciseTestCase):
    # GET /api/v1/exercises/
    def test_list_english_only_with_filters(self):
        self.mock_get.return_value = fake_response({"results": [BENCH, GERMAN_ONLY]})
        response = self.client.get(
            reverse("all_exercises"), {"search": "bench", "category": "11", "muscle": "4", "equipment": "1"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, [{
            "wger_id": 192, "name": "Bench Press", "category": "Chest", "muscles": ["Chest"], "equipment": ["Barbell"],
        }])
        params = self.mock_get.call_args.kwargs["params"]
        self.assertEqual(params["name__search"], "bench")
        self.assertEqual((params["category"], params["muscles"], params["equipment"]), (11, 4, 1))
        self.assertEqual(self.mock_get.call_args.kwargs["timeout"], 10)

    def test_list_bad_filter(self):
        response = self.client.get(reverse("all_exercises"), {"category": "chest"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.mock_get.assert_not_called()

    def test_list_wger_down(self):
        self.mock_get.side_effect = requests.Timeout()
        response = self.client.get(reverse("all_exercises"))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_list_wger_404_is_unavailable(self):
        # A 404 on the list URL means wger moved it, not that an exercise is missing
        self.mock_get.return_value = fake_response({"detail": "Not found."}, status_code=404)
        response = self.client.get(reverse("all_exercises"))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_list_skips_incomplete_items(self):
        self.mock_get.return_value = fake_response({"results": [BENCH, {"translations": []}, {"id": 7}]})
        response = self.client.get(reverse("all_exercises"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([exercise["wger_id"] for exercise in response.data], [192])

    def test_list_cache_hit(self):
        self.mock_get.return_value = fake_response({"results": [BENCH]})
        self.client.get(reverse("all_exercises"), {"search": "bench press"})
        response = self.client.get(reverse("all_exercises"), {"search": "bench press"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.mock_get.call_count, 1)

    def test_list_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("all_exercises"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.mock_get.assert_not_called()


class ExerciseFiltersTests(ExerciseTestCase):
    # GET /api/v1/exercises/filters/
    def test_filters(self):
        self.mock_get.side_effect = [
            fake_response({"results": [{"id": 11, "name": "Chest"}, {"id": 10, "name": "Abs"}]}),
            fake_response({"results": [{"id": 4, "name": "Pectoralis major", "name_en": "Chest"},
                                       {"id": 15, "name": "Soleus", "name_en": ""}]}),
            fake_response({"results": [{"id": 1, "name": "Barbell"}]}),
        ]
        response = self.client.get(reverse("exercise_filters"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {
            "categories": [{"id": 10, "name": "Abs"}, {"id": 11, "name": "Chest"}],
            "muscles": [{"id": 4, "name": "Chest"}, {"id": 15, "name": "Soleus"}],
            "equipment": [{"id": 1, "name": "Barbell"}],
        })

    def test_filters_cache_hit(self):
        self.mock_get.return_value = fake_response({"results": [{"id": 1, "name": "Barbell"}]})
        self.client.get(reverse("exercise_filters"))
        self.client.get(reverse("exercise_filters"))
        self.assertEqual(self.mock_get.call_count, 3)  # categories, muscles, equipment once each

    def test_filters_wger_down(self):
        self.mock_get.return_value = fake_response({}, status_code=500)
        response = self.client.get(reverse("exercise_filters"))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_filters_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("exercise_filters"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.mock_get.assert_not_called()


class AExerciseTests(ExerciseTestCase):
    # GET /api/v1/exercises/<wger_id>/
    def test_detail_plain_text_description(self):
        self.mock_get.return_value = fake_response(BENCH)
        response = self.client.get(reverse("an_exercise", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["name"], "Bench Press")
        self.assertEqual(response.data["description"], "Lie on the bench & press.")

    def test_detail_not_found(self):
        self.mock_get.return_value = fake_response({"detail": "Not found."}, status_code=404)
        response = self.client.get(reverse("an_exercise", args=[999999]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_detail_without_english_is_not_found(self):
        self.mock_get.return_value = fake_response(GERMAN_ONLY)
        response = self.client.get(reverse("an_exercise", args=[500]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_detail_cache_hit(self):
        self.mock_get.return_value = fake_response(BENCH)
        self.client.get(reverse("an_exercise", args=[192]))
        self.client.get(reverse("an_exercise", args=[192]))
        self.assertEqual(self.mock_get.call_count, 1)

    def test_detail_wger_down(self):
        self.mock_get.side_effect = requests.ConnectionError()
        response = self.client.get(reverse("an_exercise", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_detail_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("an_exercise", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.mock_get.assert_not_called()


class ExerciseVideoTests(ExerciseTestCase):
    # GET /api/v1/exercises/<wger_id>/video/
    def test_video_found(self):
        self.mock_get.side_effect = [fake_response(BENCH), fake_response(YOUTUBE_RESULT)]
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {"video_id": "abc123", "title": "Bench Press & Form", "channel": "Coach Ana"})
        youtube_call = self.mock_get.call_args_list[1]
        self.assertEqual(youtube_call.kwargs["params"]["q"], "Bench Press proper form tutorial")
        self.assertEqual(youtube_call.kwargs["params"]["safeSearch"], "strict")
        self.assertEqual(youtube_call.kwargs["params"]["videoEmbeddable"], "true")
        self.assertEqual(youtube_call.kwargs["params"]["maxResults"], 1)
        self.assertNotIn(FAKE_KEY, str(youtube_call.kwargs["params"]))
        self.assertNotIn(FAKE_KEY, response.content.decode())

    def test_no_video(self):
        self.mock_get.side_effect = [fake_response(BENCH), fake_response({"items": []})]
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data, {"detail": "No video found for this exercise"})

    def test_no_video_is_cached(self):
        self.mock_get.side_effect = [fake_response(BENCH), fake_response({"items": []})]
        self.client.get(reverse("exercise_video", args=[192]))
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(self.mock_get.call_count, 2)

    def test_video_cache_hit(self):
        self.mock_get.side_effect = [fake_response(BENCH), fake_response(YOUTUBE_RESULT)]
        self.client.get(reverse("exercise_video", args=[192]))
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["video_id"], "abc123")
        self.assertEqual(self.mock_get.call_count, 2)  # no second YouTube (or wger) call

    def test_video_youtube_timeout(self):
        self.mock_get.side_effect = [fake_response(BENCH), requests.Timeout(f"url?key={FAKE_KEY}")]
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertNotIn(FAKE_KEY, response.content.decode())

    def test_video_youtube_quota_exceeded(self):
        self.mock_get.side_effect = [fake_response(BENCH), fake_response({"error": {"code": 403}}, status_code=403)]
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_video_youtube_404_is_unavailable(self):
        self.mock_get.side_effect = [fake_response(BENCH), fake_response({}, status_code=404)]
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)

    def test_video_wger_down(self):
        self.mock_get.side_effect = requests.Timeout()
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(self.mock_get.call_count, 1)  # YouTube is never asked

    def test_video_unknown_exercise(self):
        self.mock_get.return_value = fake_response({"detail": "Not found."}, status_code=404)
        response = self.client.get(reverse("exercise_video", args=[999999]))
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_video_without_api_key(self):
        self.mock_get.return_value = fake_response(BENCH)
        with patch.dict(os.environ, {"YOUTUBE_API_KEY": ""}):
            response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(self.mock_get.call_count, 1)  # only wger

    def test_video_without_token(self):
        self.client.credentials()
        response = self.client.get(reverse("exercise_video", args=[192]))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.mock_get.assert_not_called()
