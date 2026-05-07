from sqlalchemy import Column, Integer, String, Float, Date, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=True)   # admin only
    username = Column(String, unique=True, index=True, nullable=True) # publisher only
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    role = Column(String, nullable=False, default="publisher")        # "admin" | "publisher"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    records = relationship("PayoutRecord", back_populates="owner")


class PayoutRecord(Base):
    __tablename__ = "payout_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(Date, nullable=False, index=True)
    publisher = Column(String, nullable=False, index=True)
    requests = Column(Float, default=0)
    impressions = Column(Float, default=0)
    impression_80pct = Column(Float, default=0)
    earning_80pct = Column(Float, default=0)
    impression_20pct = Column(Float, default=0)
    earning_20pct = Column(Float, default=0)
    viewability_rate = Column(Float, default=0)
    clicks = Column(Float, default=0)
    ctr = Column(Float, default=0)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="records")
