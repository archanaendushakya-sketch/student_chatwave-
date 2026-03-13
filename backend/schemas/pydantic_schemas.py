"""
Pydantic schemas for request validation and response serialization.
Used across all API endpoints for type safety and documentation.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date


# ─── Auth Schemas ───────────────────────────────────────────────────────────


class UserRegister(BaseModel):
    """Schema for user registration request."""
    name: str = Field(..., min_length=2, max_length=100, description="Full name of the user")
    college_id: str = Field(..., min_length=2, max_length=50, description="Unique college/faculty ID")
    password: str = Field(..., min_length=6, description="Password (minimum 6 characters)")
    role: str = Field(..., pattern="^(student|faculty|admin)$", description="User role")
    department: Optional[str] = Field(None, max_length=100, description="Department name")
    college_name: str = Field(..., min_length=2, max_length=100, description="College name")


class UserLogin(BaseModel):
    """Schema for user login request."""
    college_id: str = Field(..., description="College/faculty ID")
    password: str = Field(..., description="User password")
    role: Optional[str] = Field(None, description="Expected role for validation")


class TokenResponse(BaseModel):
    """Schema for login response with JWT token."""
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str
    college_name: str
    department: Optional[str] = None


class UserOut(BaseModel):
    """Schema for user data in API responses."""
    id: str
    name: str
    college_id: str
    role: str
    department: Optional[str]
    college_name: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ─── Announcement Schemas ───────────────────────────────────────────────────


class AnnouncementCreate(BaseModel):
    """Schema for creating a new announcement."""
    content: str = Field(..., min_length=1, description="Announcement text content")
    scope: str = Field(..., pattern="^(college_wide|department)$", description="Visibility scope")
    department: Optional[str] = Field(None, description="Target department (required if scope is 'department')")


class AnnouncementOut(BaseModel):
    """Schema for announcement data in API responses."""
    id: str
    content: str
    scope: str
    department: Optional[str]
    college_name: str
    created_at: datetime
    author_name: Optional[str] = None

    class Config:
        from_attributes = True


# ─── Document Schemas ───────────────────────────────────────────────────────


class DocumentOut(BaseModel):
    """Schema for document metadata in API responses."""
    id: str
    file_name: str
    file_type: str
    scope: str
    department: Optional[str]
    college_name: str
    processing_status: str
    error_message: Optional[str]
    uploaded_at: datetime
    processed_at: Optional[datetime]

    class Config:
        from_attributes = True


# ─── Chat Schemas ───────────────────────────────────────────────────────────


class ChatQuestion(BaseModel):
    """Schema for a chat question."""
    question: str = Field(..., min_length=1, description="The user's question")


class ChatResponse(BaseModel):
    """Schema for a chat bot response."""
    answer: str
    sources: List[dict]
    detected_date: Optional[str] = None
    date_event: Optional[str] = None


# ─── Calendar Schemas ───────────────────────────────────────────────────────


class CalendarEventCreate(BaseModel):
    """Schema for creating a calendar event."""
    event_title: str = Field(..., min_length=1, description="Event title")
    event_date: str = Field(..., description="Event date (YYYY-MM-DD format)")
    event_description: Optional[str] = Field(None, description="Optional event description")


class CalendarEventOut(BaseModel):
    """Schema for calendar event in API responses."""
    id: str
    event_title: str
    event_date: date
    event_description: Optional[str]
    google_event_id: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
