"""Pydantic models for API request and response validation."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


# ── Chat ─────────────────────────────────────────────────────────────────────

class ProfileOverride(BaseModel):
    """Citizen-supplied corrections or confirmations to extracted profile fields."""
    age: Optional[str] = None
    district: Optional[str] = None
    marital_status: Optional[str] = None
    occupation: Optional[str] = None
    annual_income: Optional[str] = None
    landholding: Optional[str] = None
    gender: Optional[str] = None
    caste_category: Optional[str] = None
    bpl_card: Optional[str] = None
    confirmed: Optional[bool] = Field(
        None,
        description="Set to true when citizen confirms the extracted profile.",
    )


class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1, description="Unique session identifier.")
    transcript: str = Field(..., min_length=1, description="Citizen's message text.")
    language: str = Field("hi", pattern="^(hi|en)$", description="'hi' for Hindi, 'en' for English.")
    profile_overrides: Optional[ProfileOverride] = Field(
        None,
        description="Explicit corrections or confirmation to previously extracted profile fields.",
    )


class SchemeMatch(BaseModel):
    scheme_id: str
    name: str
    name_hindi: str
    benefit: str
    why_qualify: str
    eligibility_status: str = Field(
        "Potential Eligibility — Not Guaranteed",
        description="Distinguishes potential eligibility from authoritative verification.",
    )
    eligibility_summary: List[str]
    documents: List[str]
    application_procedure: List[str]
    application_link: str
    department: str
    last_verified: str


class ExtractedProfile(BaseModel):
    age: Optional[str] = None
    district: Optional[str] = None
    marital_status: Optional[str] = None
    occupation: Optional[str] = None
    annual_income: Optional[str] = None
    landholding: Optional[str] = None
    gender: Optional[str] = None
    caste_category: Optional[str] = None
    bpl_card: Optional[str] = None


class ChatResponse(BaseModel):
    session_id: str
    reply_text: str
    language: str
    mode: str = Field(
        "deterministic_fallback",
        description="'gemini' when Gemini enhanced the reply, or 'deterministic_fallback' when running without an API key or on fallback.",
    )
    extracted_profile: ExtractedProfile
    confirmed_profile: ExtractedProfile
    needs_confirmation: bool = False
    confirmation_prompt: Optional[str] = None
    matched_schemes: List[SchemeMatch] = []
    next_question: Optional[str] = None


# ── Schemes ───────────────────────────────────────────────────────────────────

class Scheme(BaseModel):
    scheme_id: str
    name: str
    name_hindi: str
    description: str
    description_hindi: str
    category: str
    department: str
    benefit_amount: str
    eligibility_criteria: List[str]
    required_documents: List[str]
    application_procedure: List[str]
    official_link: str
    last_verified: str
    tags: List[str] = []


class SchemesResponse(BaseModel):
    total: int
    disclaimer: str
    schemes: List[Scheme]


# ── Notice ────────────────────────────────────────────────────────────────────

class NoticeExplainRequest(BaseModel):
    sample_id: Optional[str] = Field(
        None, description="'pension_rejection' to load the built-in sample notice."
    )
    language: str = Field("hi", pattern="^(hi|en)$", description="Language for the explanation.")


class NoticeExplanationResponse(BaseModel):
    source: str = Field(..., description="'sample' or 'upload'.")
    language: str
    explanation_3_sentences: str
    deadline: Optional[str] = None
    is_urgent: bool = False
    action_steps: List[str] = []
    disclaimer: str


# ── Error ─────────────────────────────────────────────────────────────────────

class ErrorResponse(BaseModel):
    error: str
    detail: Optional[str] = None
    session_id: Optional[str] = None
