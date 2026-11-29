"""OneBridge Backend — FastAPI application entrypoint."""
from __future__ import annotations

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes.chat import router as chat_router
from app.api.routes.notice import router as notice_router
from app.api.routes.schemes import router as schemes_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "OneBridge — Voice-first civic services assistant API for Maharashtra citizens. "
        "Supports multi-turn Hindi/English conversations, profile extraction & confirmation, "
        "scheme matching, and government notice explanations."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": "RequestError", "detail": exc.detail},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"error": "ValidationError", "detail": str(exc.errors())},
    )


@app.get("/health", tags=["Health"], summary="Health check")
async def health_check() -> dict:
    current = get_settings()
    gemini_configured = bool(current.gemini_api_key)
    return {
        "status": "ok",
        "service": current.app_name,
        "version": current.app_version,
        "gemini_configured": gemini_configured,
        "mode": "gemini" if gemini_configured else "deterministic_fallback",
    }


app.include_router(chat_router)
app.include_router(schemes_router)
app.include_router(notice_router)
