"""
Announcements router.
Provides endpoints for fetching announcements filtered by college and department.
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_

from core.database import get_db
from core.security import get_current_user
from models.database_models import Announcement, User

router = APIRouter(prefix="/announcements", tags=["Announcements"])


@router.get("/")
async def get_announcements(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(50, le=100),
    offset: int = Query(0, ge=0),
):
    """
    Get announcements visible to the current user.

    Students see:
        - All college-wide announcements for their college
        - Department-specific announcements for their department

    Faculty/Admin see:
        - All announcements for their college

    Args:
        current_user: Authenticated user from JWT token.
        db: Database session.
        limit: Maximum number of announcements to return (default 50, max 100).
        offset: Pagination offset.

    Returns:
        List of announcements with author names, ordered by most recent first.
    """
    college_name = current_user["college_name"]
    department = current_user.get("department", "")

    # Build query based on role
    query = select(Announcement).where(
        Announcement.college_name == college_name
    )

    if current_user["role"] == "student":
        # Students see college-wide + their department
        query = query.where(
            or_(
                Announcement.scope == "college_wide",
                Announcement.department == department,
            )
        )

    query = (
        query.order_by(Announcement.created_at.desc())
        .limit(limit)
        .offset(offset)
    )

    result = await db.execute(query)
    announcements = result.scalars().all()

    # Fetch author names
    response = []
    for ann in announcements:
        author_result = await db.execute(
            select(User.name).where(User.id == ann.posted_by)
        )
        author_name = author_result.scalar_one_or_none() or "Unknown"

        response.append(
            {
                "id": str(ann.id),
                "posted_by": str(ann.posted_by),
                "content": ann.content,
                "scope": ann.scope,
                "department": ann.department,
                "college_name": ann.college_name,
                "created_at": ann.created_at.isoformat() if ann.created_at else None,
                "author_name": author_name,
            }
        )

    return response


@router.get("/my-posts")
async def get_my_announcements(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = Query(20, le=50),
):
    """
    Get announcements posted by the current user.

    Args:
        current_user: Authenticated user from JWT token.
        db: Database session.
        limit: Maximum number to return.

    Returns:
        List of user's own announcements, most recent first.
    """
    result = await db.execute(
        select(Announcement)
        .where(Announcement.posted_by == current_user["id"])
        .order_by(Announcement.created_at.desc())
        .limit(limit)
    )
    announcements = result.scalars().all()

    return [
        {
            "id": str(ann.id),
            "posted_by": str(ann.posted_by),
            "content": ann.content,
            "scope": ann.scope,
            "department": ann.department,
            "college_name": ann.college_name,
            "created_at": ann.created_at.isoformat() if ann.created_at else None,
            "author_name": current_user["name"],
        }
        for ann in announcements
    ]
