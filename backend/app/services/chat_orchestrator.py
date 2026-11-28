"""Multi-turn conversation orchestrator for OneBridge."""
from __future__ import annotations

from typing import Dict, Optional

from app.models.schemas import ChatRequest, ChatResponse, ExtractedProfile
from app.services.profile_extractor import extract_profile_from_text, is_confirmation_message
from app.services.scheme_matcher import match_schemes
from app.services.session_store import SessionState

FIELD_LABELS_HI = {
    "age": "उम्र",
    "district": "जिला",
    "marital_status": "वैवाहिक स्थिति",
    "occupation": "पेशा",
    "annual_income": "वार्षिक आय",
    "landholding": "भूमि",
    "gender": "लिंग",
    "bpl_card": "BPL कार्ड",
}

FIELD_LABELS_EN = {
    "age": "Age",
    "district": "District",
    "marital_status": "Marital Status",
    "occupation": "Occupation",
    "annual_income": "Annual Income",
    "landholding": "Landholding",
    "gender": "Gender",
    "bpl_card": "BPL Card",
}


def _build_confirmation_prompt(profile: Dict[str, str], language: str) -> str:
    if language == "en":
        parts = [f"{FIELD_LABELS_EN.get(k, k)}: {v}" for k, v in profile.items() if v]
        summary = ", ".join(parts)
        return f"I noted these details — {summary}. Is this information correct?"

    parts = [f"{FIELD_LABELS_HI.get(k, k)}: {v}" for k, v in profile.items() if v]
    summary = ", ".join(parts)
    return f"मुझे आपकी यह जानकारी मिली है — {summary}। क्या यह जानकारी सही है?"


def _next_missing_question(profile: Dict[str, str], language: str) -> Optional[str]:
    """Ask a helpful follow-up question only for unconfirmed/missing important fields."""
    if not profile.get("district"):
        return (
            "आप महाराष्ट्र के किस जिले में रहते/रहती हैं?"
            if language == "hi"
            else "Which district of Maharashtra do you live in?"
        )
    if not profile.get("age"):
        return (
            "कृपया अपनी उम्र बताएं ताकि मैं सही योजनाएं देख सकूं।"
            if language == "hi"
            else "Could you share your age so I can check age-specific schemes?"
        )
    if not profile.get("annual_income") and not profile.get("bpl_card"):
        return (
            "क्या आपके पास BPL (पीला/केसरिया) राशन कार्ड है या आपकी वार्षिक पारिवारिक आय लगभग कितनी है?"
            if language == "hi"
            else "Do you have a BPL (Yellow/Orange) Ration Card, or what is your approximate annual family income?"
        )
    return None


def process_chat_turn(session: SessionState, req: ChatRequest) -> ChatResponse:
    lang = req.language
    transcript = req.transcript.strip()

    # Record user turn
    session.history.append({"role": "user", "text": transcript})

    # 1. Apply explicit profile_overrides if provided (preserves existing confirmed fields)
    overrides_applied = False
    explicit_confirm = False
    if req.profile_overrides is not None:
        override_dict = req.profile_overrides.model_dump(exclude_none=True)
        explicit_confirm = bool(override_dict.pop("confirmed", False))
        for key, val in override_dict.items():
            if val is not None and str(val).strip():
                session.extracted_profile[key] = str(val).strip()
                # If already confirmed or explicitly overridden by citizen, update confirmed_profile too
                session.confirmed_profile[key] = str(val).strip()
                overrides_applied = True

    # 2. Extract new attributes from transcript without discarding confirmed_profile
    newly_extracted = extract_profile_from_text(transcript)
    has_unconfirmed_changes = False
    for key, val in newly_extracted.items():
        if session.confirmed_profile.get(key) != val:
            session.extracted_profile[key] = val
            has_unconfirmed_changes = True

    # Ensure confirmed fields are always reflected in extracted_profile
    for key, val in session.confirmed_profile.items():
        session.extracted_profile.setdefault(key, val)

    # 3. Check if citizen is confirming previously extracted profile
    user_confirmed_in_text = session.awaiting_confirmation and is_confirmation_message(transcript)

    if explicit_confirm or user_confirmed_in_text:
        session.confirmed_profile.update(session.extracted_profile)
        session.awaiting_confirmation = False

        matched = match_schemes(session.confirmed_profile, language=lang)
        follow_up = _next_missing_question(session.confirmed_profile, lang)

        if matched:
            reply_text = (
                f"धन्यवाद! आपकी जानकारी की पुष्टि हो गई है। इसके आधार पर आप {len(matched)} सरकारी योजनाओं के लिए संभावित रूप से पात्र हो सकते हैं (आधिकारिक सत्यापन के अधीन):"
                if lang == "hi"
                else f"Thank you! Your details are confirmed. Based on your profile, you may potentially qualify for {len(matched)} government scheme(s) (subject to official verification):"
            )
        else:
            reply_text = (
                "आपकी जानकारी की पुष्टि हो गई है। कृपया अपनी उम्र, पेशा या आय के बारे में थोड़ा और बताएं ताकि मैं सही योजनाएं ढूंढ सकूं।"
                if lang == "hi"
                else "Your details are confirmed. Please share a bit more about your age, occupation, or income so I can find matching schemes."
            )

        session.history.append({"role": "assistant", "text": reply_text})
        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            extracted_profile=ExtractedProfile(**session.extracted_profile),
            confirmed_profile=ExtractedProfile(**session.confirmed_profile),
            needs_confirmation=False,
            confirmation_prompt=None,
            matched_schemes=matched,
            next_question=follow_up,
        )

    # 4. If we have newly extracted (or overridden) info that needs confirmation before scheme matching
    if (has_unconfirmed_changes or overrides_applied) and session.extracted_profile:
        session.awaiting_confirmation = True
        confirmation_prompt = _build_confirmation_prompt(session.extracted_profile, lang)
        reply_text = (
            "मैंने आपकी बात से कुछ जानकारी समझी है। आगे योजनाएं दिखाने से पहले कृपया इसकी पुष्टि करें।"
            if lang == "hi"
            else "I understood some details from your message. Please confirm them before I suggest schemes."
        )
        session.history.append({"role": "assistant", "text": reply_text})
        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            extracted_profile=ExtractedProfile(**session.extracted_profile),
            confirmed_profile=ExtractedProfile(**session.confirmed_profile),
            needs_confirmation=True,
            confirmation_prompt=confirmation_prompt,
            matched_schemes=[],
            next_question=None,
        )

    # 5. If profile is already confirmed and no new fields were extracted, answer using confirmed profile
    if session.confirmed_profile:
        matched = match_schemes(session.confirmed_profile, language=lang)
        follow_up = _next_missing_question(session.confirmed_profile, lang)
        reply_text = (
            "आपकी पुष्टि की गई जानकारी के अनुसार ये योजनाएं आपके लिए उपयोगी हो सकती हैं:"
            if lang == "hi"
            else "Based on your confirmed details, here are schemes that may be relevant to you:"
        )
        session.history.append({"role": "assistant", "text": reply_text})
        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            extracted_profile=ExtractedProfile(**session.extracted_profile),
            confirmed_profile=ExtractedProfile(**session.confirmed_profile),
            needs_confirmation=False,
            confirmation_prompt=None,
            matched_schemes=matched,
            next_question=follow_up,
        )

    # 6. Incomplete query with no extractable profile yet
    follow_up = (
        "कृपया अपनी उम्र, जिला और जरूरत बताएं (जैसे: मेरी उम्र 62 साल है, मैं सातारा से हूँ, पेंशन चाहिए)।"
        if lang == "hi"
        else "Please share your age, district in Maharashtra, and what support you are looking for (e.g., pension, farmer support, health)."
    )
    reply_text = (
        "नमस्कार! मैं आपकी मदद करने के लिए तैयार हूँ। सही सरकारी योजना खोजने के लिए मुझे आपकी थोड़ी जानकारी चाहिए।"
        if lang == "hi"
        else "Namaskar! I am here to help. To find relevant government schemes, I need a few basic details about you."
    )
    session.history.append({"role": "assistant", "text": reply_text})
    return ChatResponse(
        session_id=session.session_id,
        reply_text=reply_text,
        language=lang,
        extracted_profile=ExtractedProfile(**session.extracted_profile),
        confirmed_profile=ExtractedProfile(**session.confirmed_profile),
        needs_confirmation=False,
        confirmation_prompt=None,
        matched_schemes=[],
        next_question=follow_up,
    )
