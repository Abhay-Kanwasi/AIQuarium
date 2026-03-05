import requests
from rest_framework import status
from rest_framework.response import Response
from rest_framework.decorators import api_view

from account.dao.loggingservice import logging_service
from scripts.summarizer import summarize_text


@api_view(['POST'])
def text_summarizer(request):
    try:
        summary = summarize_text(request.data)
    except ValueError as bad:
        return Response({"detail": str(bad)}, status=status.HTTP_400_BAD_REQUEST)
    except requests.RequestException as e:
        return Response(
            {"detail": "HF API error", "error": str(e)},
            status=status.HTTP_502_BAD_GATEWAY,
        )

    logging_service("INFO", "Text Summarized", f"Input length: {len(str(request.data.get('text', '')))} chars")
    return Response({"summary": summary})