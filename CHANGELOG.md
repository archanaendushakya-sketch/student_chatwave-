# Changelog

All notable changes to ChatWave are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## [Unreleased] — 2026-03-06

### Added
- Role-specific login pages (`/login/student`, `/login/faculty`, `/login/admin`) and a `RoleSelect` landing page replacing the single shared login route
- `ProtectedRoute` component that redirects unauthenticated users to `/` and wrong-role users to their own dashboard
- `core/seed.py` — auto-seeds three test accounts (STU001, FAC001, ADM001) into the database on every server startup
- `GET /upload/documents` — lists documents uploaded by the current user; Admin sees all college documents
- `DELETE /upload/document/{id}` — removes file from disk, all ChromaDB chunks, and the PostgreSQL record; restricted to uploader or Admin
- `DELETE /upload/announcement/{id}` — removes announcement from PostgreSQL and its ChromaDB chunks; restricted to original poster or Admin
- `GET /upload/document/{id}/status` — returns current `processing_status`, `error_message`, and timestamps for a document
- `GET /announcements/my-posts` — returns all announcements posted by the authenticated user
- `GET /upload/debug/chroma-count` — returns chunk count in ChromaDB for the current user's college (development utility)
- `DocumentList` frontend component showing uploaded documents with color-coded processing status, error messages, and two-step delete confirmation
- Chat model fallback chain — if the primary model returns a quota error, the system automatically retries `gemini-2.5-pro`, `gemini-2.0-flash`, `gemini-2.0-flash-lite`, and `gemini-flash-latest` in sequence
- Per-request token estimate printed to terminal before every Gemini call
- Startup embedding verification — prints active model name or error on server start

### Changed
- **Embedding model**: `models/text-embedding-004` → `models/gemini-embedding-001` (the only model available on free-tier API keys)
- **Chat model**: `gemini-1.5-flash` → `gemini-2.0-flash` with full fallback chain
- **Gemini SDK**: Migrated `gemini_service.py` from deprecated `google.generativeai.GenerativeModel` to the new `google.genai.Client` API
- **Chunk size**: Reduced from 500 words → 200 words; overlap from 100 → 50 words (reduces tokens per request ~60%)
- **Context top-K**: Hardcoded to 3 chunks in chat (down from `TOP_K_RESULTS=5`); each chunk trimmed to 300 words before prompt injection
- **System prompt**: Shortened from ~450 tokens to ~100 tokens — all rules preserved, verbose repetition removed
- **Announcements API response**: Both `/announcements/` and `/announcements/my-posts` now include `"posted_by": str(ann.posted_by)` in every response object
- **Embedding method**: `EmbeddingService._embed_with_fallback()` renamed to `EmbeddingService.get_embedding()`; all callers updated
- **Announcement embedding**: Moved from synchronous to `BackgroundTask` — announcement is saved to PostgreSQL and API response returned immediately
- Removed `import google.generativeai as genai` from `retrieval_service.py`

### Fixed
- Faculty delete button never appearing — root cause was `posted_by` field missing from the announcements API response combined with a UUID/string type mismatch in the frontend comparison
- Student chat returning a generic error — root cause was the deprecated `google.generativeai` SDK raising exceptions on the free-tier key; fixed by migrating to `google.genai.Client`
- Gemini quota exhaustion crashing the chat session — fixed by the model fallback chain
- `FutureWarning: google.generativeai` printed to terminal on every request — fixed by removing the deprecated import from `retrieval_service.py`
- Vite/PostCSS build failure (`@import must precede all statements`) — fixed by moving Google Fonts `@import url(...)` before all other CSS imports in `index.css`

---

## [1.1.0] — Expert Review Fixes

### Added
- `user_google_tokens` table for persistent Google OAuth token storage
- Google Calendar Settings modal in the Student dashboard
- `SETUP.md` with OS-level Tesseract and PostgreSQL installation instructions
- Runtime `RuntimeWarning` in `ingestion_service.py` when the Tesseract binary is not found on the system PATH

### Changed
- `CalendarButton` now checks for a stored token before initiating OAuth; redirects to Settings if not connected
- Gemini system prompt extended with a document conflict resolution rule
- `README.md` updated with full architecture documentation and known design decisions

### Fixed
- Async/Sync conflict: wrapped all CPU-bound ingestion calls (PyMuPDF, Tesseract, openpyxl) with `run_in_threadpool` to prevent blocking the FastAPI event loop
- Google Calendar OAuth: moved from inline chat button to a dedicated Settings page; token stored in database and reused without re-authentication
- Document versioning: `upload.py` now deletes old ChromaDB chunks and resets the database record when a file with the same filename is re-uploaded

---

## [1.0.0] — Initial Build

### Added
- FastAPI backend with async PostgreSQL via SQLAlchemy + asyncpg
- React 18 frontend with dark academic theme (Vite, Vanilla CSS)
- JWT authentication (HS256, bcrypt) with role-based access control (Student / Faculty / Admin)
- Multi-format document ingestion: PDF (PyMuPDF, OCR fallback), Word (.docx with tables), Excel (.xlsx all sheets), Image (Tesseract)
- Overlapping sliding-window text chunker for embedding
- ChromaDB vector store with per-college collection isolation (cosine similarity)
- RAG pipeline: retrieval → context trimming → Gemini generation → source citation
- WebSocket real-time chat (`/chat/ws/{user_id}/{college_name}`) with typing indicator and exponential-backoff reconnection
- Announcement posting (college-wide or department-scoped) with simultaneous ChromaDB embedding
- Non-blocking background document processing via FastAPI `BackgroundTasks`
- Google Calendar integration: OAuth2 Authorization Code flow, token storage, event creation, and access token refresh
- Date detection via regex in bot answers with one-click calendar event creation
- `GET /chat/history` REST endpoint returning the last 50 interactions for a user
- Chat Q&A persisted to `chat_logs` table after every WebSocket response
