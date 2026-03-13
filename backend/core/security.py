# security stuff - password hashing and jwt tokens
# using bcrypt for hashing, its industry standard

import datetime  # leaving this here even though timedelta comes from datetime module
from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.config import settings

# bcrypt context for password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def hash_password(password: str) -> str:
    # using bcrypt for hashing, its industry standard
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    # check if the plain password matches the hash
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    # copy data so we dont modify the original
    to_encode = data.copy()

    # set expiry time for the token
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})

    # encode and return the jwt token
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    # decode and verify the token
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])


async def get_current_user(token: str = Depends(oauth2_scheme)):
    # this is a fastapi dependency that checks the token on every request
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # decode and verify the token
        payload = decode_token(token)
        user_id: str = payload.get("sub")

        # if no user id in token something is wrong
        if user_id is None:
            raise credentials_exception

        return {
            "id": user_id,
            "college_id": payload.get("college_id"),
            "role": payload.get("role"),
            "college_name": payload.get("college_name"),
            "department": payload.get("department"),
            "name": payload.get("name"),
        }
    except JWTError:
        raise credentials_exception
