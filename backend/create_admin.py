"""
Run once to create the first admin user.
Usage: python create_admin.py
"""
import asyncio
from app.database import engine, Base
from app.models import User
from app.auth import hash_password
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

EMAIL    = "admin@purplepatch.online"
PASSWORD = "asdfasdf"
FULLNAME = "Admin"

async def main():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        existing = await db.execute(select(User).where(User.email == EMAIL))
        if existing.scalar_one_or_none():
            print(f"Admin '{EMAIL}' already exists.")
            return
        user = User(email=EMAIL, hashed_password=hash_password(PASSWORD), full_name=FULLNAME, role="admin")
        db.add(user)
        await db.commit()
        print(f"Admin created: {EMAIL} / {PASSWORD}")

asyncio.run(main())
