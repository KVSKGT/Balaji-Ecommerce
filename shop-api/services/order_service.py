import datetime
import hashlib
import hmac
import logging
from decimal import Decimal, ROUND_HALF_UP
from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload

from core.config import settings
from core.security import parse_user_uuid
from models.address import UserAddress
from models.cart import CartItem
from models.order import Order, OrderItem
from models.product import Product
from schemas.order import CheckoutRequest
from services.cart_service import clear_cart
from services.razorpay_service import create_razorpay_order, verify_payment_signature

logger = logging.getLogger(__name__)
MAX_SAVED_ADDRESSES = 2


def _order_query():
    return select(Order).options(
        joinedload(Order.items)
        .joinedload(OrderItem.product)
        .joinedload(Product.category)
    )


async def _fetch_order_with_items(db: AsyncSession, order_id: int) -> Order | None:
    result = await db.execute(_order_query().where(Order.id == order_id))
    return result.unique().scalars().first()


def _format_address(
    line1: str,
    line2: str | None,
    city: str,
    state: str,
    pincode: str,
) -> str:
    parts = [line1.strip()]
    if line2 and line2.strip():
        parts.append(line2.strip())
    parts.append(f"{city.strip()}, {state.strip()} - {pincode.strip()}")
    return ", ".join(parts)


def _generate_invoice_number(order: Order) -> str:
    year = order.created_at.year if order.created_at else datetime.datetime.now(datetime.timezone.utc).year
    return f"BLJ-{year}-{order.id:06d}"


async def _mark_order_paid_and_deduct_stock(
    db: AsyncSession,
    order: Order,
    razorpay_payment_id: str | None = None,
    razorpay_signature: str | None = None,
) -> Order:
    """Idempotently transitions an order to PAID, deducts stock once, assigns invoice number, and clears cart."""
    changed = False
    if order.status == "PENDING":
        order.status = "PAID"
        changed = True
    if razorpay_payment_id and not order.razorpay_payment_id:
        order.razorpay_payment_id = razorpay_payment_id
        changed = True
    if razorpay_signature and not order.razorpay_signature:
        order.razorpay_signature = razorpay_signature
        changed = True
    if not order.invoice_number:
        order.invoice_number = _generate_invoice_number(order)
        changed = True

    if not order.stock_deducted:
        for item in order.items:
            product = item.product
            if product:
                product.stock_quantity = max(0, int(product.stock_quantity) - int(item.quantity))
                db.add(product)
        order.stock_deducted = True
        changed = True

    if changed:
        db.add(order)
        await db.commit()
        await clear_cart(db, str(order.user_id))

    refreshed = await _fetch_order_with_items(db, order.id)
    return refreshed or order


async def _resolve_shipping_snapshot(
    db: AsyncSession,
    user_uuid,
    payload: CheckoutRequest,
) -> tuple[str, str, str]:
    if payload.address_id is not None:
        addr_res = await db.execute(
            select(UserAddress).where(
                UserAddress.id == payload.address_id,
                UserAddress.user_id == user_uuid,
            )
        )
        addr = addr_res.scalars().first()
        if not addr:
            raise HTTPException(status_code=404, detail="Selected shipping address not found")
        return (
            addr.recipient_name,
            addr.phone,
            _format_address(addr.address_line1, addr.address_line2, addr.city, addr.state, addr.pincode),
        )

    if payload.new_address is None:
        raise HTTPException(status_code=400, detail="Shipping address and phone number are required")

    na = payload.new_address
    if payload.save_address:
        count_res = await db.execute(
            select(func.count(UserAddress.id)).where(UserAddress.user_id == user_uuid)
        )
        existing_count = int(count_res.scalar() or 0)
        if existing_count >= MAX_SAVED_ADDRESSES:
            raise HTTPException(
                status_code=400,
                detail=f"You can save at most {MAX_SAVED_ADDRESSES} addresses. Remove one or uncheck 'Save this address'.",
            )
        new_addr = UserAddress(
            user_id=user_uuid,
            label=(na.label or "Saved Address").strip()[:50],
            recipient_name=na.recipient_name.strip(),
            phone=na.phone.strip(),
            address_line1=na.address_line1.strip(),
            address_line2=na.address_line2.strip() if na.address_line2 else None,
            city=na.city.strip(),
            state=na.state.strip(),
            pincode=na.pincode.strip(),
        )
        db.add(new_addr)
        await db.flush()

    return (
        na.recipient_name.strip(),
        na.phone.strip(),
        _format_address(na.address_line1, na.address_line2, na.city, na.state, na.pincode),
    )


async def checkout(db: AsyncSession, user_id: str, payload: CheckoutRequest) -> Order:
    user_uuid = parse_user_uuid(user_id)
    result = await db.execute(
        select(CartItem)
        .options(joinedload(CartItem.product))
        .where(CartItem.user_id == user_uuid)
    )
    cart_items = result.scalars().all()

    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    total_decimal = Decimal("0.00")
    for item in cart_items:
        if not item.product or not item.product.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"Product {item.product_id} is no longer available",
            )
        if item.quantity <= 0:
            raise HTTPException(status_code=400, detail="Invalid cart item quantity")
        if item.product.stock_quantity < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"{item.product.name} is out of stock (only {item.product.stock_quantity} left).",
            )
        total_decimal += Decimal(str(item.product.price)) * item.quantity

    total_amount = float(total_decimal.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
    if total_amount < 1.0:
        raise HTTPException(status_code=400, detail="Order total must be at least ₹1.00")

    try:
        shipping_name, shipping_phone, shipping_address = await _resolve_shipping_snapshot(
            db, user_uuid, payload
        )

        new_order = Order(
            user_id=user_uuid,
            total_amount=total_amount,
            status="PENDING",
            shipping_name=shipping_name,
            shipping_phone=shipping_phone,
            shipping_address=shipping_address,
        )
        db.add(new_order)
        await db.flush()

        for item in cart_items:
            db.add(
                OrderItem(
                    order_id=new_order.id,
                    product_id=item.product_id,
                    quantity=item.quantity,
                    price=item.product.price,
                )
            )

        rzp_order = create_razorpay_order(total_amount, receipt=f"order_{new_order.id}")
        rzp_order_id = rzp_order.get("id")
        if not rzp_order_id:
            raise RuntimeError("Razorpay response did not include an order id")

        new_order.razorpay_order_id = rzp_order_id
        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        logger.exception("Failed to create Razorpay order for user %s", user_id)
        raise HTTPException(status_code=502, detail="Failed to create payment order")

    order = await _fetch_order_with_items(db, new_order.id)
    if not order:
        raise HTTPException(status_code=500, detail="Failed to load created order")
    return order


async def verify_payment(
    db: AsyncSession,
    user_id: str,
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
) -> Order:
    user_uuid = parse_user_uuid(user_id)
    if not verify_payment_signature(razorpay_order_id, razorpay_payment_id, razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    result = await db.execute(_order_query().where(Order.razorpay_order_id == razorpay_order_id))
    order = result.unique().scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.user_id != user_uuid:
        raise HTTPException(status_code=403, detail="Unauthorized")

    return await _mark_order_paid_and_deduct_stock(
        db, order, razorpay_payment_id=razorpay_payment_id, razorpay_signature=razorpay_signature
    )


async def process_razorpay_webhook(db: AsyncSession, raw_body: bytes, signature: str | None) -> dict:
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    if not secret:
        raise HTTPException(status_code=503, detail="Razorpay webhook secret is not configured")
    if not signature:
        raise HTTPException(status_code=400, detail="Missing X-Razorpay-Signature header")

    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    import json
    event = json.loads(raw_body.decode("utf-8"))
    event_type = event.get("event")
    payment_entity = (event.get("payload") or {}).get("payment", {}).get("entity", {})
    rzp_order_id = payment_entity.get("order_id")
    rzp_payment_id = payment_entity.get("id")

    if not rzp_order_id:
        return {"status": "ignored", "event": event_type}

    result = await db.execute(_order_query().where(Order.razorpay_order_id == rzp_order_id))
    order = result.unique().scalars().first()
    if not order:
        return {"status": "ignored", "reason": "order_not_found"}

    if event_type in ("payment.captured", "order.paid"):
        await _mark_order_paid_and_deduct_stock(db, order, razorpay_payment_id=rzp_payment_id)
        return {"status": "processed", "order_id": order.id, "order_status": "PAID"}

    if event_type == "payment.failed" and order.status == "PENDING":
        order.status = "FAILED"
        db.add(order)
        await db.commit()
        return {"status": "processed", "order_id": order.id, "order_status": "FAILED"}

    return {"status": "ignored", "event": event_type}


async def handle_payment_abort(
    db: AsyncSession,
    user_id: str,
    razorpay_order_id: str,
    outcome: str = "dismissed",
) -> dict:
    user_uuid = parse_user_uuid(user_id)
    result = await db.execute(select(Order).where(Order.razorpay_order_id == razorpay_order_id))
    order = result.scalars().first()
    if not order:
        return {"status": "ignored", "message": "Order draft not found"}

    if order.user_id != user_uuid:
        raise HTTPException(status_code=403, detail="Unauthorized")

    if order.status != "PENDING":
        return {"status": order.status, "message": "Order is no longer pending"}

    if outcome == "failed":
        order.status = "FAILED"
        db.add(order)
        await db.commit()
        return {"status": "FAILED", "message": "Payment marked as failed"}

    await db.delete(order)
    await db.commit()
    return {"status": "REMOVED", "message": "Unpaid order draft removed"}


async def get_orders(db: AsyncSession, user_id: str, include_unpaid: bool = False):
    user_uuid = parse_user_uuid(user_id)
    stmt = _order_query().where(Order.user_id == user_uuid)
    if not include_unpaid:
        stmt = stmt.where(Order.status.notin_(["PENDING", "FAILED"]))
    stmt = stmt.order_by(Order.created_at.desc())
    result = await db.execute(stmt)
    return result.unique().scalars().all()


async def build_gst_invoice(db: AsyncSession, order_id: int, requester_id: str, is_admin: bool) -> dict:
    order = await _fetch_order_with_items(db, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if not is_admin and str(order.user_id) != requester_id:
        raise HTTPException(status_code=403, detail="Unauthorized")

    if order.status in ("PENDING", "FAILED"):
        raise HTTPException(status_code=400, detail="Invoice is only available for completed orders")

    if not order.invoice_number:
        order.invoice_number = _generate_invoice_number(order)
        db.add(order)
        await db.commit()

    gst_rate = Decimal(str(settings.GST_RATE_PERCENT))
    gross = Decimal(str(order.total_amount)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    taxable = (gross / (Decimal("1") + gst_rate / Decimal("100"))).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    tax_total = (gross - taxable).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    cgst = (tax_total / Decimal("2")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    sgst = (tax_total - cgst).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    return {
        "invoice_number": order.invoice_number,
        "order_id": order.id,
        "order_date": order.created_at.isoformat(),
        "status": order.status,
        "razorpay_order_id": order.razorpay_order_id,
        "razorpay_payment_id": order.razorpay_payment_id,
        "seller": {
            "name": settings.STORE_NAME,
            "gstin": settings.STORE_GSTIN,
            "address": settings.STORE_ADDRESS,
            "email": settings.STORE_EMAIL,
            "phone": settings.STORE_PHONE,
        },
        "customer": {
            "name": order.shipping_name or "Customer",
            "phone": order.shipping_phone or "—",
            "address": order.shipping_address or "—",
        },
        "hsn_code": "7117",  # Imitation Jewellery HSN code
        "gst_rate_percent": float(gst_rate),
        "items": [
            {
                "name": item.product.name if item.product else f"Product #{item.product_id}",
                "quantity": item.quantity,
                "unit_price": round(float(item.price), 2),
                "line_total": round(float(item.price) * item.quantity, 2),
            }
            for item in order.items
        ],
        "summary": {
            "taxable_value": float(taxable),
            "cgst_rate": float(gst_rate / Decimal("2")),
            "cgst_amount": float(cgst),
            "sgst_rate": float(gst_rate / Decimal("2")),
            "sgst_amount": float(sgst),
            "total_tax": float(tax_total),
            "grand_total": float(gross),
        },
    }
