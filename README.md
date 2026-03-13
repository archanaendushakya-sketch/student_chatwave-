# ChatWave

> **Intelligent Real-Time Conversational Bot for College Communication**

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=flat-square&logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?style=flat-square&logo=postgresql)
![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python)
![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_Store-FF6B35?style=flat-square)
![Gemini](https://img.shields.io/badge/Gemini-2.x-4285F4?style=flat-square&logo=google)

---

## What is ChatWave?

Indian colleges run on WhatsApp. Announcements get buried. Students miss deadlines. Faculty repeat themselves. ChatWave replaces that chaos with a single intelligent platform — faculty post documents and announcements in one place, students get instant, cited answers through a conversational AI bot.

Every answer is grounded exclusively in your college's own verified data. No hallucinations. No guessing. Just facts with sources.

---

## Features

### For Students
- Ask any question in plain language and get a direct answer
- Every response includes a cited source — `📌 Source: [document] — [date]`
- Detect event dates in answers and add them to Google Calendar in one click
- Real-time chat with live typing indicator and automatic reconnection

### For Faculty & Admins
- Upload PDFs, Word docs, Excel sheets, and images — all processed automatically in the background
- Post announcements scoped to your department or the entire college
- Scanned documents? OCR handles them automatically

### Platform-wide
- Role-based access: Student, Faculty, and Admin with enforced permissions
- Per-college data isolation — no data ever crosses college boundaries
- Automatic model fallback: `gemini-2.5-flash → gemini-2.5-pro → gemini-2.0-flash → gemini-2.0-flash-lite`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 7, Vanilla CSS |
| Backend | FastAPI (Python 3.11+), Uvicorn |
| Database | PostgreSQL 15+ (SQLAlchemy async + asyncpg) |
| Vector Store | ChromaDB (local persistent, per-college collections) |
| Embeddings | Google Gemini `models/gemini-embedding-001` |
| Chat Model | Google Gemini `gemini-2.5-flash` + fallback chain |
| Document Parsing | PyMuPDF, python-docx, openpyxl, pytesseract |
| Auth | JWT (jose) + bcrypt (passlib) |
| Calendar | Google Calendar OAuth2 via httpx |

---

## Architecture

```
Browser (Student / Faculty / Admin)
              │
       React SPA (Vite)
              │
    ┌─────────┴──────────┐
    │   HTTP/REST        │  WebSocket
    │   (fetch + JWT)    │  ws://host/chat/ws/{user_id}/{college}
    └─────────┬──────────┘
              │
    ┌─────────▼──────────────────────────────────┐
    │              FastAPI Backend               │
    │                                            │
    │  /auth/*   /upload/*   /announcements/*    │
    │  /calendar/*            /chat/ws/*         │
    └──┬────────────┬──────────────┬─────────────┘
       │            │              │
  PostgreSQL     ChromaDB     Gemini API
  (6 tables)   (per-college   (embeddings
               collections)    + chat)
```

### RAG Pipeline

```
Faculty uploads a document
        │
POST /upload/document
  ├── Validate MIME type + file size
  ├── Save to ./uploads/{uuid}_{filename}
  ├── Insert Document row (status = pending)
  └── Queue background task
              │
        extract_text()
          ├── PyMuPDF for PDFs
          ├── pytesseract OCR for scanned pages
          ├── python-docx for Word (paragraphs + tables)
          └── openpyxl for Excel (all sheets)
              │
        chunk_text()
          └── 200-word chunks, 50-word overlap
              │
        embed_and_store()
          ├── genai.embed_content()
          └── chromadb.collection.add()
              │
        Document.status = "completed"

Student asks a question via WebSocket
        │
  {"question": "When is the exam?"}
        │
  Embed query → cosine search in ChromaDB (top_k = 3)
        │
  Build context (chunks trimmed to 300 words each)
        │
  Generate answer via Gemini (fallback chain if quota hit)
        │
  Extract detected dates via regex
        │
  Save ChatLog to PostgreSQL
        │
  {"type": "answer", "answer": ..., "sources": ..., "detected_date": ...}
```

---

## Database Schema

| Table | Purpose |
|---|---|
| `users` | All registered users with roles and college affiliation |
| `documents` | Uploaded file metadata and processing status |
| `announcements` | Text posts by faculty/admin (college-wide or dept-scoped) |
| `chat_logs` | Every student question and bot answer |
| `calendar_events` | Events created from bot-detected dates |
| `user_google_tokens` | Stored Google OAuth tokens (one per user) |

All foreign keys use `ON DELETE CASCADE`.

---

## User Roles

| Permission | Student | Faculty | Admin |
|---|:---:|:---:|:---:|
| Ask the bot | ✅ | ✅ | ✅ |
| Post announcements | ❌ | ✅ | ✅ |
| Upload documents | ❌ | ✅ (own dept) | ✅ |
| View all college docs | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## Quick Start

See **[SETUP.md](./SETUP.md)** for the full installation guide.

**Default test credentials (auto-seeded on first startup):**

| Role | College ID | Password |
|---|---|---|
| Student | `STU001` | `student123` |
| Faculty | `FAC001` | `faculty123` |
| Admin | `ADM001` | `admin123` |

---

## Security

- Passwords hashed with **bcrypt** via passlib
- JWT tokens with a 7-day expiry (configurable)
- Every protected endpoint validates the JWT via FastAPI `Depends`
- File uploads validated by MIME type and size before any disk write
- College data isolated by `college_name` across both PostgreSQL and ChromaDB
- All database queries use **SQLAlchemy ORM** — no raw SQL anywhere
