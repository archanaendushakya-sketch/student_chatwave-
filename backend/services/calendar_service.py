"""
Google Calendar integration service.
Handles calendar event creation (stored locally in DB).
Google Calendar OAuth sync can be extended later.
"""

from datetime import datetime, date
from typing import Optional, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from models.database_models import CalendarEvent


class CalendarService:
    """
    Manages calendar event operations.
    Creates events in the local database and optionally syncs with Google Calendar.
    """

    async def create_event(
        self,
        db: AsyncSession,
        user_id: str,
        event_title: str,
        event_date: str,
        event_description: Optional[str] = None,
    ) -> Dict:
        """
        Create a new calendar event.

        Args:
            db: Async database session.
            user_id: UUID of the user creating the event.
            event_title: Title of the event.
            event_date: Date string in YYYY-MM-DD format.
            event_description: Optional description.

        Returns:
            Dict with event details including id and creation status.

        Raises:
            ValueError: If the date format is invalid.
        """
        try:
            parsed_date = datetime.strptime(event_date, "%Y-%m-%d").date()
        except ValueError:
            # Try other common date formats
            for fmt in ["%d/%m/%Y", "%m/%d/%Y", "%B %d, %Y", "%d %B %Y", "%b %d, %Y"]:
                try:
                    parsed_date = datetime.strptime(event_date, fmt).date()
                    break
                except ValueError:
                    continue
            else:
                raise ValueError(f"Could not parse date: {event_date}")

        event = CalendarEvent(
            user_id=user_id,
            event_title=event_title,
            event_date=parsed_date,
            event_description=event_description or f"Reminder: {event_title}",
        )
        db.add(event)
        await db.commit()
        await db.refresh(event)

        return {
            "id": str(event.id),
            "event_title": event.event_title,
            "event_date": str(event.event_date),
            "event_description": event.event_description,
            "status": "created",
        }
