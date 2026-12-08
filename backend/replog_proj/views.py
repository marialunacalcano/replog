from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class TestView(APIView):
    # Public on purpose: stays open after Step 3 makes login the default
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"message": "RepLog API is running"}, status=status.HTTP_200_OK)
