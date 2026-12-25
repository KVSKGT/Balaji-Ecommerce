from typing import List
from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import settings
from core.security import get_current_user
from db.session import get_db
from schemas.order import (
    CheckoutRequest,
    OrderResponse,
    PaymentAttemptCancel,
    RazorpayPaymentVerify,
)
from services.order_service import (
    build_gst_invoice,
    checkout,
    get_orders,
    handle_payment_abort,
    process_razorpay_webhook,
    verify_payment,
)

router = APIRouter(prefix="/orders", tags=["Orders"])


@router.get("", response_model=List[OrderResponse])
async def read_orders(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_orders(db, current_user["sub"])


@router.post("/checkout", response_model=OrderResponse)
async def create_checkout(
    payload: CheckoutRequest,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await checkout(db, current_user["sub"], payload)


@router.post("/verify", response_model=OrderResponse)
async def verify_payment_route(
    payment_data: RazorpayPaymentVerify,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await verify_payment(
        db,
        current_user["sub"],
        payment_data.razorpay_order_id,
        payment_data.razorpay_payment_id,
        payment_data.razorpay_signature,
    )


@router.post("/cancel")
async def cancel_payment_attempt(
    payload: PaymentAttemptCancel,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await handle_payment_abort(
        db,
        current_user["sub"],
        payload.razorpay_order_id,
        payload.outcome,
    )


@router.post("/webhook")
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    raw_body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature")
    return await process_razorpay_webhook(db, raw_body, signature)


@router.get("/{order_id}/invoice")
async def get_order_invoice(
    order_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    is_admin = (current_user.get("email") or "").strip().lower() == settings.ADMIN_EMAIL.strip().lower()
    return await build_gst_invoice(db, order_id, current_user["sub"], is_admin)
