"""
ChatWave API — Main Application Entry Point.
Sets up FastAPI with CORS, includes all routers, and handles startup tasks.
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import auth, chat, upload, announcements, calendar_router
from core.database import engine, Base

app = FastAPI(
    title="ChatWave API",
    description="Intelligent Real-Time Conversational Bot for College Communication",
    version="1.0.0",
)

# CORS — Allow React frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers
app.include_router(auth.router)
app.include_router(chat.router)
app.include_router(upload.router)
app.include_router(announcements.router)
app.include_router(calendar_router.router)


@app.on_event("startup")
async def startup():
    """
    Startup event handler.
    Creates required directories and database tables on first run.
    """
    os.makedirs("./uploads", exist_ok=True)
    os.makedirs("./chroma_db", exist_ok=True)
    # Create database tables if they don't exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    # Seed test users
    from core.seed import seed_test_users
    from core.database import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        await seed_test_users(db)
    # Verify Gemini embedding at startup — uses EMBEDDING_MODELS fallback list
    try:
        from services.embedding_service import EmbeddingService
        test_service = EmbeddingService()
        test_service.get_embedding("startup test", "retrieval_document")
        print(f"[STARTUP] ✅ Gemini embedding works. "
              f"Active model: {test_service._working_model}")
    except Exception as e:
        print(f"[STARTUP] ❌ Gemini embedding failed: {str(e)}")
        print("[STARTUP] Check your GEMINI_API_KEY in backend/.env")


@app.get("/health")
async def health():
    """
    Health check endpoint.

    Returns:
        Status message confirming the API is running.
    """
    return {"status": "ChatWave is running", "version": "1.0.0"}
