"""API tests for OneBridge FastAPI backend."""
from __future__ import annotations

import io
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_get_schemes_all_and_filtered() -> None:
    res = client.get("/api/schemes")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] == 8
    assert len(data["schemes"]) == 8

    res_farmers = client.get("/api/schemes", params={"category": "farmers"})
    assert res_farmers.status_code == 200
    assert res_farmers.json()["total"] == 2

    res_search = client.get("/api/schemes", params={"search": "widow"})
    assert res_search.status_code == 200
    assert any(s["scheme_id"] == "widow-pension" for s in res_search.json()["schemes"])


def test_chat_widow_pension_multiturn_confirmation_and_override() -> None:
    session_id = "test-widow-session-01"

    # Turn 1: Extract profile and require confirmation before matching
    res1 = client.post(
        "/api/chat",
        json={
            "session_id": session_id,
            "transcript": "Meri umar 62 saal hai, main Satara mein rehti hoon, mere pati nahi hain.",
            "language": "hi",
        },
    )
    assert res1.status_code == 200
    d1 = res1.json()
    assert d1["needs_confirmation"] is True
    assert d1["matched_schemes"] == []
    assert d1["extracted_profile"]["age"] == "62"
    assert d1["extracted_profile"]["district"] == "Satara"
    assert d1["extracted_profile"]["marital_status"] == "Widowed"

    # Turn 2: Citizen confirms
    res2 = client.post(
        "/api/chat",
        json={
            "session_id": session_id,
            "transcript": "Haan, sahi hai",
            "language": "hi",
        },
    )
    assert res2.status_code == 200
    d2 = res2.json()
    assert d2["needs_confirmation"] is False
    scheme_ids = {s["scheme_id"] for s in d2["matched_schemes"]}
    assert "widow-pension" in scheme_ids
    assert "senior-citizen-pension" in scheme_ids
    assert d2["confirmed_profile"]["district"] == "Satara"

    # Turn 3: Profile override preserves previously confirmed fields
    res3 = client.post(
        "/api/chat",
        json={
            "session_id": session_id,
            "transcript": "Meri umar 64 saal hai",
            "language": "en",
            "profile_overrides": {"age": "64", "confirmed": True},
        },
    )
    assert res3.status_code == 200
    d3 = res3.json()
    assert d3["confirmed_profile"]["age"] == "64"
    assert d3["confirmed_profile"]["district"] == "Satara"
    assert d3["language"] == "en"


def test_chat_farmer_query() -> None:
    session_id = "test-farmer-session-01"
    res = client.post(
        "/api/chat",
        json={
            "session_id": session_id,
            "transcript": "Main Nashik ka kisan hoon, 2 acre zameen hai",
            "language": "en",
            "profile_overrides": {"confirmed": True},
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["confirmed_profile"]["district"] == "Nashik"
    assert data["confirmed_profile"]["occupation"] == "Farmer"
    assert data["confirmed_profile"]["landholding"] == "2 acre"


def test_chat_invalid_session_id() -> None:
    res = client.post(
        "/api/chat",
        json={
            "session_id": "a",
            "transcript": "Hello",
            "language": "en",
        },
    )
    assert res.status_code == 400


def test_notice_explain_sample_hi_and_en() -> None:
    res_hi = client.post(
        "/api/notice/explain",
        json={"sample_id": "pension_rejection", "language": "hi"},
    )
    assert res_hi.status_code == 200
    d_hi = res_hi.json()
    assert d_hi["source"] == "sample"
    assert d_hi["deadline"] == "15 दिसंबर 2024"
    assert len(d_hi["action_steps"]) == 3

    res_en = client.post(
        "/api/notice/explain",
        json={"sample_id": "pension_rejection", "language": "en"},
    )
    assert res_en.status_code == 200
    assert res_en.json()["deadline"] == "15 December 2024"


def test_notice_explain_upload_valid_and_invalid() -> None:
    # Valid PNG
    buf = io.BytesIO()
    Image.new("RGB", (400, 300), color="white").save(buf, format="PNG")
    buf.seek(0)
    res_ok = client.post(
        "/api/notice/explain",
        files={"file": ("notice.png", buf, "image/png")},
        data={"language": "en"},
    )
    assert res_ok.status_code == 200
    assert res_ok.json()["source"] == "upload"

    # Corrupted image
    res_bad = client.post(
        "/api/notice/explain",
        files={"file": ("bad.png", b"not-an-image-at-all-" * 10, "image/png")},
        data={"language": "en"},
    )
    assert res_bad.status_code == 400


def test_zero_api_key_pension_journey(monkeypatch) -> None:
    """Complete pension discovery journey must work deterministically with no GEMINI_API_KEY."""
    from app.core.config import Settings, get_settings

    get_settings.cache_clear()
    monkeypatch.setenv("GEMINI_API_KEY", "")
    no_key_settings = Settings(gemini_api_key="")
    monkeypatch.setattr("app.main.get_settings", lambda: no_key_settings)
    monkeypatch.setattr("app.services.chat_orchestrator.get_settings", lambda: no_key_settings)
    monkeypatch.setattr("app.services.profile_extractor.get_settings", lambda: no_key_settings)

    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["mode"] == "deterministic_fallback"
    assert health.json()["gemini_configured"] is False

    sid = "test-zero-key-pension-01"

    # Turn 1: Only age -> asks for missing district, does NOT skip to schemes
    r1 = client.post("/api/chat", json={"session_id": sid, "transcript": "मेरी उम्र 62 साल है", "language": "hi"})
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["mode"] == "deterministic_fallback"
    assert d1["extracted_profile"]["age"] == "62"
    assert d1["needs_confirmation"] is False
    assert d1["matched_schemes"] == []
    assert d1["next_question"] is None  # asked once in reply_text

    # Turn 2: District + widowhood -> triggers confirmation gate
    r2 = client.post("/api/chat", json={"session_id": sid, "transcript": "मैं सातारा में रहती हूँ, मेरे पति नहीं हैं", "language": "hi"})
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["mode"] == "deterministic_fallback"
    assert d2["extracted_profile"]["district"] == "Satara"
    assert d2["extracted_profile"]["marital_status"] == "Widowed"
    assert d2["needs_confirmation"] is True
    assert d2["matched_schemes"] == []

    # Turn 3: Confirm -> matches pension schemes + asks follow-up for BPL/income
    r3 = client.post("/api/chat", json={"session_id": sid, "transcript": "हाँ सही है", "language": "hi"})
    assert r3.status_code == 200
    d3 = r3.json()
    assert d3["mode"] == "deterministic_fallback"
    assert d3["needs_confirmation"] is False
    matched_ids = {s["scheme_id"] for s in d3["matched_schemes"]}
    assert "widow-pension" in matched_ids
    assert "senior-citizen-pension" in matched_ids
    assert d3["next_question"] is not None

    get_settings.cache_clear()
