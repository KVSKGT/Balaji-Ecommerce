from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from core.security import get_current_user, parse_user_uuid
from db.session import get_db
from models.address import UserAddress
from schemas.address import AddressCreate, AddressResponse, AddressUpdate

router = APIRouter(prefix="/addresses", tags=["Addresses"])
MAX_SAVED_ADDRESSES = 2


@router.get("", response_model=List[AddressResponse])
async def list_addresses(
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    user_uuid = parse_user_uuid(current_user["sub"])
    result = await db.execute(
        select(UserAddress)
        .where(UserAddress.user_id == user_uuid)
        .order_by(UserAddress.created_at.asc())
    )
    return result.scalars().all()


@router.post("", response_model=AddressResponse)
async def create_address(
    payload: AddressCreate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    user_uuid = parse_user_uuid(current_user["sub"])
    count_res = await db.execute(
        select(func.count(UserAddress.id)).where(UserAddress.user_id == user_uuid)
    )
    if int(count_res.scalar() or 0) >= MAX_SAVED_ADDRESSES:
        raise HTTPException(
            status_code=400,
            detail=f"You can save at most {MAX_SAVED_ADDRESSES} addresses. Please edit or delete an existing one.",
        )

    addr = UserAddress(
        user_id=user_uuid,
        label=(payload.label or "Home").strip()[:50],
        recipient_name=payload.recipient_name.strip(),
        phone=payload.phone.strip(),
        address_line1=payload.address_line1.strip(),
        address_line2=payload.address_line2.strip() if payload.address_line2 else None,
        city=payload.city.strip(),
        state=payload.state.strip(),
        pincode=payload.pincode.strip(),
    )
    db.add(addr)
    await db.commit()
    await db.refresh(addr)
    return addr


@router.put("/{address_id}", response_model=AddressResponse)
async def update_address(
    address_id: int,
    payload: AddressUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    user_uuid = parse_user_uuid(current_user["sub"])
    result = await db.execute(
        select(UserAddress).where(
            UserAddress.id == address_id,
            UserAddress.user_id == user_uuid,
        )
    )
    addr = result.scalars().first()
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found")

    addr.label = (payload.label or addr.label or "Home").strip()[:50]
    addr.recipient_name = payload.recipient_name.strip()
    addr.phone = payload.phone.strip()
    addr.address_line1 = payload.address_line1.strip()
    addr.address_line2 = payload.address_line2.strip() if payload.address_line2 else None
    addr.city = payload.city.strip()
    addr.state = payload.state.strip()
    addr.pincode = payload.pincode.strip()
    db.add(addr)
    await db.commit()
    await db.refresh(addr)
    return addr


@router.delete("/{address_id}")
async def delete_address(
    address_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    user_uuid = parse_user_uuid(current_user["sub"])
    result = await db.execute(
        select(UserAddress).where(
            UserAddress.id == address_id,
            UserAddress.user_id == user_uuid,
        )
    )
    addr = result.scalars().first()
    if not addr:
        raise HTTPException(status_code=404, detail="Address not found")

    await db.delete(addr)
    await db.commit()
    return {"message": "Address deleted"}
