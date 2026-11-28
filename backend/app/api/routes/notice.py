"""Government notice explanation endpoint for OneBridge."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Request, UploadFile, status

from app.models.schemas import ErrorResponse, NoticeExplainRequest, NoticeExplanationResponse
from app.services.notice_explainer import (
    explain_sample_notice,
    validate_and_explain_uploaded_notice,
)

router = APIRouter(prefix="/api", tags=["Notice Scanner"])


@router.post(
    "/notice/explain",
    response_model=NoticeExplanationResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid sample_id, missing input, or unreadable image"},
    },
    summary="Explain a government notice in simple language",
    description=(
        "Accepts either JSON `{ sample_id: 'pension_rejection', language: 'hi' | 'en' }` "
        "or `multipart/form-data` with an uploaded notice image `file` and optional `language`."
    ),
)
async def explain_notice(request: Request) -> NoticeExplanationResponse:
    content_type = (request.headers.get("content-type") or "").lower()

    # Case 1: JSON payload (e.g. { "sample_id": "pension_rejection", "language": "hi" })
    if "application/json" in content_type:
        try:
            body = await request.json()
            parsed = NoticeExplainRequest(**body)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Malformed JSON request: {exc}",
            ) from exc

        if not parsed.sample_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Provide sample_id='pension_rejection' in JSON or upload an image file via multipart/form-data.",
            )
        try:
            return explain_sample_notice(parsed.sample_id, language=parsed.language)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc

    # Case 2: multipart/form-data (uploaded notice image or form sample_id)
    if "multipart/form-data" in content_type:
        form = await request.form()
        language = str(form.get("language") or "hi")
        if language not in ("hi", "en"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="language must be 'hi' or 'en'.",
            )

        sample_id: Optional[str] = form.get("sample_id")  # type: ignore[assignment]
        if sample_id:
            try:
                return explain_sample_notice(str(sample_id), language=language)
            except ValueError as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=str(exc),
                ) from exc

        upload = form.get("file")
        if not isinstance(upload, UploadFile) and not hasattr(upload, "read"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please upload an image file under field 'file' or provide sample_id='pension_rejection'.",
            )

        file_bytes = await upload.read()  # type: ignore[union-attr]
        ok, result = validate_and_explain_uploaded_notice(
            file_bytes=file_bytes,
            filename=getattr(upload, "filename", None),
            content_type=getattr(upload, "content_type", None),
            language=language,
        )
        if not ok:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(result),
            )
        return result  # type: ignore[return-value]

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Unsupported Content-Type. Use application/json with sample_id or multipart/form-data with file.",
    )
