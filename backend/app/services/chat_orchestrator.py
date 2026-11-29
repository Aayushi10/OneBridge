"""Multi-turn conversation orchestrator for OneBridge — with Gemini LLM support."""
from __future__ import annotations

import logging
from typing import Dict, Optional

from app.core.config import get_settings
from app.models.schemas import ChatRequest, ChatResponse, ExtractedProfile
from app.services.profile_extractor import extract_profile_smart, is_confirmation_message
from app.services.scheme_matcher import match_schemes
from app.services.session_store import SessionState

log = logging.getLogger(__name__)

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


def _profile_has_enough_to_confirm(profile: Dict[str, str]) -> bool:
    """We need at least 2 non-trivial fields before asking for confirmation.
    
    Gender alone is not enough — we want age or district + something else.
    """
    meaningful = {k: v for k, v in profile.items() if v and k != "gender"}
    return len(meaningful) >= 2


def _build_confirmation_prompt(profile: Dict[str, str], language: str) -> str:
    if language == "en":
        parts = [f"{FIELD_LABELS_EN.get(k, k)}: {v}" for k, v in profile.items() if v and k != "gender" or (k == "gender" and v)]
        # Keep gender if it's the only non-trivial field
        parts = [f"{FIELD_LABELS_EN.get(k, k)}: {v}" for k, v in profile.items() if v]
        summary = ", ".join(parts)
        return f"I noted these details — {summary}. Is this information correct?"
    parts = [f"{FIELD_LABELS_HI.get(k, k)}: {v}" for k, v in profile.items() if v]
    summary = ", ".join(parts)
    return f"मुझे आपकी यह जानकारी मिली है — {summary}। क्या यह जानकारी सही है?"


def _next_missing_question(profile: Dict[str, str], language: str) -> Optional[str]:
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


# ── Gemini helper ─────────────────────────────────────────────────────────────

def _call_gemini(
    transcript: str,
    history: list,
    language: str,
    settings,
    profile: Dict[str, str] | None = None,
    task: str = "general",
) -> Optional[str]:
    """
    Call Gemini for a friendly, context-aware conversational reply.
    
    task can be:
      - "general"      : warm greeting / open question
      - "collect"      : asking for missing profile fields
      - "confirm"      : after user confirms profile, before showing schemes
      - "schemes_shown": follow-up after schemes are shown
    
    Returns the reply string, or None if Gemini is unavailable / call fails.
    """
    if not settings.gemini_api_key:
        return None

    try:
        from google import genai  # type: ignore
        from google.genai import types  # type: ignore

        client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options=types.HttpOptions(
                timeout=4000,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )

        lang_instruction = (
            "Always reply in Hindi (Devanagari script). Keep it warm and simple."
            if language == "hi"
            else "Always reply in English. Keep it warm and simple."
        )

        profile_ctx = ""
        if profile:
            known = {k: v for k, v in profile.items() if v}
            if known:
                profile_ctx = "\nKnown citizen profile: " + ", ".join(
                    f"{FIELD_LABELS_EN.get(k, k)}={v}" for k, v in known.items()
                )

        task_instructions = {
            "general": (
                "The citizen just started a conversation or asked a general question. "
                "Warmly greet them and ask what government service or scheme they need help with. "
                "Keep it to 1-2 sentences."
            ),
            "collect": (
                "You have some profile data but need a bit more. "
                "In 1 sentence, acknowledge what they said and naturally ask for one missing detail "
                "(district if unknown, else age, else income/BPL card)."
            ),
            "confirm": (
                "The citizen just confirmed their profile details. "
                "In 1-2 warm sentences, acknowledge the confirmation and say you are now checking matching schemes."
            ),
            "schemes_shown": (
                "Schemes have already been shown to the citizen. "
                "In 1-2 sentences, offer to help them understand documents, eligibility, or how to apply."
            ),
        }.get(task, "")

        sys_ctx = (
            "You are OneBridge, a friendly civic services assistant for citizens of Maharashtra, India. "
            "You help people find government welfare schemes (pensions, farm support, health insurance, housing). "
            f"{lang_instruction} "
            "Do not make up specific amounts or eligibility rules. "
            "Keep answers to 1-3 sentences max."
        )

        ctx_turns = history[-6:] if len(history) > 6 else history
        ctx_text = "\n".join(
            f"{'Citizen' if t['role'] == 'user' else 'OneBridge'}: {t['text']}"
            for t in ctx_turns
        )

        prompt = (
            f"{sys_ctx}\n"
            f"{profile_ctx}\n"
            f"Task guidance: {task_instructions}\n\n"
            f"Conversation so far:\n{ctx_text}\n\n"
            f"Citizen just said: {transcript}\n\n"
            f"OneBridge:"
        )

        response = client.models.generate_content(
            model="gemini-3.8-flash",
            contents=prompt,
        )
        return response.text.strip() if response.text else None

    except Exception as exc:
        log.warning("Gemini call failed: %s", exc)
        return None


# ── Main orchestrator ─────────────────────────────────────────────────────────

def process_chat_turn(session: SessionState, req: ChatRequest) -> ChatResponse:
    settings = get_settings()
    lang = req.language
    transcript = req.transcript.strip()

    session.history.append({"role": "user", "text": transcript})

    # 1. Apply profile_overrides (explicit corrections sent from the frontend)
    explicit_confirm = False
    if req.profile_overrides is not None:
        override_dict = req.profile_overrides.model_dump(exclude_none=True)
        explicit_confirm = bool(override_dict.pop("confirmed", False))
        for key, val in override_dict.items():
            if val is not None and str(val).strip():
                session.extracted_profile[key] = str(val).strip()
                session.confirmed_profile[key] = str(val).strip()

    # 2. Extract new attributes from the current transcript
    newly_extracted = extract_profile_smart(transcript)
    has_new_info = False
    for key, val in newly_extracted.items():
        # Only update if this is genuinely new / different from what's already confirmed
        if val and session.confirmed_profile.get(key) != val:
            session.extracted_profile[key] = val
            has_new_info = True

    # Always carry confirmed fields into extracted (so confirmed data is never lost)
    for key, val in session.confirmed_profile.items():
        session.extracted_profile.setdefault(key, val)

    # 3. Check if the citizen is explicitly confirming (button press or voice "haan")
    user_confirmed_in_text = session.awaiting_confirmation and is_confirmation_message(transcript)

    if explicit_confirm or user_confirmed_in_text:
        # ── CONFIRMATION PATH ──────────────────────────────────────────────
        session.confirmed_profile.update(
            {k: v for k, v in session.extracted_profile.items() if v}
        )
        session.awaiting_confirmation = False

        matched = match_schemes(session.confirmed_profile, language=lang)
        follow_up = _next_missing_question(session.confirmed_profile, lang)

        # Use Gemini for a warm confirmation acknowledgement
        gemini_reply = _call_gemini(
            transcript, session.history, lang, settings,
            profile=session.confirmed_profile,
            task="confirm",
        )
        if matched:
            fallback_text = (
                f"धन्यवाद! आपकी जानकारी सही है। आपके प्रोफाइल के आधार पर आप {len(matched)} "
                f"योजना(ओं) के लिए संभावित रूप से पात्र हो सकते हैं (आधिकारिक सत्यापन के अधीन):"
                if lang == "hi"
                else f"Thank you! Details confirmed. Based on your profile, you may potentially qualify "
                f"for {len(matched)} scheme(s) (subject to official verification):"
            )
        else:
            fallback_text = (
                "आपकी जानकारी की पुष्टि हो गई है। अधिक योजनाएं खोजने के लिए कृपया अपनी आय या पेशे की जानकारी दें।"
                if lang == "hi"
                else "Details confirmed. To find more schemes, please share your income or occupation."
            )

        reply_text = gemini_reply or fallback_text
        session.history.append({"role": "assistant", "text": reply_text})

        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            mode="gemini" if gemini_reply else "deterministic_fallback",
            extracted_profile=ExtractedProfile(**_safe_profile(session.extracted_profile)),
            confirmed_profile=ExtractedProfile(**_safe_profile(session.confirmed_profile)),
            needs_confirmation=False,
            confirmation_prompt=None,
            matched_schemes=matched,
            next_question=follow_up,
        )

    # 4. If awaiting confirmation AND new info arrived → silently update and re-ask confirmation
    #    (Do NOT send a new confirmation bubble — just update the existing prompt text)
    if session.awaiting_confirmation and has_new_info:
        # Update the prompt to reflect the new accumulated data
        confirmation_prompt = _build_confirmation_prompt(
            {k: v for k, v in session.extracted_profile.items() if v}, lang
        )
        reply_text = (
            "ठीक है, मैंने यह भी नोट कर लिया। क्या यह जानकारी सही है?"
            if lang == "hi"
            else "Got it, I've updated your details. Does this look right?"
        )
        session.history.append({"role": "assistant", "text": reply_text})
        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            mode="deterministic_fallback",
            extracted_profile=ExtractedProfile(**_safe_profile(session.extracted_profile)),
            confirmed_profile=ExtractedProfile(**_safe_profile(session.confirmed_profile)),
            needs_confirmation=True,
            confirmation_prompt=confirmation_prompt,
            matched_schemes=[],
            next_question=None,
        )

    # 5. New info extracted, NOT yet awaiting confirmation
    #    → Only trigger confirmation when we have enough data (age + district minimum)
    if has_new_info and _profile_has_enough_to_confirm(
        {k: v for k, v in session.extracted_profile.items() if v}
    ):
        session.awaiting_confirmation = True
        profile_snapshot = {k: v for k, v in session.extracted_profile.items() if v}
        confirmation_prompt = _build_confirmation_prompt(profile_snapshot, lang)

        # Try Gemini for a natural "let me confirm" message
        gemini_reply = _call_gemini(
            transcript, session.history, lang, settings,
            profile=session.extracted_profile,
            task="collect",
        )
        fallback = (
            "मैंने आपकी जानकारी समझ ली है। आगे बढ़ने से पहले कृपया इसकी पुष्टि करें:"
            if lang == "hi"
            else "I've noted your details. Please confirm before I look up matching schemes:"
        )
        reply_text = gemini_reply or fallback
        session.history.append({"role": "assistant", "text": reply_text})

        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            mode="deterministic_fallback",
            extracted_profile=ExtractedProfile(**_safe_profile(session.extracted_profile)),
            confirmed_profile=ExtractedProfile(**_safe_profile(session.confirmed_profile)),
            needs_confirmation=True,
            confirmation_prompt=confirmation_prompt,
            matched_schemes=[],
            next_question=None,
        )

    # 6. New info but NOT enough to confirm yet — ask a targeted follow-up question once
    if has_new_info:
        follow_up = _next_missing_question(
            {k: v for k, v in session.extracted_profile.items() if v}, lang
        )
        gemini_reply = _call_gemini(
            transcript, session.history, lang, settings,
            profile=session.extracted_profile,
            task="collect",
        )
        reply_text = gemini_reply or follow_up or (
            "कृपया अपना जिला और उम्र बताएं।" if lang == "hi" else "Please share your district and age."
        )
        # Avoid repeating the same question in both reply_text and next_question
        next_q = None if (gemini_reply or reply_text == follow_up) else follow_up

        session.history.append({"role": "assistant", "text": reply_text})
        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            mode="gemini" if gemini_reply else "deterministic_fallback",
            extracted_profile=ExtractedProfile(**_safe_profile(session.extracted_profile)),
            confirmed_profile=ExtractedProfile(**_safe_profile(session.confirmed_profile)),
            needs_confirmation=False,
            confirmation_prompt=None,
            matched_schemes=[],
            next_question=next_q,
        )

    # 7. Profile already confirmed — show / refresh schemes
    if session.confirmed_profile:
        matched = match_schemes(session.confirmed_profile, language=lang)
        follow_up = _next_missing_question(session.confirmed_profile, lang)

        gemini_reply = _call_gemini(
            transcript, session.history, lang, settings,
            profile=session.confirmed_profile,
            task="schemes_shown",
        )
        reply_text = gemini_reply or (
            "आपकी पुष्टि की गई जानकारी के अनुसार ये योजनाएं आपके लिए उपयोगी हो सकती हैं:"
            if lang == "hi"
            else "Based on your confirmed details, here are schemes that may be relevant to you:"
        )

        session.history.append({"role": "assistant", "text": reply_text})
        return ChatResponse(
            session_id=session.session_id,
            reply_text=reply_text,
            language=lang,
            mode="gemini" if gemini_reply else "deterministic_fallback",
            extracted_profile=ExtractedProfile(**_safe_profile(session.extracted_profile)),
            confirmed_profile=ExtractedProfile(**_safe_profile(session.confirmed_profile)),
            needs_confirmation=False,
            confirmation_prompt=None,
            matched_schemes=matched,
            next_question=follow_up,
        )

    # 8. No extractable profile yet — warm greeting / ask for details
    gemini_reply = _call_gemini(
        transcript, session.history, lang, settings,
        task="general",
    )
    follow_up = (
        "कृपया अपनी उम्र, जिला और जरूरत बताएं (जैसे: मेरी उम्र 62 साल है, मैं सातारा से हूँ, पेंशन चाहिए)।"
        if lang == "hi"
        else "Please share your age, district in Maharashtra, and what support you are looking for (e.g., pension, farm support, health)."
    )
    reply_text = gemini_reply or (
        "नमस्कार! मैं आपकी मदद करने के लिए तैयार हूँ। सही सरकारी योजना खोजने के लिए मुझे आपकी थोड़ी जानकारी चाहिए।"
        if lang == "hi"
        else "Namaskar! I am here to help you find the right government schemes. I just need a few basic details."
    )
    session.history.append({"role": "assistant", "text": reply_text})
    return ChatResponse(
        session_id=session.session_id,
        reply_text=reply_text,
        language=lang,
        mode="gemini" if gemini_reply else "deterministic_fallback",
        extracted_profile=ExtractedProfile(**_safe_profile(session.extracted_profile)),
        confirmed_profile=ExtractedProfile(**_safe_profile(session.confirmed_profile)),
        needs_confirmation=False,
        confirmation_prompt=None,
        matched_schemes=[],
        next_question=follow_up,
    )


def _safe_profile(profile: Dict[str, str]) -> Dict[str, Optional[str]]:
    """Ensure ExtractedProfile fields are always present (even as None)."""
    keys = ["age", "district", "marital_status", "occupation", "annual_income",
            "landholding", "gender", "caste_category", "bpl_card"]
    return {k: profile.get(k) for k in keys}
