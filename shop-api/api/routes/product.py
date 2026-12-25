import logging
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Form, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload

from core.security import get_admin_user
from db.session import get_db
from models.category import Category
from models.order import OrderItem
from models.product import Product
from schemas.product import ProductResponse
from services.supabase_storage_service import upload_file_to_supabase, delete_file_from_supabase

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/products", tags=["products"])

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB


def _validate_and_read_image(content: bytes, filename: str | None, content_type: str | None) -> tuple[str, str]:
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="Image size must not exceed 10 MB")
    mime = (content_type or "").split(";", 1)[0].strip().lower()
    ext = os.path.splitext(filename or "")[1].lower()
    if mime not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPEG, PNG, and WebP images are allowed",
        )
    if ext and ext not in ALLOWED_IMAGE_EXTS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image file extension (use .jpg, .png, or .webp)",
        )
    safe_filename = filename or f"product{ALLOWED_IMAGE_TYPES[mime]}"
    return safe_filename, mime


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


async def _fetch_product(db: AsyncSession, product_id: int) -> Product | None:
    result = await db.execute(
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.id == product_id)
    )
    return result.scalars().first()


async def _validate_category(db: AsyncSession, category_id: Optional[int]) -> None:
    if category_id is None:
        return
    res = await db.execute(select(Category.id).where(Category.id == category_id))
    if res.first() is None:
        raise HTTPException(status_code=400, detail="Selected category does not exist")


@router.get("", response_model=List[ProductResponse])
async def list_products(
    category_id: Optional[int] = None,
    category_ids: Optional[str] = None,
    q: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(Product)
        .options(joinedload(Product.category))
        .where(Product.is_active == True)
    )
    if category_id is not None:
        stmt = stmt.where(Product.category_id == category_id)
    if category_ids:
        parsed_ids = [int(x.strip()) for x in category_ids.split(",") if x.strip().isdigit()]
        if parsed_ids:
            stmt = stmt.where(Product.category_id.in_(parsed_ids))
    if q and q.strip():
        pattern = f"%{_escape_like(q.strip())}%"
        stmt = stmt.where(
            Product.name.ilike(pattern, escape="\\")
            | Product.description.ilike(pattern, escape="\\")
        )
    if min_price is not None and min_price >= 0:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None and max_price >= 0:
        stmt = stmt.where(Product.price <= max_price)
    stmt = stmt.order_by(Product.id.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    product = await _fetch_product(db, product_id)
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


def _parse_optional_category_id(raw: Optional[str]) -> Optional[int]:
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned or cleaned.lower() == "null":
        return None
    try:
        return int(cleaned)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid category ID")


@router.post("", response_model=ProductResponse)
async def create_product(
    name: str = Form(...),
    price: float = Form(...),
    stock_quantity: int = Form(0),
    description: Optional[str] = Form(None),
    category_id: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_db),
    admin_user: dict = Depends(get_admin_user),
):
    clean_name = name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Product name is required")
    if price <= 0:
        raise HTTPException(status_code=400, detail="Price must be greater than zero")
    if stock_quantity < 0:
        raise HTTPException(status_code=400, detail="Quantity cannot be negative")

    parsed_category_id = _parse_optional_category_id(category_id)
    await _validate_category(db, parsed_category_id)

    clean_description = None
    if description and description.strip() and description.strip().lower() != "null":
        clean_description = description.strip()

    image_url = None
    try:
        if image and image.filename:
            content = await image.read()
            if content:
                safe_name, mime = _validate_and_read_image(content, image.filename, image.content_type)
                image_url = upload_file_to_supabase(content, safe_name, mime)

        product = Product(
            name=clean_name,
            price=price,
            stock_quantity=stock_quantity,
            description=clean_description,
            category_id=parsed_category_id,
            image_url=image_url,
            is_active=True,
        )
        db.add(product)
        await db.commit()
        product = await _fetch_product(db, product.id)
    except HTTPException:
        await db.rollback()
        if image_url:
            delete_file_from_supabase(image_url)
        raise
    except Exception:
        await db.rollback()
        if image_url:
            delete_file_from_supabase(image_url)
        logger.exception("Failed to create product")
        raise HTTPException(status_code=500, detail="Failed to create product")

    return product


@router.put("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: int,
    name: str = Form(...),
    price: float = Form(...),
    stock_quantity: int = Form(0),
    description: Optional[str] = Form(None),
    category_id: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_db),
    admin_user: dict = Depends(get_admin_user),
):
    product = await _fetch_product(db, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    clean_name = name.strip()
    if not clean_name:
        raise HTTPException(status_code=400, detail="Product name is required")
    if price <= 0:
        raise HTTPException(status_code=400, detail="Price must be greater than zero")
    if stock_quantity < 0:
        raise HTTPException(status_code=400, detail="Quantity cannot be negative")

    parsed_category_id = _parse_optional_category_id(category_id)
    await _validate_category(db, parsed_category_id)

    clean_description = None
    if description and description.strip() and description.strip().lower() != "null":
        clean_description = description.strip()

    old_image_url = product.image_url
    new_image_url = None
    try:
        if image and image.filename:
            content = await image.read()
            if content:
                safe_name, mime = _validate_and_read_image(content, image.filename, image.content_type)
                new_image_url = upload_file_to_supabase(content, safe_name, mime)
                product.image_url = new_image_url

        product.name = clean_name
        product.price = price
        product.stock_quantity = stock_quantity
        product.description = clean_description
        product.category_id = parsed_category_id
        db.add(product)
        await db.commit()
        product = await _fetch_product(db, product.id)
    except HTTPException:
        await db.rollback()
        if new_image_url:
            delete_file_from_supabase(new_image_url)
        raise
    except Exception:
        await db.rollback()
        if new_image_url:
            delete_file_from_supabase(new_image_url)
        logger.exception("Failed to update product %s", product_id)
        raise HTTPException(status_code=500, detail="Failed to update product")

    if new_image_url and old_image_url and old_image_url != new_image_url:
        delete_file_from_supabase(old_image_url)

    return product


@router.delete("/{product_id}", response_model=dict)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    admin_user: dict = Depends(get_admin_user),
):
    try:
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalars().first()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        order_item_res = await db.execute(
            select(OrderItem.id).where(OrderItem.product_id == product_id).limit(1)
        )
        has_orders = order_item_res.first() is not None

        if has_orders:
            product.is_active = False
            db.add(product)
            await db.commit()
            message = "Product archived (referenced by existing orders)"
        else:
            image_url = product.image_url
            await db.delete(product)
            await db.commit()
            if image_url:
                delete_file_from_supabase(image_url)
            message = "Product deleted"

        return {"status": "success", "message": message}
    except HTTPException:
        raise
    except Exception:
        await db.rollback()
        logger.exception("Failed to delete product %s", product_id)
        raise HTTPException(status_code=500, detail="Failed to delete product")
