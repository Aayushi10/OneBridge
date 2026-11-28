/**
 * OneBridge API client — connects the React frontend to the FastAPI backend.
 *
 * Base URL is read from the Vite env variable VITE_API_BASE_URL (set in .env.local).
 * Fallback: http://localhost:8000
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

/** Generic JSON fetch helper */
async function apiFetch(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Health ────────────────────────────────────────────────────────────────────

export async function checkHealth() {
  return apiFetch('/health');
}

// ── Chat ──────────────────────────────────────────────────────────────────────

/**
 * Send a conversation turn to the backend.
 *
 * @param {object} params
 * @param {string} params.sessionId - Unique session string
 * @param {string} params.transcript - The user's speech/text
 * @param {'hi'|'en'} params.language
 * @param {object|null} params.profileOverrides - Optional profile override fields
 * @returns {Promise<ChatResponse>}
 */
export async function sendChat({ sessionId, transcript, language = 'hi', profileOverrides = null }) {
  return apiFetch('/api/chat', {
    method: 'POST',
    body: JSON.stringify({
      session_id: sessionId,
      transcript,
      language,
      profile_overrides: profileOverrides,
    }),
  });
}

// ── Schemes ───────────────────────────────────────────────────────────────────

/**
 * Fetch the list of Maharashtra schemes.
 *
 * @param {object} [opts]
 * @param {string} [opts.category] - Filter by category slug
 * @param {string} [opts.search]   - Full-text search keyword
 * @returns {Promise<SchemesResponse>}
 */
export async function fetchSchemes({ category, search } = {}) {
  const params = new URLSearchParams();
  if (category && category !== 'all') params.set('category', category);
  if (search) params.set('search', search);
  const qs = params.toString();
  return apiFetch(`/api/schemes${qs ? `?${qs}` : ''}`);
}

// ── Notice Scanner ────────────────────────────────────────────────────────────

/**
 * Explain a sample notice by id.
 *
 * @param {'pension_rejection'} sampleId
 * @param {'hi'|'en'} language
 */
export async function explainSampleNotice(sampleId, language = 'hi') {
  return apiFetch('/api/notice/explain', {
    method: 'POST',
    body: JSON.stringify({ sample_id: sampleId, language }),
  });
}

/**
 * Upload a notice image for analysis.
 *
 * @param {File} file  - Image file object from an <input type="file">
 * @param {'hi'|'en'} language
 */
export async function explainUploadedNotice(file, language = 'hi') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', language);

  const url = `${BASE_URL}/api/notice/explain`;
  const res = await fetch(url, { method: 'POST', body: formData });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}
