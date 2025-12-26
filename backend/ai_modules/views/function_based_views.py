import requests
from rest_framework import status
from rest_framework.response import Response
from rest_framework.decorators import api_view

from scripts.summarizer import summarize_text

# Function based views
@api_view(['POST'])
def text_summarizer(request):
    print(request.user)
    try:
        summary = summarize_text(request.data)
    except ValueError as bad:
        return Response({"detail": str(bad)}, status=status.HTTP_400_BAD_REQUEST)
    except requests.RequestException as e:
        return Response(
            {"detail": "HF API error", "error": str(e)},
            status=status.HTTP_502_BAD_GATEWAY
        )

    return Response({"summary": summary})