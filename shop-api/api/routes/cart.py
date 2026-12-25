from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from db.session import get_db
from schemas.cart import CartItemCreate, CartItemUpdate, CartItemResponse
from services.cart_service import get_cart, add_to_cart, update_cart_item, remove_from_cart
from core.security import get_current_user

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("", response_model=List[CartItemResponse])
async def read_cart(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await get_cart(db, current_user["sub"])


@router.post("", response_model=CartItemResponse)
async def create_cart_item(
    item: CartItemCreate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await add_to_cart(db, current_user["sub"], item)


@router.put("/{item_id}", response_model=CartItemResponse)
async def update_cart_item_quantity(
    item_id: int,
    item: CartItemUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await update_cart_item(db, current_user["sub"], item_id, item)


@router.delete("/{item_id}")
async def delete_cart_item(
    item_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    return await remove_from_cart(db, current_user["sub"], item_id)
