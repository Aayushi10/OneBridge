<div align="center">
   
# 🎙️ OneBridge - Voice-First Civic Services Assistant for India
<!-- <img width="200" height="200" alt="image" src="https://github.com/user-attachments/assets/579d9dbb-4f45-4237-a3dd-80d2cd00ba25"/> -->
<img width="200" height="200" alt="image" src="https://github.com/user-attachments/assets/cbe1ea53-ed04-4aa6-b168-0f406f642681" />

**Theme:** Public Infrastructure and Civic Services

> *"Government services, as easy as asking a question."*

</div>

**OneBridge** is a voice-first, multilingual civic services assistant designed to help citizens in India discover government welfare schemes, understand official government notices, and prepare application document checklists, simply by speaking, without navigating complex portals or filling out long forms.

---

### 🛡️ Deck & Video URLs

- **Video:** [OneBridge_Demo](video-url.com)
- **Deck:** [BlackBox_OneBridge_Desk.pdf](https://drive.google.com/file/d/1pcDBDt4zCmNn6K47LQeiqesP2hWoj2ll/view?usp=sharing)
- **Live URL:** `[Add Live URL here if deployed]`

---

### 🌟 Key Capabilities
- **Voice-First Multi-Turn Assistant:** Citizens speak in Hindi or English (Web Speech API STT & TTS) to share their age, district, occupation, income, or family situation.
- **Explicit Confirmation Before Matching:** Extracted citizen details are displayed as editable chips and confirmed before matching schemes.
- **Maharashtra Scheme Matching & Discovery:** Matches curated Maharashtra & central schemes (Widow Pension, Senior Citizen Pension, PM-KISAN, Namo Shetkari, Ladki Bahin, MJPJAY Health, etc.) with "Potential Eligibility, Not Guaranteed" disclaimers.
- **Government Notice Scanner:** Explains uploaded notice images (or the built-in sample pension rejection notice) in 3 simple sentences with deadlines and action steps.
- **My Services Dashboard:** Persists saved schemes and document checklists locally in the browser.

---

### 🛠 Tech Stack Used

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite 4, Tailwind CSS, Lucide Icons, Web Speech API (STT & TTS) |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, Uvicorn, Pillow, uv |
| **AI / NLU (Optional)** | Google Gemini (gemini-3.8-flash) via google-genai for conversational replies, NLU profile extraction fallback, and Vision notice reading — with full deterministic fallback when no API key is set |
| **Containerization** | Docker & Docker Compose (Nginx for frontend, Uvicorn for backend) |

---

### 🚀 Docker Setup & Run Commands

OneBridge starts cleanly with **no `.env` file and no secret API keys required** (when `GEMINI_API_KEY` is not set, all features automatically use deterministic rule-based extraction, matching, and demo notice explanations).

### 1. Start with Docker Compose (Zero-Config)

```bash
git clone https://github.com/Aayushi10/OneBridge.git
cd OneBridge
docker compose up --build
```

Once running:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000
- **API Docs (Swagger):** http://localhost:8000/docs
- **Health Check:** http://localhost:8000/health

To stop:
```bash
docker compose down
```

### 2. Optional: Enable Live Gemini AI Responses

1. Copy the example environment file:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Set `GEMINI_API_KEY` in `backend/.env` (never commit `.env` to Git).
3. Restart the containers:
   ```bash
   docker compose up --build
   ```

### 🔑 Environment Variables (`backend/.env.example`)

| Variable | Default | Description |
|---|---|---|
| `APP_ENV` | `development` | Runtime environment |
| `APP_HOST` | `0.0.0.0` | Backend bind host |
| `APP_PORT` | `8000` | Backend bind port |
| `APP_RELOAD` | `true` | Auto-reload for local dev |
| `SECRET_KEY` | `change-me-in-production` | Application secret placeholder |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `SESSION_TTL_SECONDS` | `3600` | In-memory session TTL |
| `GEMINI_API_KEY` | *(empty)* | Optional Google Gemini API key |
| `LOG_LEVEL` | `INFO` | Logging verbosity |

(Tip: Voice input/output uses the browser's Web Speech API. Open http://localhost:5173 in **Google Chrome** or **Microsoft Edge** for the best microphone experience.)

---

### 🤠 Team - `BlackBox`

- **Aayushi Gupta** ([@Aayushi10](https://github.com/Aayushi10))
- **Joy Almeida** ([@j0sal](https://github.com/j0sal))
