"""
Upload router.
Handles document file uploads with background processing
and text announcement posting with immediate embedding.
"""

import os
import uuid
from datetime import datetime

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException,
    BackgroundTasks,
)
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import update

from core.database import get_db, AsyncSessionLocal
from core.security import get_current_user
from core.config import settings
from models.database_models import Document, Announcement
from services.ingestion_service import IngestionService
from services.embedding_service import EmbeddingService

router = APIRouter(prefix="/upload", tags=["Upload"])
ingestion = IngestionService()
embedding = EmbeddingService()

# only these file types are allowed, reject anything else
ALLOWED_EXTENSIONS = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "word",
    "application/msword": "word",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "excel",
    "application/vnd.ms-excel": "excel",
    "image/jpeg": "image",
    "image/png": "image",
    "image/jpg": "image",
}


async def process_document_background(
    document_id: str,
    file_path: str,
    file_type: str,
    source_name: str,
    college_name: str,
    department: str,
    scope: str,
):
    """
    Background task to extract text, chunk it, embed it, and store in ChromaDB.
    Uses its own database session since background tasks run outside the request lifecycle.

    Args:
        document_id: UUID of the document record.
        file_path: Path to the uploaded file on disk.
        file_type: Type of file ('pdf', 'word', 'excel', 'image').
        source_name: Human-readable source name for citations.
        college_name: College this document belongs to.
        department: Department or 'college_wide'.
        scope: Visibility scope.
    """
    async with AsyncSessionLocal() as db:
        try:
            # Extract text
            from fastapi.concurrency import run_in_threadpool
            text = await run_in_threadpool(
                ingestion.extract_text, file_path, file_type
            )
            if not text.strip():
                raise ValueError("No text could be extracted from this file")

            # Chunk text
            chunks = await run_in_threadpool(
                ingestion.chunk_text, text,
                settings.CHUNK_SIZE, settings.CHUNK_OVERLAP
            )

            # Embed and store
            await run_in_threadpool(
                embedding.embed_and_store,
                chunks=chunks,
                source_name=source_name,
                source_type=file_type,
                college_name=college_name,
                department=department,
                scope=scope,
                document_id=document_id,
            )

            # Update status to completed
            await db.execute(
                update(Document)
                .where(Document.id == document_id)
                .values(
                    processing_status="completed",
                    processed_at=datetime.utcnow(),
                )
            )
            await db.commit()

        except Exception as e:
            print(f"[ERROR] Document processing failed for {document_id}: {str(e)}")
            print(f"[ERROR] File: {file_path}, Type: {file_type}")
            try:
                async with AsyncSessionLocal() as db:
                    await db.execute(
                        update(Document)
                        .where(Document.id == document_id)
                        .values(
                            processing_status="failed",
                            error_message=str(e),
                        )
                    )
                    await db.commit()
            except Exception as db_error:
                print(f"[ERROR] Could not update document status: {str(db_error)}")


@router.post("/document")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    scope: str = Form(...),
    department: str = Form(None),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Upload a document file for processing and embedding.

    The file is saved to disk immediately, and text extraction + embedding
    happens in a background task so the response is not blocked.

    Args:
        file: The uploaded file.
        scope: 'college_wide' or 'department'.
        department: Target department (uses user's department if not specified).
        current_user: Authenticated user from JWT token.
        db: Database session.

    Returns:
        Upload confirmation with document_id and processing status.

    Raises:
        HTTPException 403: If user is a student.
        HTTPException 400: If file type or size is invalid.
    """
    # Only faculty and admin can upload
    if current_user["role"] == "student":
        raise HTTPException(
            status_code=403, detail="Students cannot upload documents"
        )

    # Validate file type
    if file.content_type not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    # reject files bigger than the limit set in env
    content = await file.read()
    file_size_mb = len(content) / (1024 * 1024)
    if file_size_mb > settings.MAX_FILE_SIZE_MB:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum {settings.MAX_FILE_SIZE_MB}MB allowed",
        )

    # Save file to disk
    doc_id = str(uuid.uuid4())
    file_type = ALLOWED_EXTENSIONS[file.content_type]
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(settings.UPLOAD_DIR, f"{doc_id}_{file.filename}")

    with open(file_path, "wb") as f:
        f.write(content)

    # Determine department
    dept = department or current_user.get("department", "")

    college_name = current_user["college_name"]

    from sqlalchemy import select, update as sql_update

    # Check if document with same filename already
    # exists for this college
    existing_result = await db.execute(
        select(Document).where(
            Document.college_name == college_name,
            Document.file_name == file.filename,
            Document.processing_status == "completed"
        )
    )
    old_doc = existing_result.scalar_one_or_none()

    if old_doc:
        # Remove old chunks from ChromaDB
        await run_in_threadpool(
            embedding.delete_document_chunks,
            str(old_doc.id),
            college_name
        )
        # Mark old document as superseded in database
        await db.execute(
            sql_update(Document)
            .where(Document.id == old_doc.id)
            .values(processing_status="superseded")
        )
        await db.commit()

    # Save metadata to database
    doc = Document(
        id=doc_id,
        uploaded_by=current_user["id"],
        file_name=file.filename,
        file_type=file_type,
        file_path=file_path,
        scope=scope,
        department=dept if scope == "department" else None,
        college_name=current_user["college_name"],
        processing_status="processing",
    )
    db.add(doc)
    await db.commit()

    # TODO: send email notification when document processing fails
    # process in background so user doesnt have to wait
    background_tasks.add_task(
        process_document_background,
        doc_id,
        file_path,
        file_type,
        file.filename,
        current_user["college_name"],
        dept or "college_wide",
        scope,
    )

    return {
        "message": "File uploaded successfully. Processing in background.",
        "document_id": doc_id,
        "status": "processing",
    }


async def embed_announcement_background(
    ann_id: str,
    content: str,
    source_name: str,
    college_name: str,
    department: str,
    scope: str,
):
    """
    Embeds announcement text into ChromaDB in the background.
    If this fails, the announcement is still visible in the feed
    (saved in PostgreSQL) but won't be searchable by the bot yet.
    Failure is logged but does not affect the user response.
    """
    try:
        from fastapi.concurrency import run_in_threadpool
        chunks = ingestion.chunk_text(content, settings.CHUNK_SIZE, settings.CHUNK_OVERLAP)
        await run_in_threadpool(
            embedding.embed_and_store,
            chunks=chunks,
            source_name=source_name,
            source_type="announcement",
            college_name=college_name,
            department=department,
            scope=scope,
            document_id=ann_id,
        )
    except Exception as e:
        # Embedding failed — announcement is saved in DB but not searchable by bot
        # This is acceptable — the feed still works
        print(f"Warning: Failed to embed announcement {ann_id}: {str(e)}")


@router.post("/announcement")
async def post_announcement(
    background_tasks: BackgroundTasks,
    content: str = Form(...),
    scope: str = Form(...),
    department: str = Form(None),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Post a text announcement and immediately embed it in ChromaDB.

    Args:
        content: The announcement text.
        scope: 'college_wide' or 'department'.
        department: Target department (uses user's department if not specified).
        current_user: Authenticated user from JWT token.
        db: Database session.

    Returns:
        Success message with announcement_id.

    Raises:
        HTTPException 403: If user is a student.
    """
    # Only faculty and admin can post
    if current_user["role"] == "student":
        raise HTTPException(
            status_code=403, detail="Students cannot post announcements"
        )

    dept = department or current_user.get("department", "")

    # Save to PostgreSQL
    announcement = Announcement(
        posted_by=current_user["id"],
        content=content,
        scope=scope,
        department=dept if scope == "department" else None,
        college_name=current_user["college_name"],
    )
    db.add(announcement)
    await db.commit()
    await db.refresh(announcement)

    ann_id = str(announcement.id)
    college_name = current_user["college_name"]
    source_name = (
        f"Announcement by {current_user['name']} — "
        f"{datetime.utcnow().strftime('%B %d, %Y')}"
    )

    # Move embedding to background task to avoid blocking and crashing the request
    background_tasks.add_task(
        embed_announcement_background,
        ann_id,
        content,
        source_name,
        college_name,
        dept or "college_wide",
        scope,
    )

    return {"message": "Announcement posted successfully", "announcement_id": ann_id}


@router.get("/document/{document_id}/status")
async def get_document_status(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Return current processing status of an uploaded document."""
    from sqlalchemy import select
    result = await db.execute(
        select(Document).where(Document.id == document_id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "document_id": document_id,
        "file_name": doc.file_name,
        "processing_status": doc.processing_status,
        "error_message": doc.error_message,
        "uploaded_at": doc.uploaded_at,
        "processed_at": doc.processed_at,
    }


@router.delete("/announcement/{announcement_id}")
async def delete_announcement(
    announcement_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Deletes an announcement by ID.
    Only the original poster or an admin can delete.
    Also removes ChromaDB chunks for this announcement.
    """
    from sqlalchemy import select, delete as sql_delete

    result = await db.execute(
        select(Announcement).where(Announcement.id == announcement_id)
    )
    announcement = result.scalar_one_or_none()

    if not announcement:
        raise HTTPException(status_code=404, detail="Announcement not found")

    if (
        str(announcement.posted_by) != current_user["id"]
        and current_user["role"] != "admin"
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own announcements",
        )

    try:
        embedding.delete_document_chunks(
            announcement_id,
            announcement.college_name,
        )
    except Exception as e:
        print(f"Warning: Could not remove ChromaDB chunks: {str(e)}")

    await db.execute(
        sql_delete(Announcement).where(Announcement.id == announcement_id)
    )
    await db.commit()

    return {"message": "Announcement deleted successfully"}


@router.get("/debug/chroma-count")
async def debug_chroma_count(
    current_user: dict = Depends(get_current_user),
):
    """
    Returns chunk count stored in ChromaDB for the current user's college.
    Use this to verify embedding is working after uploading a document.
    """
    try:
        collection = embedding.get_or_create_collection(
            current_user["college_name"]
        )
        count = collection.count()
        return {
            "college_name": current_user["college_name"],
            "total_chunks_in_chromadb": count,
            "message": "If this is 0, embedding has not worked yet.",
        }
    except Exception as e:
        return {
            "college_name": current_user["college_name"],
            "total_chunks_in_chromadb": 0,
            "error": str(e),
        }


@router.get("/documents")
async def get_my_documents(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Returns all documents uploaded by the current user.
    Admin sees all documents for their college.
    """
    from sqlalchemy import select as sql_select
    if current_user["role"] == "admin":
        query = (
            sql_select(Document)
            .where(Document.college_name == current_user["college_name"])
            .order_by(Document.uploaded_at.desc())
        )
    else:
        query = (
            sql_select(Document)
            .where(Document.uploaded_by == current_user["id"])
            .order_by(Document.uploaded_at.desc())
        )

    result = await db.execute(query)
    documents = result.scalars().all()

    return [
        {
            "id": str(doc.id),
            "file_name": doc.file_name,
            "file_type": doc.file_type,
            "scope": doc.scope,
            "department": doc.department,
            "processing_status": doc.processing_status,
            "error_message": doc.error_message,
            "uploaded_at": doc.uploaded_at,
        }
        for doc in documents
    ]


@router.delete("/document/{document_id}")
async def delete_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Deletes an uploaded document by ID.
    Removes the file from disk, chunks from ChromaDB,
    and the record from PostgreSQL.
    Only the uploader or admin can delete.
    """
    import os as _os
    from sqlalchemy import select as sql_select, delete as sql_delete

    result = await db.execute(
        sql_select(Document).where(Document.id == document_id)
    )
    document = result.scalar_one_or_none()

    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    if (
        str(document.uploaded_by) != current_user["id"]
        and current_user["role"] != "admin"
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own documents",
        )

    # Step 1 — Remove ChromaDB chunks
    try:
        embedding.delete_document_chunks(document_id, document.college_name)
        print(f"[DELETE] Removed ChromaDB chunks for document {document_id}")
    except Exception as e:
        print(f"[DELETE] Warning: Could not remove ChromaDB chunks: {str(e)}")

    # Step 2 — Remove file from disk
    try:
        if _os.path.exists(document.file_path):
            _os.remove(document.file_path)
            print(f"[DELETE] Removed file from disk: {document.file_path}")
    except Exception as e:
        print(f"[DELETE] Warning: Could not remove file from disk: {str(e)}")

    # Step 3 — Remove database record
    await db.execute(
        sql_delete(Document).where(Document.id == document_id)
    )
    await db.commit()

    return {"message": "Document deleted successfully", "document_id": document_id}
