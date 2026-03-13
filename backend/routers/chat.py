"""
Chat router.
WebSocket endpoint for real-time conversational AI interaction.
Also provides a REST endpoint for chat history retrieval.
"""

import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db, AsyncSessionLocal
from core.security import get_current_user, decode_token
from models.database_models import ChatLog
from services.gemini_service import GeminiService

router = APIRouter(prefix="/chat", tags=["Chat"])
gemini_service = GeminiService()


@router.websocket("/ws/{user_id}/{college_name}")
async def chat_websocket(
    websocket: WebSocket,
    user_id: str,
    college_name: str,
):
    """
    WebSocket endpoint for real-time chat with the RAG bot.

    Connection URL: ws://host/chat/ws/{user_id}/{college_name}

    Message format (client → server):
        {"question": "When is the exam?"}

    Response format (server → client):
        Typing indicator: {"type": "typing", "status": true}
        Answer: {"type": "answer", "answer": "...", "sources": [...], "detected_date": ..., "date_event": ...}
        Error: {"type": "error", "message": "..."}

    Args:
        websocket: The WebSocket connection.
        user_id: UUID of the connected user.
        college_name: College name for data isolation.
    """
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            try:
                message = json.loads(data)
            except json.JSONDecodeError:
                await websocket.send_text(
                    json.dumps({"type": "error", "message": "Invalid message format"})
                )
                continue

            question = message.get("question", "").strip()

            if not question:
                await websocket.send_text(
                    json.dumps({"type": "error", "message": "Empty question"})
                )
                continue

            # Send typing indicator
            await websocket.send_text(
                json.dumps({"type": "typing", "status": True})
            )

            # Get answer from RAG pipeline
            result = gemini_service.generate_answer(
                question=question, college_name=college_name
            )

            # Save to chat log using a fresh session
            async with AsyncSessionLocal() as db:
                log = ChatLog(
                    user_id=user_id,
                    question=question,
                    answer=result["answer"],
                    source_reference=json.dumps(result["sources"]),
                    college_name=college_name,
                )
                db.add(log)
                await db.commit()

            # Send response
            await websocket.send_text(
                json.dumps(
                    {
                        "type": "answer",
                        "answer": result["answer"],
                        "sources": result["sources"],
                        "detected_date": result["detected_date"],
                        "date_event": result["date_event"],
                        "typing": False,
                    }
                )
            )

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_text(
                json.dumps(
                    {
                        "type": "error",
                        "message": "Something went wrong. Please try again.",
                    }
                )
            )
        except Exception:
            pass


@router.get("/history")
async def get_chat_history(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieve recent chat history for the authenticated user.

    Args:
        current_user: Authenticated user from JWT token.
        db: Database session.

    Returns:
        List of recent chat Q&A pairs (last 50).
    """
    result = await db.execute(
        select(ChatLog)
        .where(ChatLog.user_id == current_user["id"])
        .order_by(ChatLog.created_at.desc())
        .limit(50)
    )
    logs = result.scalars().all()

    return [
        {
            "id": str(log.id),
            "question": log.question,
            "answer": log.answer,
            "sources": json.loads(log.source_reference) if log.source_reference else [],
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in reversed(logs)
    ]
