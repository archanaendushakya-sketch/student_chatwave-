"""
Calendar router.
Handles Google Calendar OAuth connection, token storage,
and calendar event creation using stored tokens.
"""

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete

from core.database import get_db
from core.security import get_current_user
from core.config import settings
from models.database_models import CalendarEvent, UserGoogleToken
from schemas.pydantic_schemas import CalendarEventCreate
from services.calendar_service import CalendarService

router = APIRouter(prefix="/calendar", tags=["Calendar"])
calendar_service = CalendarService()

# Google OAuth config
GOOGLE_SCOPES = ["https://www.googleapis.com/auth/calendar.events"]
GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"


def _build_oauth_url(state: str) -> str:
    """Build Google OAuth consent URL."""
    import urllib.parse
    params = urllib.parse.urlencode({
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": f"{settings.BACKEND_URL or 'http://localhost:8000'}/calendar/callback",
        "response_type": "code",
        "scope": " ".join(GOOGLE_SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    })
    return f"{GOOGLE_AUTH_URL}?{params}"


@router.get("/status")
async def calendar_status(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Check if the current user has a connected Google Calendar.

    Returns:
        connected (bool) and email hint if available.
    """
    result = await db.execute(
        select(UserGoogleToken).where(
            UserGoogleToken.user_id == current_user["id"]
        )
    )
    token = result.scalar_one_or_none()
    return {
        "connected": token is not None,
        "has_refresh_token": token.refresh_token is not None if token else False,
    }


@router.get("/auth-url")
async def get_auth_url(
    current_user: dict = Depends(get_current_user),
):
    """
    Generate Google OAuth consent URL for the current user.
    The user_id is encoded in the state parameter.

    Returns:
        auth_url: The Google OAuth consent URL to redirect to.
    """
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env",
        )

    state = current_user["id"]
    auth_url = _build_oauth_url(state)
    return {"auth_url": auth_url}


@router.get("/callback")
async def oauth_callback(
    code: str = None,
    state: str = None,
    error: str = None,
    db: AsyncSession = Depends(get_db),
):
    """
    Handle Google OAuth redirect callback.
    Exchanges authorization code for tokens and stores them.

    Args:
        code: Authorization code from Google.
        state: User ID passed through OAuth flow.
        error: Error string if user denied access.

    Returns:
        Redirect to frontend with success/error status.
    """
    frontend_url = settings.FRONTEND_URL or "http://localhost:5173"

    if error:
        return RedirectResponse(f"{frontend_url}/student?calendar=error&reason={error}")

    if not code or not state:
        return RedirectResponse(f"{frontend_url}/student?calendar=error&reason=missing_params")

    try:
        import httpx

        # Exchange code for tokens
        async with httpx.AsyncClient() as client:
            token_response = await client.post(
                GOOGLE_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": f"{settings.BACKEND_URL or 'http://localhost:8000'}/calendar/callback",
                    "grant_type": "authorization_code",
                },
            )

        if token_response.status_code != 200:
            return RedirectResponse(f"{frontend_url}/student?calendar=error&reason=token_exchange_failed")

        token_data = token_response.json()
        user_id = state

        # Delete existing token for this user if any
        await db.execute(
            delete(UserGoogleToken).where(UserGoogleToken.user_id == user_id)
        )

        # Store new token
        expiry = None
        if "expires_in" in token_data:
            from datetime import timedelta, timezone
            expiry = datetime.now(timezone.utc) + timedelta(seconds=token_data["expires_in"])

        google_token = UserGoogleToken(
            user_id=user_id,
            access_token=token_data["access_token"],
            refresh_token=token_data.get("refresh_token"),
            token_expiry=expiry,
        )
        db.add(google_token)
        await db.commit()

        return RedirectResponse(f"{frontend_url}/student?calendar=connected")

    except Exception as e:
        return RedirectResponse(f"{frontend_url}/student?calendar=error&reason=server_error")


@router.post("/disconnect")
async def disconnect_calendar(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Disconnect Google Calendar by removing stored tokens.
    """
    await db.execute(
        delete(UserGoogleToken).where(
            UserGoogleToken.user_id == current_user["id"]
        )
    )
    await db.commit()
    return {"message": "Google Calendar disconnected"}


@router.post("/add-event")
async def add_calendar_event(
    event_data: CalendarEventCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a calendar event. Saves locally and optionally
    pushes to Google Calendar if user has connected their account.

    Returns 401 if Google Calendar is not connected and the
    user should connect via Settings.
    """
    # Check if user has Google token
    result = await db.execute(
        select(UserGoogleToken).where(
            UserGoogleToken.user_id == current_user["id"]
        )
    )
    google_token = result.scalar_one_or_none()

    if not google_token:
        raise HTTPException(
            status_code=401,
            detail="Google Calendar not connected. Connect in Settings first.",
        )

    try:
        # Save event locally
        local_result = await calendar_service.create_event(
            db=db,
            user_id=current_user["id"],
            event_title=event_data.event_title,
            event_date=event_data.event_date,
            event_description=event_data.event_description,
        )

        # Try to push to Google Calendar
        google_event_id = None
        try:
            import httpx
            from datetime import timedelta, timezone

            access_token = google_token.access_token

            # Refresh token if expired
            if google_token.token_expiry and google_token.token_expiry < datetime.now(timezone.utc):
                if google_token.refresh_token:
                    async with httpx.AsyncClient() as client:
                        refresh_resp = await client.post(
                            GOOGLE_TOKEN_URL,
                            data={
                                "client_id": settings.GOOGLE_CLIENT_ID,
                                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                                "refresh_token": google_token.refresh_token,
                                "grant_type": "refresh_token",
                            },
                        )
                    if refresh_resp.status_code == 200:
                        new_tokens = refresh_resp.json()
                        google_token.access_token = new_tokens["access_token"]
                        if "expires_in" in new_tokens:
                            google_token.token_expiry = datetime.now(timezone.utc) + timedelta(
                                seconds=new_tokens["expires_in"]
                            )
                        await db.commit()
                        access_token = new_tokens["access_token"]

            # Create Google Calendar event
            event_date_str = str(local_result["event_date"])
            async with httpx.AsyncClient() as client:
                gcal_resp = await client.post(
                    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
                    headers={"Authorization": f"Bearer {access_token}"},
                    json={
                        "summary": event_data.event_title,
                        "description": event_data.event_description or "",
                        "start": {"date": event_date_str},
                        "end": {"date": event_date_str},
                    },
                )
            if gcal_resp.status_code in (200, 201):
                google_event_id = gcal_resp.json().get("id")

        except Exception:
            # Google push failed but local save succeeded — still return success
            pass

        local_result["google_event_id"] = google_event_id
        local_result["google_synced"] = google_event_id is not None
        return local_result

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=500, detail="Failed to create calendar event"
        )


@router.get("/events")
async def get_calendar_events(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Get all calendar events for the current user.
    """
    result = await db.execute(
        select(CalendarEvent)
        .where(CalendarEvent.user_id == current_user["id"])
        .order_by(CalendarEvent.event_date.asc())
    )
    events = result.scalars().all()

    return [
        {
            "id": str(event.id),
            "event_title": event.event_title,
            "event_date": str(event.event_date),
            "event_description": event.event_description,
            "google_event_id": event.google_event_id,
            "created_at": event.created_at.isoformat() if event.created_at else None,
        }
        for event in events
    ]
