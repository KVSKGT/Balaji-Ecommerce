import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload

from core.config import settings
from core.security import get_admin_user, parse_user_uuid
from db.session import get_db
from models.order import Order, OrderItem
from models.product import Product
from schemas.admin import AdminUserSummary, OrderStatusUpdate
from schemas.order import OrderResponse
from services.order_service import get_orders
from services.supabase_storage_service import get_supabase_client

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/admin", tags=["Admin"])


def _derive_display_name(user) -> str:
    meta = user.user_metadata or {}
    for key in ("full_name", "name", "display_name"):
        val = meta.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    email = user.email or ""
    if "@" in email:
        local = email.split("@", 1)[0]
        cleaned = local.replace(".", " ").replace("_", " ").replace("-", " ").strip()
        if cleaned:
            return cleaned.title()
    return "Customer"


def _list_all_non_admin_users() -> list:
    supabase = get_supabase_client()
    users = []
    page = 1
    per_page = 100
    admin_email = settings.ADMIN_EMAIL.strip().lower()

    while True:
        batch = supabase.auth.admin.list_users(page=page, per_page=per_page)
        if not batch:
            break
        for user in batch:
            email = (user.email or "").strip().lower()
            if email == admin_email:
                continue
            users.append(user)
        if len(batch) < per_page:
            break
        page += 1
    return users


@router.get("/users", response_model=List[AdminUserSummary])
async def list_customers(
    db: AsyncSession = Depends(get_db),
    admin_user: dict = Depends(get_admin_user),
):
    try:
        supa_users = _list_all_non_admin_users()
    except Exception:
        logger.exception("Failed to list users from Supabase Auth")
        raise HTTPException(status_code=502, detail="Failed to fetch users from auth provider")

    stats_res = await db.execute(
        select(
            Order.user_id,
            func.count(Order.id),
            func.coalesce(func.sum(Order.total_amount), 0.0),
        )
        .where(Order.status.notin_(["PENDING", "FAILED"]))
        .group_by(Order.user_id)
    )
    stats_by_user = {
        str(row[0]): (int(row[1]), float(row[2])) for row in stats_res.all()
    }

    summaries: List[AdminUserSummary] = []
    for user in supa_users:
        uid = str(user.id)
        order_count, total_spent = stats_by_user.get(uid, (0, 0.0))
        summaries.append(
            AdminUserSummary(
                id=uid,
                name=_derive_display_name(user),
                email=user.email or "",
                created_at=user.created_at,
                order_count=order_count,
                total_spent=round(total_spent, 2),
            )
        )

    summaries.sort(key=lambda u: u.name.lower())
    return summaries


@router.get("/users/{user_id}/orders", response_model=List[OrderResponse])
async def get_customer_orders(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    admin_user: dict = Depends(get_admin_user),
):
    # Validate UUID cleanly before querying
    parse_user_uuid(user_id)
    return await get_orders(db, user_id)


@router.patch("/orders/{order_id}/status", response_model=OrderResponse)
async def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    admin_user: dict = Depends(get_admin_user),
):
    result = await db.execute(
        select(Order)
        .options(
            joinedload(Order.items)
            .joinedload(OrderItem.product)
            .joinedload(Product.category)
        )
        .where(Order.id == order_id)
    )
    order = result.unique().scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    order.status = payload.status
    db.add(order)
    await db.commit()

    refreshed = await db.execute(
        select(Order)
        .options(
            joinedload(Order.items)
            .joinedload(OrderItem.product)
            .joinedload(Product.category)
        )
        .where(Order.id == order_id)
    )
    return refreshed.unique().scalars().first()
