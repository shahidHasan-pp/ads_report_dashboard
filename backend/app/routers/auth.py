from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_

from app.database import get_db
from app import models, schemas
from app.auth import verify_password, hash_password, create_access_token, require_admin

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=schemas.UserOut, status_code=201)
async def register(
    payload: schemas.UserRegister,
    db: AsyncSession = Depends(get_db),
    _admin: models.User = Depends(require_admin),
):
    if payload.role == "publisher":
        if not payload.username:
            raise HTTPException(status_code=400, detail="username is required for publisher")
        exists = await db.execute(select(models.User).where(models.User.username == payload.username))
        if exists.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Username already taken")
        user = models.User(
            username=payload.username,
            hashed_password=hash_password(payload.password),
            full_name=payload.full_name,
            role="publisher",
        )
    else:
        if not payload.email:
            raise HTTPException(status_code=400, detail="email is required for admin")
        exists = await db.execute(select(models.User).where(models.User.email == payload.email))
        if exists.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Email already registered")
        user = models.User(
            email=payload.email,
            hashed_password=hash_password(payload.password),
            full_name=payload.full_name,
            role="admin",
        )

    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@router.post("/login", response_model=schemas.Token)
async def login(payload: schemas.UserLogin, db: AsyncSession = Depends(get_db)):
    # Try matching email or username
    result = await db.execute(
        select(models.User).where(
            or_(models.User.email == payload.login, models.User.username == payload.login)
        )
    )
    user = result.scalar_one_or_none()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}
