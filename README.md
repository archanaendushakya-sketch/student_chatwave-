# ChatWave

> **Intelligent Real-Time Conversational Bot for College Communication**

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?style=flat-square&logo=fastapi)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?style=flat-square&logo=postgresql)
![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python)
![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_Store-FF6B35?style=flat-square)
![Gemini](https://img.shields.io/badge/Gemini-2.x-4285F4?style=flat-square&logo=google)

---

## 📖 Overview

ChatWave is a college-wide AI communication platform where faculty upload documents and post announcements in one central place, and students instantly query that information through a conversational bot — grounded exclusively in the college's own verified data with zero hallucination.

Indian colleges communicate entirely through WhatsApp groups. Critical announcements get buried under hundreds of unread messages; students miss deadlines; faculty repeat themselves constantly. ChatWave replaces that chaos with a single intelligent, searchable platform where every answer comes with a cited source.

---

## ✨ Key Features

- **Multi-format document ingestion** — Upload PDF (with per-page OCR fallback for scanned pages), Word (.docx including tables), Excel (.xlsx across all sheets), and image files. Processing runs as a background task so uploads return immediately.
- **Zero-hallucination RAG pipeline** — The bot answers only from retrieved ChromaDB chunks. If no relevant content exists, it says so explicitly rather than guessing.
- **Source citation on every answer** — Every bot response ends with `📌 Source: [document name] — [date]`.
- **Real-time WebSocket chat** — Live typing indicator, message streaming, and automatic reconnection with exponential backoff (up to 5 attempts).
- **Role-based access control** — Separate login pages and enforced permissions for Student, Faculty, and Admin roles.
- **Google Calendar integration** — Bot detects dates in answers and offers one-click event creation. Users connect their Google account once via OAuth2; the token is stored and reused silently.
- **Department-scoped announcements** — Faculty can post college-wide or department-only announcements; the RAG pipeline searches them alongside documents.
- **Chat model fallback chain** — Automatically retries `gemini-2.5-flash → gemini-2.5-pro → gemini-2.0-flash → gemini-2.0-flash-lite` if a quota error is hit.
- **College data isolation** — Every college's data is stored in a separate ChromaDB collection. No data crosses college boundaries.

---

## 🛠️ Tech Stack

**Frontend**
- React 18 + Vite 7 + Vanilla CSS

**Backend**
- FastAPI (Python 3.11+), Uvicorn
- SQLAlchemy (async) + asyncpg

**Database & AI**
- PostgreSQL 15+ (users, documents, announcements, chat logs, calendar)
- ChromaDB (local persistent — per-college vector collections)
- Google Gemini `models/gemini-embedding-001` (embeddings)
- Google Gemini `gemini-2.5-flash` + fallback chain (chat generation)

**Infrastructure & Processing**
- PyMuPDF (`fitz`) — PDF text extraction
- python-docx — Word document extraction (paragraphs + tables)
- openpyxl — Excel extraction (all sheets)
- pytesseract + Tesseract OCR — scanned PDFs and image files
- jose + passlib/bcrypt — JWT + password hashing
- httpx — Google Calendar OAuth token exchange

---

## 🏗️ Architecture

<details>
<summary>View System Architecture</summary>

**High-level overview**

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
  (6 tables)  (per-college    (embeddings
               isolated        + chat)
               collections)
```

**RAG Pipeline (faculty upload → student answer)**

```
Faculty uploads PDF
      │
POST /upload/document
  ├── Validates MIME type + file size
  ├── Saves file to ./uploads/{uuid}_{filename}
  ├── Inserts Document row (status=pending)
  └── Queues background task ──────────────────────────┐
                                                        │
                                          process_document_background()
                                            │
                                        run_in_threadpool(extract_text)
                                            │  PyMuPDF / docx / openpyxl
                                            │  pytesseract (OCR fallback)
                                            │
                                        run_in_threadpool(chunk_text)
                                            │  200 words, 50-word overlap
                                            │
                                        run_in_threadpool(embed_and_store)
                                            │  genai.embed_content()
                                            │  → chromadb.collection.add()
                                            │
                                        Document.status = "completed"

Student asks question via WebSocket
      │
{"question": "When is the exam?"}
      │
  retrieval_service.search(query, college_name, top_k=3)
    └── embed query → cosine search in college ChromaDB collection
      │
  gemini_service.generate_answer()
    ├── Build context (chunks trimmed to 300 words)
    ├── Try chat model fallback chain
    ├── Extract DATE_DETECTED regex if present
    └── Return {answer, sources, detected_date, date_event}
      │
  Save ChatLog to PostgreSQL
      │
{"type":"answer", "answer":..., "sources":..., ...}
```

</details>

---

## 👥 User Roles

| Role    | Post Announcements | Upload Documents | See All College Docs | Manage Users |
|---------|--------------------|-----------------|----------------------|--------------|
| Student | ✗                  | ✗               | ✗                    | ✗            |
| Faculty | ✓                  | ✓ (own dept)    | ✗                    | ✗            |
| Admin   | ✓                  | ✓               | ✓                    | ✓            |

---

## 🗄️ Database Tables

| Table                | Purpose                                              |
|----------------------|------------------------------------------------------|
| `users`              | All registered users with roles and college affiliation |
| `announcements`      | Text posts by faculty/admin (college-wide or dept)   |
| `documents`          | Uploaded file metadata and processing status         |
| `chat_logs`          | Every student question and bot answer                |
| `calendar_events`    | Calendar events created from bot-detected dates      |
| `user_google_tokens` | Stored Google OAuth tokens (one per user)            |

All foreign keys use `ON DELETE CASCADE`.

---

## 🚀 Quick Start

→ See **[SETUP.md](./SETUP.md)** for the complete installation guide.

**Default test credentials (auto-seeded on startup):**

| Role    | College ID | Password    |
|---------|------------|-------------|
| Student | `STU001`   | `student123` |
| Faculty | `FAC001`   | `faculty123` |
| Admin   | `ADM001`   | `admin123`   |

---

## 🔒 Security

- Passwords hashed with **bcrypt** (passlib)
- JWT tokens expire after **7 days** (configurable)
- Every protected endpoint validates JWT via FastAPI `Depends`
- File uploads validate **MIME type** and **size** before saving
- College data isolated by `college_name` in both PostgreSQL and ChromaDB
- All queries use **SQLAlchemy ORM** — no raw SQL anywhere
#   s t u d e n t _ c h a t w a v e -  
 #   s t u d e n t _ c h a t w a v e -  
 