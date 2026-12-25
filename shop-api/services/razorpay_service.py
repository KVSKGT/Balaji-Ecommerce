from decimal import Decimal, ROUND_HALF_UP
from typing import Optional
import razorpay
from core.config import settings


def get_razorpay_client() -> razorpay.Client:
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise RuntimeError("Razorpay credentials are not configured")
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def to_paise(amount: float) -> int:
    """Convert rupee amount to exact integer paise without float rounding drift."""
    return int((Decimal(str(amount)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def create_razorpay_order(amount: float, currency: str = "INR", receipt: Optional[str] = None) -> dict:
    """
    Create an order in Razorpay.
    Amount should be in rupees; it is converted to exact integer paise.
    """
    amount_in_paise = to_paise(amount)
    if amount_in_paise < 100:
        raise ValueError("Order amount must be at least 1.00 INR (100 paise)")

    data = {
        "amount": amount_in_paise,
        "currency": currency,
    }
    if receipt:
        data["receipt"] = receipt

    client = get_razorpay_client()
    return client.order.create(data=data)


def verify_payment_signature(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
) -> bool:
    """Verifies the signature returned by Razorpay after payment."""
    try:
        client = get_razorpay_client()
        client.utility.verify_payment_signature({
            "razorpay_order_id": razorpay_order_id,
            "razorpay_payment_id": razorpay_payment_id,
            "razorpay_signature": razorpay_signature,
        })
        return True
    except razorpay.errors.SignatureVerificationError:
        return False
