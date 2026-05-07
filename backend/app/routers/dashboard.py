from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from typing import Optional
from datetime import date

from app.database import get_db
from app import models, schemas
from app.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def build_filters(user_id: int, start_date: Optional[date], end_date: Optional[date], app_name: Optional[str]):
    filters = [models.PayoutRecord.user_id == user_id]
    if start_date:
        filters.append(models.PayoutRecord.date >= start_date)
    if end_date:
        filters.append(models.PayoutRecord.date <= end_date)
    if app_name:
        filters.append(models.PayoutRecord.app_name == app_name)
    return filters


@router.get("/apps")
async def get_apps(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    result = await db.execute(
        select(models.PayoutRecord.app_name)
        .where(models.PayoutRecord.user_id == current_user.id)
        .distinct()
        .order_by(models.PayoutRecord.app_name)
    )
    return {"apps": [r[0] for r in result.fetchall()]}


@router.get("/summary", response_model=schemas.DashboardSummary)
async def get_summary(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    app_name: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filters = build_filters(current_user.id, start_date, end_date, app_name)
    result = await db.execute(
        select(
            func.coalesce(func.sum(models.PayoutRecord.requests), 0),
            func.coalesce(func.sum(models.PayoutRecord.impressions), 0),
            func.coalesce(func.sum(models.PayoutRecord.earning_80pct), 0),
            func.coalesce(func.sum(models.PayoutRecord.earning_20pct), 0),
            func.coalesce(func.sum(models.PayoutRecord.clicks), 0),
            func.coalesce(func.avg(models.PayoutRecord.ctr), 0),
            func.coalesce(func.avg(models.PayoutRecord.viewability_rate), 0),
            func.count(models.PayoutRecord.id),
        ).where(and_(*filters))
    )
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
    app_name: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filters = build_filters(current_user.id, start_date, end_date, app_name)
    result = await db.execute(
        select(
            models.PayoutRecord.date,
            func.sum(models.PayoutRecord.earning_80pct),
            func.sum(models.PayoutRecord.earning_20pct),
            func.sum(models.PayoutRecord.impressions),
            func.sum(models.PayoutRecord.clicks),
        )
        .where(and_(*filters))
        .group_by(models.PayoutRecord.date)
        .order_by(models.PayoutRecord.date)
    )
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
    app_name: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    filters = build_filters(current_user.id, start_date, end_date, app_name)

    count_result = await db.execute(
        select(func.count(models.PayoutRecord.id)).where(and_(*filters))
    )
    total = count_result.scalar()

    data_result = await db.execute(
        select(models.PayoutRecord)
        .where(and_(*filters))
        .order_by(models.PayoutRecord.date.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    records = data_result.scalars().all()

    return {
        "data": [
            {
                "date": r.date,
                "app_name": r.app_name,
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
