"""
SQLAlchemy ORM models for the ChatWave database.
Maps to PostgreSQL tables: users, announcements, documents, chat_logs, calendar_events.
"""

import uuid
from datetime import datetime, date

from sqlalchemy import String, Text, Boolean, DateTime, ForeignKey, Date
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from core.database import Base


class User(Base):
    """
    Represents a registered user (student, faculty, or admin).

    Attributes:
        id: Unique UUID primary key.
        name: Full name of the user.
        college_id: Unique college/faculty ID used for login.
        password_hash: Bcrypt-hashed password.
        role: One of 'student', 'faculty', 'admin'.
        department: Department name (nullable for college-wide roles).
        college_name: Name of the college the user belongs to.
        is_active: Whether the account is active.
        created_at: Timestamp of account creation.
    """
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    college_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    department: Mapped[str] = mapped_column(String(100), nullable=True)
    college_name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )


class Announcement(Base):
    """
    Represents a text announcement posted by faculty or admin.

    Attributes:
        id: Unique UUID primary key.
        posted_by: Foreign key to the user who posted.
        content: The announcement text content.
        scope: 'college_wide' or 'department'.
        department: Target department (null if college-wide).
        college_name: College this announcement belongs to.
        created_at: Timestamp of posting.
    """
    __tablename__ = "announcements"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    posted_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    scope: Mapped[str] = mapped_column(String(20), nullable=False)
    department: Mapped[str] = mapped_column(String(100), nullable=True)
    college_name: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )
    author: Mapped["User"] = relationship("User", foreign_keys=[posted_by])


class Document(Base):
    """
    Represents an uploaded document (PDF, Word, Excel, Image).

    Attributes:
        id: Unique UUID primary key.
        uploaded_by: Foreign key to the uploader.
        file_name: Original filename.
        file_type: One of 'pdf', 'word', 'excel', 'image'.
        file_path: Server-side path to the stored file.
        scope: 'college_wide' or 'department'.
        department: Target department (null if college-wide).
        college_name: College this document belongs to.
        processing_status: One of 'pending', 'processing', 'completed', 'failed'.
        error_message: Error details if processing failed.
        uploaded_at: Timestamp of upload.
        processed_at: Timestamp of successful processing completion.
    """
    __tablename__ = "documents"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    uploaded_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_type: Mapped[str] = mapped_column(String(20), nullable=False)
    file_path: Mapped[str] = mapped_column(Text, nullable=False)
    scope: Mapped[str] = mapped_column(String(20), nullable=False)
    department: Mapped[str] = mapped_column(String(100), nullable=True)
    college_name: Mapped[str] = mapped_column(String(100), nullable=False)
    processing_status: Mapped[str] = mapped_column(String(20), default="pending")
    error_message: Mapped[str] = mapped_column(Text, nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )
    processed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    uploader: Mapped["User"] = relationship("User", foreign_keys=[uploaded_by])


class ChatLog(Base):
    """
    Stores a record of each chat Q&A interaction.

    Attributes:
        id: Unique UUID primary key.
        user_id: Foreign key to the user who asked.
        question: The user's question text.
        answer: The bot's answer text.
        source_reference: JSON string of source citations.
        college_name: College context for this conversation.
        created_at: Timestamp of the interaction.
    """
    __tablename__ = "chat_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    question: Mapped[str] = mapped_column(Text, nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    source_reference: Mapped[str] = mapped_column(Text, nullable=True)
    college_name: Mapped[str] = mapped_column(String(100), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )


class CalendarEvent(Base):
    """
    Stores calendar events created from bot-detected dates.

    Attributes:
        id: Unique UUID primary key.
        user_id: Foreign key to the user who created the event.
        event_title: Title/description of the event.
        event_date: The date of the event.
        event_description: Detailed description.
        google_event_id: Google Calendar event ID (if synced).
        created_at: Timestamp of creation.
    """
    __tablename__ = "calendar_events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    event_title: Mapped[str] = mapped_column(String(255), nullable=False)
    event_date: Mapped[date] = mapped_column(Date, nullable=False)
    event_description: Mapped[str] = mapped_column(Text, nullable=True)
    google_event_id: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )


class UserGoogleToken(Base):
    """
    Stores Google OAuth tokens for each user's Google Calendar integration.

    Attributes:
        id: Unique UUID primary key.
        user_id: Foreign key to the user who authorized.
        access_token: Google OAuth access token.
        refresh_token: Google OAuth refresh token.
        token_expiry: When the access token expires.
        created_at: Timestamp of token creation.
    """
    __tablename__ = "user_google_tokens"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    access_token: Mapped[str] = mapped_column(Text, nullable=False)
    refresh_token: Mapped[str] = mapped_column(Text, nullable=True)
    token_expiry: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=datetime.utcnow
    )
