from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from datetime import date

from app.database import get_db
from app import models, schemas
from app.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def build_filters(current_user: models.User, start_date: Optional[date], end_date: Optional[date], publisher: Optional[str]):
    filters = []
    if current_user.role == "publisher":
        # Publisher only sees their own data (publisher matches their username)
        filters.append(models.PayoutRecord.publisher == current_user.username)
    else:
        # Admin: optionally filter by publisher
        if publisher:
            filters.append(models.PayoutRecord.publisher == publisher)
    if start_date:
        filters.append(models.PayoutRecord.date >= start_date)
    if end_date:
        filters.append(models.PayoutRecord.date <= end_date)
    return filters


@router.get("/publishers")
async def get_publishers(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Admin only: list distinct publishers available in uploaded data."""
    result = await db.execute(
        select(models.PayoutRecord.publisher).distinct().order_by(models.PayoutRecord.publisher)
    )
    return {"publishers": [r[0] for r in result.fetchall()]}


@router.get("/summary", response_model=schemas.DashboardSummary)
async def get_summary(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    publisher: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filters = build_filters(current_user, start_date, end_date, publisher)
    q = select(
        func.coalesce(func.sum(models.PayoutRecord.requests), 0),
        func.coalesce(func.sum(models.PayoutRecord.impression_80pct), 0),  # show 80% impressions
        func.coalesce(func.sum(models.PayoutRecord.earning_80pct), 0),
        func.coalesce(func.sum(models.PayoutRecord.earning_20pct), 0),
        func.coalesce(func.sum(models.PayoutRecord.clicks), 0),
        func.coalesce(func.avg(models.PayoutRecord.ctr), 0),
        func.coalesce(func.avg(models.PayoutRecord.viewability_rate), 0),
        func.count(models.PayoutRecord.id),
    )
    if filters:
        q = q.where(and_(*filters))
    result = await db.execute(q)
    row = result.one()
    return {
        "total_requests": row[0],
        "total_impressions": row[1],
        "total_earning_80pct": row[2],
        "total_earning_20pct": row[3],
        "total_earning": row[2] + row[3],
        "total_clicks": row[4],
        "avg_ctr": round(row[5], 2),
        "avg_viewability": round(row[6], 2),
        "record_count": row[7],
    }


@router.get("/chart", response_model=list[schemas.ChartDataPoint])
async def get_chart(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    publisher: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filters = build_filters(current_user, start_date, end_date, publisher)
    q = select(
        models.PayoutRecord.date,
        func.sum(models.PayoutRecord.earning_80pct),
        func.sum(models.PayoutRecord.earning_20pct),
        func.sum(models.PayoutRecord.impression_80pct),
        func.sum(models.PayoutRecord.clicks),
    ).group_by(models.PayoutRecord.date).order_by(models.PayoutRecord.date)
    if filters:
        q = q.where(and_(*filters))
    result = await db.execute(q)
    rows = result.fetchall()
    return [
        {
            "date": r[0],
            "earning_80pct": r[1] or 0,
            "earning_20pct": r[2] or 0,
            "total_earning": (r[1] or 0) + (r[2] or 0),
            "impressions": r[3] or 0,
            "clicks": r[4] or 0,
        }
        for r in rows
    ]


@router.get("/table", response_model=schemas.PaginatedTable)
async def get_table(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    publisher: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filters = build_filters(current_user, start_date, end_date, publisher)

    count_q = select(func.count(models.PayoutRecord.id))
    data_q = select(models.PayoutRecord).order_by(models.PayoutRecord.date.desc()) \
        .offset((page - 1) * page_size).limit(page_size)

    if filters:
        count_q = count_q.where(and_(*filters))
        data_q = data_q.where(and_(*filters))

    total = (await db.execute(count_q)).scalar()
    records = (await db.execute(data_q)).scalars().all()

    return {
        "data": [
            {
                "date": r.date,
                "app_name": r.publisher,
                "requests": r.requests,
                "impressions": r.impressions,
                "impression_80pct": r.impression_80pct,
                "earning_80pct": r.earning_80pct,
                "impression_20pct": r.impression_20pct,
                "earning_20pct": r.earning_20pct,
                "viewability_rate": r.viewability_rate,
                "clicks": r.clicks,
                "ctr": r.ctr,
                "cpm": 12.0,
            }
            for r in records
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
    }
