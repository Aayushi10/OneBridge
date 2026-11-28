# OneBridge Backend (FastAPI + uv)

Voice-first civic services assistant backend for Maharashtra citizens, built with **Python**, **FastAPI**, **Pydantic**, and managed via **uv**.

## Project Structure

```
backend/
├── app/
│   ├── main.py                      # FastAPI entrypoint, CORS, error handlers
│   ├── core/config.py               # Environment-based settings
│   ├── models/schemas.py            # Pydantic request/response models
│   ├── data/schemes.py              # Curated Maharashtra schemes dataset
│   ├── services/
│   │   ├── session_store.py         # Thread-safe in-memory session & profile store
│   │   ├── profile_extractor.py     # Hindi/Hinglish/English attribute extractor
│   │   ├── scheme_matcher.py        # Profile-to-scheme matching engine
│   │   ├── notice_explainer.py      # Sample & uploaded notice explanation service
│   │   └── chat_orchestrator.py     # Multi-turn conversation & confirmation logic
│   └── api/routes/
│       ├── chat.py                  # POST /api/chat
│       ├── schemes.py               # GET /api/schemes
│       └── notice.py                # POST /api/notice/explain
├── tests/test_api.py                # Pytest API test suite
├── pyproject.toml                   # uv / PEP 621 project config
├── requirements.txt                 # Pip-compatible dependency list
├── .env.example                     # Environment variable template
└── README.md
```

## Running Locally with `uv`

```bash
cd backend
cp .env.example .env
uv sync
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

### Running Tests

```bash
cd backend
uv run pytest -v
```

## Sample API Payloads

### 1. `POST /api/chat`

Request:
```json
{
  "session_id": "citizen-satara-001",
  "transcript": "Meri umar 62 saal hai, main Satara mein rehti hoon, mere pati nahi hain.",
  "language": "hi",
  "profile_overrides": null
}
```

Response (confirmation step):
```json
{
  "session_id": "citizen-satara-001",
  "reply_text": "मैंने आपकी बात से कुछ जानकारी समझी है। आगे योजनाएं दिखाने से पहले कृपया इसकी पुष्टि करें।",
  "language": "hi",
  "extracted_profile": {
    "age": "62",
    "district": "Satara",
    "marital_status": "Widowed",
    "gender": "Female"
  },
  "confirmed_profile": {},
  "needs_confirmation": true,
  "confirmation_prompt": "मुझे आपकी यह जानकारी मिली है — उम्र: 62, जिला: Satara, वैवाहिक स्थिति: Widowed, लिंग: Female। क्या यह जानकारी सही है?",
  "matched_schemes": [],
  "next_question": null
}
```

### 2. `GET /api/schemes?category=farmers`

Returns curated Maharashtra schemes with `scheme_id`, `name`, `department`, `eligibility_criteria`, `benefit_amount`, `required_documents`, `application_procedure`, `official_link`, and `last_verified`.

### 3. `POST /api/notice/explain`

JSON Request (sample notice):
```json
{
  "sample_id": "pension_rejection",
  "language": "hi"
}
```

Or `multipart/form-data` with `file` (JPG/PNG/WEBP) and `language=hi|en`.
