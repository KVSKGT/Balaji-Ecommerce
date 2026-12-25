from fastapi import HTTPException
from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload

from core.security import parse_user_uuid
from models.cart import CartItem
from models.product import Product
from schemas.cart import CartItemCreate, CartItemUpdate


def _cart_query():
    return select(CartItem).options(
        joinedload(CartItem.product).joinedload(Product.category)
    )


async def get_cart(db: AsyncSession, user_id: str):
    user_uuid = parse_user_uuid(user_id)
    result = await db.execute(
        _cart_query()
        .where(CartItem.user_id == user_uuid)
        .order_by(CartItem.id.asc())
    )
    return result.scalars().all()


async def add_to_cart(db: AsyncSession, user_id: str, item: CartItemCreate):
    user_uuid = parse_user_uuid(user_id)
    if item.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than zero")

    product_res = await db.execute(
        select(Product).where(Product.id == item.product_id, Product.is_active == True)
    )
    product = product_res.scalars().first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found or unavailable")

    if product.stock_quantity <= 0:
        raise HTTPException(status_code=400, detail=f"{product.name} is out of stock")

    result = await db.execute(
        select(CartItem).where(
            CartItem.user_id == user_uuid,
            CartItem.product_id == item.product_id,
        )
    )
    existing_item = result.scalars().first()

    target_qty = (existing_item.quantity if existing_item else 0) + item.quantity
    if target_qty > product.stock_quantity:
        remaining = max(0, product.stock_quantity - (existing_item.quantity if existing_item else 0))
        if remaining == 0:
            raise HTTPException(
                status_code=400,
                detail=f"Out of stock: you already have all {product.stock_quantity} available in your cart.",
            )
        raise HTTPException(
            status_code=400,
            detail=f"Only {product.stock_quantity} in stock for {product.name}. You can add {remaining} more.",
        )

    if existing_item:
        existing_item.quantity = target_qty
        db.add(existing_item)
        await db.commit()
        item_id_to_fetch = existing_item.id
    else:
        new_item = CartItem(
            user_id=user_uuid,
            product_id=item.product_id,
            quantity=item.quantity,
        )
        db.add(new_item)
        await db.commit()
        item_id_to_fetch = new_item.id

    result = await db.execute(_cart_query().where(CartItem.id == item_id_to_fetch))
    return result.scalars().first()


async def update_cart_item(
    db: AsyncSession,
    user_id: str,
    item_id: int,
    item_update: CartItemUpdate,
):
    user_uuid = parse_user_uuid(user_id)
    if item_update.quantity <= 0:
        raise HTTPException(status_code=400, detail="Quantity must be greater than zero")

    result = await db.execute(
        select(CartItem)
        .options(joinedload(CartItem.product))
        .where(CartItem.id == item_id, CartItem.user_id == user_uuid)
    )
    item = result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found in cart")

    if not item.product or not item.product.is_active:
        raise HTTPException(status_code=400, detail="Product is no longer available")

    if item.product.stock_quantity <= 0:
        raise HTTPException(status_code=400, detail=f"{item.product.name} is out of stock")

    if item_update.quantity > item.product.stock_quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Only {item.product.stock_quantity} available in stock for {item.product.name}.",
        )

    item.quantity = item_update.quantity
    db.add(item)
    await db.commit()

    result = await db.execute(_cart_query().where(CartItem.id == item.id))
    return result.scalars().first()


async def remove_from_cart(db: AsyncSession, user_id: str, item_id: int):
    user_uuid = parse_user_uuid(user_id)
    result = await db.execute(
        select(CartItem).where(CartItem.id == item_id, CartItem.user_id == user_uuid)
    )
    item = result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found in cart")

    await db.delete(item)
    await db.commit()
    return {"message": "Item removed from cart"}


async def clear_cart(db: AsyncSession, user_id: str):
    user_uuid = parse_user_uuid(user_id)
    await db.execute(delete(CartItem).where(CartItem.user_id == user_uuid))
    await db.commit()
