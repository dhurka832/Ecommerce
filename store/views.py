import json
import logging
from pathlib import Path

from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie

from .agent import run_ecommerce_agent

logger = logging.getLogger(__name__)


@ensure_csrf_cookie
def spa_index(request):
    """Serve the compiled React SPA entrypoint."""
    dist_index = Path(settings.BASE_DIR) / "frontend" / "dist" / "index.html"
    if not dist_index.exists():
        return HttpResponse(
            "React frontend bundle not found. Run `npm run build` inside `frontend/`.",
            status=503,
            content_type="text/plain",
        )
    return render(request, "index.html")


@csrf_exempt
def chatbot_api(request):
    if request.method != "POST":
        return JsonResponse({"error": "POST method required"}, status=405)

    if not request.user.is_authenticated:
        return JsonResponse(
            {"error": "Authentication required. Please sign in to use the AI assistant."},
            status=401,
        )

    try:
        data = json.loads(request.body)
        msg = (data.get("message") or "").strip()
    except Exception:
        msg = (request.POST.get("message") or "").strip()

    if not msg:
        return JsonResponse(
            {"reply": "Hello! How can I assist you with your LUXE Store shopping today?"}
        )

    user_id = request.user.id
    thread_id = f"user-{user_id}"

    try:
        result = run_ecommerce_agent(message=msg, user_id=user_id, thread_id=thread_id)
        return JsonResponse(
            {
                "reply": result["reply"],
                "tools_used": result.get("tools_used", []),
            }
        )
    except Exception:
        logger.exception("Chatbot agent failed for user_id=%s", user_id)
        return JsonResponse(
            {
                "reply": "Sorry, I'm having trouble processing your request right now. Please try again."
            },
            status=500,
        )
