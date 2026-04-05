from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.framework import CheckItem, Control, Domain
from app.schemas.framework import CheckItemOut, CheckItemUpdate

router = APIRouter(prefix="/api/check-items", tags=["assessments"])


@router.get("/{item_id}", response_model=CheckItemOut)
async def get_check_item(item_id: int, db: AsyncSession = Depends(get_db)):
    item = await db.get(CheckItem, item_id)
    if not item:
        raise HTTPException(404, "CheckItem not found")
    return item


@router.put("/{item_id}", response_model=CheckItemOut)
async def update_check_item(item_id: int, data: CheckItemUpdate, db: AsyncSession = Depends(get_db)):
    item = await db.get(CheckItem, item_id)
    if not item:
        raise HTTPException(404, "CheckItem not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    await db.flush()
    await db.refresh(item)
    return item


@router.get("", response_model=list[CheckItemOut])
async def list_check_items(
    framework_id: int | None = None,
    status: str | None = None,
    priority: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(CheckItem)
    if framework_id:
        domain_ids = (await db.execute(
            select(Domain.id).where(Domain.framework_id == framework_id)
        )).scalars().all()
        control_ids = (await db.execute(
            select(Control.id).where(Control.domain_id.in_(domain_ids))
        )).scalars().all()
        query = query.where(CheckItem.control_id.in_(control_ids))
    if status:
        query = query.where(CheckItem.status == status)
    if priority:
        query = query.where(CheckItem.priority == priority)

    result = await db.execute(query.order_by(CheckItem.id))
    return result.scalars().all()
