import io
import re
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.database import get_db
from app import models, schemas
from app.auth import require_admin

router = APIRouter(prefix="/upload", tags=["upload"])


def parse_float(val):
    """Strip % signs and convert to float."""
    if pd.isna(val):
        return 0.0
    s = str(val).strip().replace("%", "").replace(",", "")
    try:
        return float(s)
    except ValueError:
        return 0.0


def parse_date(val):
    """Parse date strings like '01 Apr, 2026'."""
    s = str(val).strip().strip('"')
    for fmt in ("%d %b, %Y", "%d %b %Y", "%Y-%m-%d"):
        try:
            return pd.to_datetime(s, format=fmt).date()
        except Exception:
            pass
    return None


@router.post("/csv", response_model=schemas.UploadResponse)
async def upload_csv(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")

    contents = await file.read()
    try:
        # The CSV has duplicate "Earning" headers; read with default dedup
        df = pd.read_csv(io.StringIO(contents.decode("utf-8")), header=0)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse CSV: {e}")

    # Rename columns positionally to avoid duplicate-name confusion
    # Expected columns (0-indexed):
    # 0:Date 1:App 2:Requests 3:Impressions(total) 4:Impression(80%) 5:Earning(80%)
    # 6:Impression(20%) 7:Earning(20%) 8:ViewabilityRate 9:Click 10:Ctr%
    col_map = {
        df.columns[0]: "date",
        df.columns[1]: "publisher",
        df.columns[2]: "requests",
        df.columns[3]: "impressions",
        df.columns[4]: "impression_80pct",  # was incorrectly reading total impressions
        df.columns[5]: "earning_80pct",
        df.columns[6]: "impression_20pct",
        df.columns[7]: "earning_20pct",
        df.columns[8]: "viewability_rate",
        df.columns[9]: "clicks",
        df.columns[10]: "ctr",
    }
    df = df.rename(columns=col_map)

    # Drop rows that are "Total" or completely empty
    df = df[df["date"].notna() & (df["date"].astype(str).str.strip() != "") & (df["publisher"].notna())]
    df = df[~df["date"].astype(str).str.strip().str.lower().isin(["total", ""])]

    inserted = 0
    skipped = 0

    for _, row in df.iterrows():
        parsed_date = parse_date(row["date"])
        if parsed_date is None:
            skipped += 1
            continue

        publisher = str(row["publisher"]).strip().replace(" ", "_")

        # Check for duplicate
        existing = await db.execute(
            select(models.PayoutRecord).where(
                and_(
                    models.PayoutRecord.user_id == current_user.id,
                    models.PayoutRecord.date == parsed_date,
                    models.PayoutRecord.publisher == publisher,
                )
            )
        )
        if existing.scalar_one_or_none():
            skipped += 1
            continue

        record = models.PayoutRecord(
            user_id=current_user.id,
            date=parsed_date,
            publisher=publisher,
            requests=parse_float(row["requests"]),
            impressions=parse_float(row["impressions"]),
            impression_80pct=parse_float(row["impression_80pct"]),
            earning_80pct=parse_float(row["earning_80pct"]),
            impression_20pct=parse_float(row["impression_20pct"]),
            earning_20pct=parse_float(row["earning_20pct"]),
            viewability_rate=parse_float(row["viewability_rate"]),
            clicks=parse_float(row["clicks"]),
            ctr=parse_float(row["ctr"]),
        )
        db.add(record)
        inserted += 1

    await db.commit()
    return {"message": "CSV uploaded successfully", "rows_inserted": inserted, "rows_skipped": skipped}
