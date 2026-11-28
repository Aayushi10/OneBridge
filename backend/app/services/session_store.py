"""In-memory session store for conversation history and citizen profiles."""
from __future__ import annotations

import time
from dataclasses import dataclass, field
from threading import Lock
from typing import Any, Dict, List


@dataclass
class SessionState:
    session_id: str
    language: str = "hi"
    extracted_profile: Dict[str, str] = field(default_factory=dict)
    confirmed_profile: Dict[str, str] = field(default_factory=dict)
    awaiting_confirmation: bool = False
    history: List[Dict[str, Any]] = field(default_factory=list)
    updated_at: float = field(default_factory=time.time)


class SessionStore:
    """Thread-safe in-memory session store with TTL cleanup.

    Preserves confirmed_profile across turns and never discards it on errors.
    """

    def __init__(self, ttl_seconds: int = 3600) -> None:
        self._sessions: Dict[str, SessionState] = {}
        self._lock = Lock()
        self._ttl_seconds = ttl_seconds

    def get_or_create(self, session_id: str, language: str = "hi") -> SessionState:
        with self._lock:
            self._evict_expired()
            if session_id not in self._sessions:
                self._sessions[session_id] = SessionState(
                    session_id=session_id,
                    language=language,
                )
            session = self._sessions[session_id]
            session.language = language
            session.updated_at = time.time()
            return session

    def get(self, session_id: str) -> SessionState | None:
        with self._lock:
            self._evict_expired()
            return self._sessions.get(session_id)

    def _evict_expired(self) -> None:
        now = time.time()
        expired = [
            sid
            for sid, st in self._sessions.items()
            if now - st.updated_at > self._ttl_seconds
        ]
        for sid in expired:
            del self._sessions[sid]


_store_instance: SessionStore | None = None


def get_session_store(ttl_seconds: int = 3600) -> SessionStore:
    global _store_instance
    if _store_instance is None:
        _store_instance = SessionStore(ttl_seconds=ttl_seconds)
    return _store_instance
