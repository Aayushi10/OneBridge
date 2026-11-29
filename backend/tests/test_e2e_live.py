"""OneBridge E2E tests against live backend (:8000) and frontend (:5173).

Run with:
    uv run python tests/test_e2e_live.py
"""
from __future__ import annotations

import sys

import httpx

BACKEND = "http://127.0.0.1:8000"
FRONTEND = "http://127.0.0.1:5173"

results: list[tuple[bool, str, str]] = []


def check(label: str, cond: bool, detail: str = "") -> None:
    results.append((cond, label, detail))


client = httpx.Client(timeout=8)

# ── Backend: Health ───────────────────────────────────────────────────────────
r = client.get(f"{BACKEND}/health")
d = r.json()
check("Health check — 200 + status=ok", r.status_code == 200 and d.get("status") == "ok", f"status={d.get('status')} v={d.get('version')}")

# ── Schemes endpoints ─────────────────────────────────────────────────────────
d = client.get(f"{BACKEND}/api/schemes").json()
check("GET /api/schemes — 8 total", d["total"] == 8, f"total={d['total']}")

d = client.get(f"{BACKEND}/api/schemes", params={"category": "farmers"}).json()
check("GET /api/schemes?category=farmers — 2 total", d["total"] == 2, f"total={d['total']}")

d = client.get(f"{BACKEND}/api/schemes", params={"category": "pension"}).json()
check("GET /api/schemes?category=pension — 2 total", d["total"] == 2, f"total={d['total']}")

d = client.get(f"{BACKEND}/api/schemes", params={"category": "women"}).json()
check("GET /api/schemes?category=women — >=1", d["total"] >= 1, f"total={d['total']}")

d = client.get(f"{BACKEND}/api/schemes", params={"search": "widow"}).json()
check("GET /api/schemes?search=widow — >=1", d["total"] >= 1, f"total={d['total']}")

d = client.get(f"{BACKEND}/api/schemes", params={"search": "kisan"}).json()
check("GET /api/schemes?search=kisan — pm-kisan present", any(s["scheme_id"] == "pm-kisan" for s in d["schemes"]), f"total={d['total']}")

# ── Chat: Widow pension — 3-turn conversation ─────────────────────────────────
SID = "e2e-widow-sess-01"

r = client.post(f"{BACKEND}/api/chat", json={
    "session_id": SID,
    "transcript": "Meri umar 62 saal hai, main Satara mein rehti hoon, mere pati nahi hain.",
    "language": "hi",
})
d = r.json()
ep = d["extracted_profile"]
check(
    "CHAT T1 — extract age=62, district=Satara, marital=Widowed, needs_confirmation=True",
    d["needs_confirmation"] and ep["age"] == "62" and ep["district"] == "Satara" and ep["marital_status"] == "Widowed",
    f"age={ep['age']} dist={ep['district']} marital={ep['marital_status']} confirm={d['needs_confirmation']}",
)
check("CHAT T1 — no schemes before confirmation", d["matched_schemes"] == [], f"matched={[s['scheme_id'] for s in d['matched_schemes']]}")
check("CHAT T1 — confirmation_prompt present", bool(d.get("confirmation_prompt")), f"prompt={d.get('confirmation_prompt','')[:60]}")

r = client.post(f"{BACKEND}/api/chat", json={"session_id": SID, "transcript": "Haan sahi hai", "language": "hi"})
d = r.json()
ids = [s["scheme_id"] for s in d["matched_schemes"]]
check("CHAT T2 — confirm → widow-pension matched", "widow-pension" in ids, f"matched={ids}")
check("CHAT T2 — confirm → senior-citizen-pension matched (age 62≥60)", "senior-citizen-pension" in ids, f"matched={ids}")
check("CHAT T2 — ladki-bahin matched (female)", "ladki-bahin" in ids, f"matched={ids}")
check("CHAT T2 — needs_confirmation=False after confirm", not d["needs_confirmation"], f"needs_confirmation={d['needs_confirmation']}")
check("CHAT T2 — confirmed_profile preserved", d["confirmed_profile"]["district"] == "Satara", f"district={d['confirmed_profile']['district']}")

r = client.post(f"{BACKEND}/api/chat", json={"session_id": SID, "transcript": "Koi housing scheme bhi milegi?", "language": "hi"})
d = r.json()
check("CHAT T3 — confirmed_profile still intact after followup", d["confirmed_profile"]["district"] == "Satara" and d["confirmed_profile"]["marital_status"] == "Widowed", f"district={d['confirmed_profile']['district']}")

# ── Chat: Farmer English with one-shot override+confirm ──────────────────────
SID2 = "e2e-farmer-sess-01"
r = client.post(f"{BACKEND}/api/chat", json={
    "session_id": SID2,
    "transcript": "Main Nashik ka kisan hoon, 2 acre zameen hai",
    "language": "en",
    "profile_overrides": {"confirmed": True},
})
d = r.json()
ids2 = [s["scheme_id"] for s in d["matched_schemes"]]
cp = d["confirmed_profile"]
check("CHAT farmer — district=Nashik confirmed", cp.get("district") == "Nashik", f"district={cp.get('district')}")
check("CHAT farmer — occupation=Farmer confirmed", cp.get("occupation") == "Farmer", f"occupation={cp.get('occupation')}")
check("CHAT farmer — landholding=2 acre confirmed", "2" in (cp.get("landholding") or ""), f"landholding={cp.get('landholding')}")
check("CHAT farmer — pm-kisan matched", "pm-kisan" in ids2, f"matched={ids2}")
check("CHAT farmer — kisan-credit-card matched", "kisan-credit-card" in ids2, f"matched={ids2}")

# ── Chat: profile_override correction mid-session ────────────────────────────
r = client.post(f"{BACKEND}/api/chat", json={
    "session_id": SID,
    "transcript": "Meri umar thodi aur zyada hai",
    "language": "hi",
    "profile_overrides": {"age": "65", "confirmed": True},
})
d = r.json()
check("CHAT profile_override age=65 applied and confirmed", d["confirmed_profile"].get("age") == "65", f"age={d['confirmed_profile'].get('age')}")
check("CHAT profile_override — existing district still preserved", d["confirmed_profile"].get("district") == "Satara", f"district={d['confirmed_profile'].get('district')}")

# ── Chat: Validation — invalid session_id ───────────────────────────────────
r = client.post(f"{BACKEND}/api/chat", json={"session_id": "xy", "transcript": "hi", "language": "en"})
check("CHAT invalid session_id — 400 returned", r.status_code == 400, f"status={r.status_code}")

# ── Notice: sample pension_rejection ─────────────────────────────────────────
r = client.post(f"{BACKEND}/api/notice/explain", json={"sample_id": "pension_rejection", "language": "hi"})
d = r.json()
check("NOTICE sample (hi) — is_urgent=True", d["is_urgent"], f"is_urgent={d['is_urgent']}")
check("NOTICE sample (hi) — Hindi deadline", d["deadline"] == "15 दिसंबर 2024", f"deadline={d['deadline']}")
check("NOTICE sample (hi) — 3 action steps", len(d["action_steps"]) == 3, f"steps={len(d['action_steps'])}")

r = client.post(f"{BACKEND}/api/notice/explain", json={"sample_id": "pension_rejection", "language": "en"})
d = r.json()
check("NOTICE sample (en) — English deadline", d["deadline"] == "15 December 2024", f"deadline={d['deadline']}")
check("NOTICE sample (en) — 3-sentence explanation present", len(d["explanation_3_sentences"]) > 50, f"len={len(d['explanation_3_sentences'])}")

r = client.post(f"{BACKEND}/api/notice/explain", json={"sample_id": "bogus_notice", "language": "hi"})
check("NOTICE bad sample_id — 400 returned", r.status_code == 400, f"status={r.status_code}")

# ── OpenAPI schema ────────────────────────────────────────────────────────────
d = client.get(f"{BACKEND}/openapi.json").json()
required_paths = ["/api/chat", "/api/schemes", "/api/notice/explain", "/health"]
for path in required_paths:
    check(f"OpenAPI — {path} defined", path in d.get("paths", {}), f"paths={list(d.get('paths', {}).keys())}")

# ── Frontend HTML ─────────────────────────────────────────────────────────────
r = client.get(f"{FRONTEND}/")
html = r.text
check("Frontend GET / — 200 OK", r.status_code == 200, f"status={r.status_code}")
check("Frontend GET / — OneBridge in HTML", "OneBridge" in html, f"first_100={html[:100]}")

# ── Swagger UI ────────────────────────────────────────────────────────────────
r = client.get(f"{BACKEND}/docs")
check("Swagger UI /docs — 200 OK", r.status_code == 200, f"status={r.status_code}")

client.close()

# ── Report ────────────────────────────────────────────────────────────────────
print()
print("=" * 68)
print("  OneBridge — Live E2E Test Report")
print("=" * 68)
for cond, label, detail in results:
    sym = "✅" if cond else "❌"
    print(f"  {sym}  {label}")
    if detail and not cond:
        print(f"       ↳ {detail}")

passed = sum(1 for c, _, _ in results if c)
failed = len(results) - passed
print()
print(f"  {'✅' if failed == 0 else '❌'}  {passed} passed  |  {failed} failed  |  {len(results)} total")
print("=" * 68)
sys.exit(0 if failed == 0 else 1)
