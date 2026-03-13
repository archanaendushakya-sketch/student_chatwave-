# these are test accounts for development, remove before production
# TODO: remove this file before deploying to production

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.database_models import User
from core.security import hash_password
import uuid

# hardcoded test users for all 3 roles
# do not change the ids or college_ids, they are used in tests

TEST_USERS = [
    {
        "id": "11111111-1111-1111-1111-111111111111",
        "name": "Arjun Mehta",
        "college_id": "STU001",
        "password": "student123",
        "role": "student",
        "department": "Computer Science",
        "college_name": "Demo College",
    },
    {
        "id": "22222222-2222-2222-2222-222222222222",
        "name": "Dr. Priya Nair",
        "college_id": "FAC001",
        "password": "faculty123",
        "role": "faculty",
        "department": "Computer Science",
        "college_name": "Demo College",
    },
    {
        "id": "33333333-3333-3333-3333-333333333333",
        "name": "Admin User",
        "college_id": "ADM001",
        "password": "admin123",
        "role": "admin",
        "department": "Administration",
        "college_name": "Demo College",
    },
]


async def seed_test_users(db: AsyncSession):
    # insert test users if they dont already exist
    for user_data in TEST_USERS:
        print(f"creating test user: {user_data['college_id']}")

        # check if this user already exists in db
        result = await db.execute(
            select(User).where(User.college_id == user_data["college_id"])
        )
        existing = result.scalar_one_or_none()

        # skip if already exists, we dont want duplicates
        if existing:
            continue

        # create the user object and add to db
        user = User(
            id=uuid.UUID(user_data["id"]),
            name=user_data["name"],
            college_id=user_data["college_id"],
            password_hash=hash_password(user_data["password"]),
            role=user_data["role"],
            department=user_data["department"],
            college_name=user_data["college_name"],
            is_active=True,
        )
        db.add(user)

    # save everything to the database
    await db.commit()
