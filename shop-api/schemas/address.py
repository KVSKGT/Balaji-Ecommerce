from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, UUID4


class AddressBase(BaseModel):
    label: Optional[str] = Field(default=None, max_length=50)
    recipient_name: str = Field(min_length=1, max_length=255)
    phone: str = Field(min_length=10, max_length=20)
    address_line1: str = Field(min_length=3, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    pincode: str = Field(min_length=4, max_length=20)


class AddressCreate(AddressBase):
    pass


class AddressUpdate(AddressBase):
    pass


class AddressResponse(AddressBase):
    id: int
    user_id: UUID4
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
