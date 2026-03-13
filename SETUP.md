# ChatWave — Setup Guide

> Complete local development setup. Estimated time: **15–20 minutes.**

---

## 📋 Prerequisites

Ensure the following are installed before continuing:

- **Python 3.11+** — `python --version`
- **Node.js 18+** — `node --version`
- **npm 9+** — `npm --version`
- **PostgreSQL 15+** — `psql --version`
- **Tesseract OCR 5+** — `tesseract --version` *(required for image files and scanned PDFs)*

---

## Step 1 — Install OS Dependencies

### Tesseract OCR

Tesseract is a system-level binary required for OCR. `pytesseract` is only a Python wrapper — the binary must be installed separately.

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get update && sudo apt-get install tesseract-ocr
```

**macOS:**
```bash
brew install tesseract
```

**Windows:**
1. Download the installer from: https://github.com/UB-Mannheim/tesseract/wiki
2. Run the installer (default path: `C:\Program Files\Tesseract-OCR`)
3. Add the install directory to your system `PATH`
4. Reopen your terminal and run `tesseract --version` to verify

> If you see `command not found` or `not recognized`, the PATH was not set correctly.

### PostgreSQL

After installing PostgreSQL, create the application database:

```bash
psql -U postgres
```
```sql
CREATE DATABASE chatwave_db;
\q
```

---

## Step 2 — Get API Keys

### 🤖 Google Gemini API Key *(Required)*

1. Go to [https://aistudio.google.com](https://aistudio.google.com)
2. Click **Get API Key** → **Create API key**
3. Copy the key — paste it as `GEMINI_API_KEY` in `backend/.env`

The key must have access to `models/gemini-embedding-001` and at least one of the `gemini-2.x-flash` chat models.

### 📅 Google Calendar OAuth *(Optional)*

Only needed if you want the Google Calendar event sync to work. The app functions fully without it.

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Create a project → Enable the **Google Calendar API**
3. Go to **Credentials → Create → OAuth 2.0 Client ID**
4. Application type: **Web application**
5. Add authorized redirect URI: `http://localhost:8000/calendar/callback`
6. Copy **Client ID** and **Client Secret** into `backend/.env`

---

## ⚙️ Environment Variables

### `backend/.env`

Copy the example file first:
```bash
cp backend/.env.example backend/.env
```

| Variable | Required | Purpose | Example Value |
|---|---|---|---|
| `DATABASE_URL` | ✅ Yes | PostgreSQL connection string | `postgresql://postgres:pass@localhost:5432/chatwave_db` |
| `SECRET_KEY` | ✅ Yes | JWT signing secret (≥32 chars) | `your-random-secret-key-here` |
| `GEMINI_API_KEY` | ✅ Yes | Google Gemini API access | `AIzaSy...` |
| `ALGORITHM` | No | JWT algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | Token lifetime (default: 7 days) | `10080` |
| `GOOGLE_CLIENT_ID` | No | Google OAuth — Calendar only | `123456-abc.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | No | Google OAuth — Calendar only | `GOCSPX-...` |
| `CHROMA_DB_PATH` | No | ChromaDB storage directory | `./chroma_db` |
| `UPLOAD_DIR` | No | Uploaded file directory | `./uploads` |
| `MAX_FILE_SIZE_MB` | No | Max upload size in MB | `50` |
| `CHUNK_SIZE` | No | Words per embedding chunk | `200` |
| `CHUNK_OVERLAP` | No | Overlapping words between chunks | `50` |
| `TOP_K_RESULTS` | No | Vector search result count | `5` |
| `BACKEND_URL` | No | Self-reference URL for OAuth redirect | `http://localhost:8000` |
| `FRONTEND_URL` | No | Frontend URL for post-OAuth redirect | `http://localhost:5173` |

### `frontend/.env`

```bash
cp frontend/.env.example frontend/.env
```

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL for REST API calls | `http://localhost:8000` |
| `VITE_WS_URL` | WebSocket base URL for chat | `ws://localhost:8000` |

---

## 🐳 Backend Setup

**1. Create and activate a virtual environment:**

```bash
cd backend
python -m venv venv
```

```bash
# Linux / macOS
source venv/bin/activate

# Windows
venv\Scripts\activate
```

**2. Install Python dependencies:**

```bash
pip install -r requirements.txt
```

**3. Configure your environment:**

```bash
cp .env.example .env
# Open .env and fill in DATABASE_URL, SECRET_KEY, and GEMINI_API_KEY at minimum
```

**4. Start the backend server:**

```bash
uvicorn main:app --reload --port 8000
```

On first startup the server will automatically:
- Create `./uploads/` and `./chroma_db/` directories
- Create all database tables (`users`, `documents`, `announcements`, `chat_logs`, `calendar_events`, `user_google_tokens`)
- Seed three test accounts (see below)
- Test the Gemini embedding and print the result:

```
[STARTUP] ✅ Gemini embedding works. Active model: models/gemini-embedding-001
```

---

## 💻 Frontend Setup

**1. Install dependencies:**

```bash
cd frontend
npm install
```

**2. Configure environment:**

```bash
cp .env.example .env
# Confirm VITE_API_BASE_URL=http://localhost:8000
```

**3. Start the development server:**

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## 🧪 Default Credentials

Three test accounts are automatically seeded into the database on every startup. No manual registration needed.

| Role    | College ID | Password     |
|---------|------------|--------------|
| Student | `STU001`   | `student123` |
| Faculty | `FAC001`   | `faculty123` |
| Admin   | `ADM001`   | `admin123`   |

---

## ✅ Verification Checklist

Run through this after setup to confirm everything is working:

**Backend health:**
```bash
curl http://localhost:8000/health
# Expected: {"status":"ChatWave is running","version":"1.0.0"}
```

**Gemini embedding:** Check the terminal on startup for `[STARTUP] ✅ Gemini embedding works`.

**Full pipeline test:**
1. Log in as Faculty (`FAC001` / `faculty123`)
2. Upload any PDF — watch the document status change to ✅ Completed
3. Log out → log in as Student (`STU001` / `student123`)
4. Ask a question about the uploaded content
5. Confirm the answer includes a `📌 Source:` citation

---

## 🔧 Common Errors

| Error | Cause | Fix |
|---|---|---|
| `TesseractNotFoundError` | Tesseract binary not on PATH | Follow Step 1 |
| `connection refused` (Postgres) | PostgreSQL not running or wrong credentials | Start the service; check `DATABASE_URL` |
| `[STARTUP] ❌ Gemini embedding failed` | Wrong or revoked API key | Update `GEMINI_API_KEY` in `backend/.env` |
| `RESOURCE_EXHAUSTED` in terminal | Gemini free-tier quota exhausted | The system retries other models automatically; wait for quota reset if all fail |
| CORS error in browser | Frontend URL not in CORS allowed list | Add your URL to `allow_origins` in `backend/main.py` |
| WebSocket connection failed | Backend not running or wrong `VITE_WS_URL` | Confirm backend is on port 8000; check `frontend/.env` |
| Document stuck at "Processing..." | Embedding or extraction failed | Check terminal for `[ERROR]` lines |
