from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, UUID4

OrderStatus = Literal["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"]


class AdminUserSummary(BaseModel):
    id: UUID4
    name: str
    email: str
    created_at: Optional[datetime] = None
    order_count: int = 0
    total_spent: float = 0.0

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
