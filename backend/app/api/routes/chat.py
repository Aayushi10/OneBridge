"""Chat endpoint for OneBridge."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from app.core.config import get_settings
from app.models.schemas import ChatRequest, ChatResponse, ErrorResponse
from app.services.chat_orchestrator import process_chat_turn
from app.services.session_store import get_session_store

router = APIRouter(prefix="/api", tags=["Chat"])


@router.post(
    "/chat",
    response_model=ChatResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid session_id or malformed request"},
        422: {"model": ErrorResponse, "description": "Validation error"},
    },
    summary="Process a citizen conversation turn",
    description=(
        "Extracts citizen profile attributes, asks for confirmation before scheme matching, "
        "maintains multi-turn session context, and returns potentially matching Maharashtra schemes."
    ),
)
async def chat(request: ChatRequest) -> ChatResponse:
    session_id = request.session_id.strip()
    if not session_id or len(session_id) < 3 or len(session_id) > 128:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid session_id. Provide a non-empty string between 3 and 128 characters.",
        )

    if not request.transcript.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="transcript must not be empty.",
        )

    settings = get_settings()
    store = get_session_store(ttl_seconds=settings.session_ttl_seconds)
    session = store.get_or_create(session_id=session_id, language=request.language)

    return process_chat_turn(session=session, req=request)
