import html
import os
from urllib.parse import urlencode

import requests
from django.core.cache import cache
from django.utils.html import strip_tags
from rest_framework import status
from rest_framework.exceptions import APIException, NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import ExerciseSearchSerializer

WGER_URL = "https://wger.de/api/v2/"
YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
ENGLISH = 2  # wger's language id for English
WGER_CACHE_SECONDS = 60 * 60 * 24  # 24 hours
YOUTUBE_CACHE_SECONDS = 60 * 60 * 24 * 7  # 7 days: the free quota is about 100 searches a day
NO_VIDEO = {"detail": "No video found for this exercise"}
# Our query parameter name -> wger's query parameter name
FILTERS = [("category", "category"), ("muscle", "muscles"), ("equipment", "equipment")]


class WgerUnavailable(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "The exercise library is unavailable. Try again later."
    default_code = "wger_unavailable"


class YouTubeUnavailable(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "The video service is unavailable. Try again later."
    default_code = "youtube_unavailable"


def call_api(url, params, unavailable, headers=None, missing_is_404=False):
    """GET a third-party API and return its JSON. Down, timeout, bad JSON or any other non-200 -> `unavailable` (503).

    Only a single-exercise lookup passes missing_is_404=True, so its 404 means "no such exercise".
    """
    # `from None` drops the original error, so its text (which can include the URL) never travels on
    try:
        response = requests.get(url, params=params, headers=headers, timeout=10)
    except requests.RequestException:
        raise unavailable() from None
    if response.status_code == 404 and missing_is_404:
        raise NotFound("Exercise not found.")
    if response.status_code != 200:
        raise unavailable()
    try:
        return response.json()
    except ValueError:
        raise unavailable() from None


def wger_get(path, params=None, missing_is_404=False):
    return call_api(WGER_URL + path, params, WgerUnavailable, missing_is_404=missing_is_404)


def english_translation(raw):
    for translation in raw.get("translations") or []:
        if translation.get("language") == ENGLISH and translation.get("name"):
            return translation
    return None


def muscle_name(muscle):
    # name_en is the common name ("Chest"); some muscles only have the Latin name
    return muscle.get("name_en") or muscle.get("name", "")


def exercise_summary(raw, translation):
    return {
        "wger_id": raw.get("id"),
        "name": translation["name"],
        "category": (raw.get("category") or {}).get("name", ""),
        "muscles": [muscle_name(muscle) for muscle in raw.get("muscles") or []],
        "equipment": [item.get("name", "") for item in raw.get("equipment") or []],
    }


def get_exercise(wger_id):
    """One English exercise with a plain-text description, from the cache or wger."""
    cache_key = f"wger:exercise:{wger_id}"
    exercise = cache.get(cache_key)
    if exercise is None:
        raw = wger_get(f"exerciseinfo/{wger_id}/", missing_is_404=True)
        translation = english_translation(raw)
        if translation is None:
            raise NotFound("Exercise not found.")
        # wger sends HTML; send plain text so the frontend never renders outside HTML
        description = html.unescape(strip_tags(translation.get("description", ""))).strip()
        exercise = {**exercise_summary(raw, translation), "description": description}
        cache.set(cache_key, exercise, WGER_CACHE_SECONDS)
    return exercise


def id_and_name_list(items, get_name):
    """[{id, name}] sorted by name for a filter menu, skipping items wger sent without an id or name."""
    menu = [{"id": item.get("id"), "name": get_name(item)} for item in items]
    return sorted([item for item in menu if item["id"] and item["name"]], key=lambda item: item["name"])


def search_youtube(exercise_name):
    """The first embeddable form video as {video_id, title, channel}, or {} if there is none."""
    api_key = os.environ.get("YOUTUBE_API_KEY")
    if not api_key:
        raise YouTubeUnavailable()
    params = {
        "part": "snippet",
        "q": f"{exercise_name} proper form tutorial",
        "type": "video",
        "videoEmbeddable": "true",
        "safeSearch": "strict",
        "maxResults": 1,
    }
    # The key goes in a header, not the URL, so it can't show up in a URL or an error message
    data = call_api(YOUTUBE_SEARCH_URL, params, YouTubeUnavailable, headers={"X-Goog-Api-Key": api_key})
    for item in data.get("items", []):
        video_id = item.get("id", {}).get("videoId")
        if video_id:
            snippet = item.get("snippet", {})
            return {
                "video_id": video_id,
                "title": html.unescape(snippet.get("title", "")),
                "channel": html.unescape(snippet.get("channelTitle", "")),
            }
    return {}


class AllExercises(APIView):
    def get(self, request):
        query = ExerciseSearchSerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        params = {"limit": 100}
        if query.validated_data.get("search"):
            params["name__search"] = query.validated_data["search"]
        for our_name, wger_name in FILTERS:
            if our_name in query.validated_data:
                params[wger_name] = query.validated_data[our_name]

        # urlencode makes a safe cache key from the search text (no spaces)
        cache_key = "wger:exercises:" + urlencode(sorted(params.items()))
        exercises = cache.get(cache_key)
        if exercises is None:
            data = wger_get("exerciseinfo/", params)
            exercises = []
            for raw in data.get("results", []):
                translation = english_translation(raw)
                if translation and raw.get("id"):
                    exercises.append(exercise_summary(raw, translation))
            cache.set(cache_key, exercises, WGER_CACHE_SECONDS)
        return Response(exercises)


class ExerciseFilters(APIView):
    def get(self, request):
        filters = cache.get("wger:filters")
        if filters is None:
            categories = wger_get("exercisecategory/", {"limit": 100}).get("results", [])
            muscles = wger_get("muscle/", {"limit": 100}).get("results", [])
            equipment = wger_get("equipment/", {"limit": 100}).get("results", [])
            filters = {
                "categories": id_and_name_list(categories, lambda item: item.get("name")),
                "muscles": id_and_name_list(muscles, muscle_name),
                "equipment": id_and_name_list(equipment, lambda item: item.get("name")),
            }
            cache.set("wger:filters", filters, WGER_CACHE_SECONDS)
        return Response(filters)


class AExercise(APIView):
    def get(self, request, wger_id):
        return Response(get_exercise(wger_id))


class ExerciseVideo(APIView):
    def get(self, request, wger_id):
        cache_key = f"youtube:exercise:{wger_id}"
        video = cache.get(cache_key)
        if video is None:
            exercise = get_exercise(wger_id)
            video = search_youtube(exercise["name"])
            # {} ("no video") is cached too, so it doesn't spend quota again for 7 days
            cache.set(cache_key, video, YOUTUBE_CACHE_SECONDS)
        if not video:
            return Response(NO_VIDEO, status=status.HTTP_404_NOT_FOUND)
        return Response(video)
