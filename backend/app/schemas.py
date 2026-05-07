from pydantic import BaseModel, EmailStr
from datetime import date, datetime
from typing import Optional, List


# ─── Auth ───────────────────────────────────────────────────────────────────

class UserRegister(BaseModel):
    # Admin creates publishers (username + password) or other admins (email + password)
    role: str = "publisher"           # "admin" | "publisher"
    username: Optional[str] = None    # required when role=publisher
    email: Optional[EmailStr] = None  # required when role=admin
    password: str
    full_name: Optional[str] = None


class UserLogin(BaseModel):
    # login field accepts either email or username
    login: str
    password: str


class UserOut(BaseModel):
    id: int
    email: Optional[str]
    username: Optional[str]
    full_name: Optional[str]
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


# ─── Payout Records ─────────────────────────────────────────────────────────

class PayoutRecordOut(BaseModel):
    id: int
    date: date
    app_name: str
    requests: float
    impressions: float
    impression_80pct: float
    earning_80pct: float
    impression_20pct: float
    earning_20pct: float
    viewability_rate: float
    clicks: float
    ctr: float

    model_config = {"from_attributes": True}


class DashboardSummary(BaseModel):
    total_requests: float
    total_impressions: float
    total_earning_80pct: float
    total_earning_20pct: float
    total_earning: float
    total_clicks: float
    avg_ctr: float
    avg_viewability: float
    record_count: int


class ChartDataPoint(BaseModel):
    date: date
    earning_80pct: float
    earning_20pct: float
    total_earning: float
    impressions: float
    clicks: float


class TableRow(BaseModel):
    date: date
    app_name: str  # kept as app_name for frontend compatibility (mapped from publisher column)
    requests: float
    impressions: float
    impression_80pct: float
    earning_80pct: float
    impression_20pct: float
    earning_20pct: float
    viewability_rate: float
    clicks: float
    ctr: float
    cpm: float = 12.0


class PaginatedTable(BaseModel):
    data: List[TableRow]
    total: int
    page: int
    page_size: int


class UploadResponse(BaseModel):
    message: str
    rows_inserted: int
    rows_skipped: int
