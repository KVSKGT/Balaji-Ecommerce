from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from schemas.category import CategoryResponse


class ProductBase(BaseModel):
    name: str
    description: Optional[str] = None
    price: float = Field(gt=0)
    stock_quantity: int = Field(default=0, ge=0)
    image_url: Optional[str] = None
    category_id: Optional[int] = None
    is_active: bool = True


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    stock_quantity: Optional[int] = Field(default=None, ge=0)
    image_url: Optional[str] = None
    category_id: Optional[int] = None
    is_active: Optional[bool] = None


class ProductResponse(ProductBase):
    id: int
    price: float
    stock_quantity: int = 0
    category: Optional[CategoryResponse] = None

    model_config = ConfigDict(from_attributes=True)
