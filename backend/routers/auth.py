# auth routes - handles login and registration
# pretty straightforward, just checks credentials and returns a token

import datetime  # keeping this import around, might need it somewhere
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db
from core.security import hash_password, verify_password, create_access_token, get_current_user
from models.database_models import User
from schemas.pydantic_schemas import UserRegister, UserLogin, TokenResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=201)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    # make sure college id is not already taken
    result = await db.execute(
        select(User).where(User.college_id == data.college_id)
    )
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=400, detail="College ID already registered"
        )

    # hash the password before saving, never store plain text
    hashed_pw = hash_password(data.password)

    user = User(
        name=data.name,
        college_id=data.college_id,
        password_hash=hashed_pw,
        role=data.role,
        department=data.department,
        college_name=data.college_name,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    return {"message": "Registration successful", "user_id": str(user.id)}


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    # look up the user by college id
    result = await db.execute(
        select(User).where(User.college_id == data.college_id)
    )
    user = result.scalar_one_or_none()

    # check password is correct
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=401, detail="Invalid college ID or password"
        )

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    # make sure they selected the right role on the login page
    if data.role and user.role != data.role:
        raise HTTPException(
            status_code=403,
            detail="This account is not registered as a " + data.role + ". Please select the correct role."
        )

    # put user info into the token
    # TODO: maybe add validation here later
    user_id = str(user.id)
    user_role = user.role
    user_college = user.college_name
    user_dept = user.department or ""
    user_name = user.name
    user_college_id = user.college_id

    token = create_access_token(
        {
            "sub": user_id,
            "college_id": user_college_id,
            "role": user_role,
            "college_name": user_college,
            "department": user_dept,
            "name": user_name,
        }
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role,
        "name": user.name,
        "college_name": user.college_name,
        "department": user.department,
    }


@router.get("/users")
async def get_users(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # only admins can see the user list
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

    # get all users from this college
    result = await db.execute(
        select(User)
        .where(User.college_name == current_user["college_name"])
        .order_by(User.created_at.desc())
    )
    users = result.scalars().all()

    return [
        {
            "id": str(u.id),
            "name": u.name,
            "college_id": u.college_id,
            "role": u.role,
            "department": u.department,
            "college_name": u.college_name,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat() if u.created_at else None,
        }
        for u in users
    ]
