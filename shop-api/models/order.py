import datetime
from sqlalchemy import Column, Integer, String, Float, Text, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import UUID
from db.session import Base


def _utc_now_naive() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(UUID(as_uuid=True), index=True, nullable=False)
    total_amount = Column(Float, nullable=False)
    razorpay_order_id = Column(String(255), unique=True, index=True, nullable=True)
    razorpay_payment_id = Column(String(255), nullable=True)
    razorpay_signature = Column(String(255), nullable=True)
    status = Column(String(50), default="PENDING", nullable=False)
    created_at = Column(DateTime, default=_utc_now_naive, nullable=False)

    # Immutable shipping snapshot captured at checkout
    shipping_name = Column(String(255), nullable=True)
    shipping_phone = Column(String(30), nullable=True)
    shipping_address = Column(Text, nullable=True)

    # Invoice & idempotent inventory deduction
    invoice_number = Column(String(64), unique=True, index=True, nullable=True)
    stock_deducted = Column(Boolean, default=False, server_default="false", nullable=False)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    quantity = Column(Integer, nullable=False, default=1)
    price = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product")
