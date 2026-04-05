from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func as sqlfunc
from app.database import get_db
from app.models.framework import Framework, Domain, Control, CheckItem, CheckItemStatus, Priority
from app.schemas.framework import (
    FrameworkOut, FrameworkStats, DomainOut, ControlOut,
    CheckItemOut, CheckItemUpdate,
)

router = APIRouter(prefix="/api/frameworks", tags=["frameworks"])


@router.get("", response_model=list[FrameworkOut])
async def list_frameworks(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Framework).order_by(Framework.id))
    return result.scalars().all()


@router.get("/{framework_id}", response_model=FrameworkOut)
async def get_framework(framework_id: int, db: AsyncSession = Depends(get_db)):
    fw = await db.get(Framework, framework_id)
    if not fw:
        raise HTTPException(404, "Framework not found")
    return fw


@router.get("/{framework_id}/domains", response_model=list[DomainOut])
async def list_domains(framework_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Domain).where(Domain.framework_id == framework_id).order_by(Domain.sort_order)
    )
    return result.scalars().all()


@router.get("/{framework_id}/controls")
async def list_controls_with_items(framework_id: int, db: AsyncSession = Depends(get_db)):
    domains = await db.execute(
        select(Domain).where(Domain.framework_id == framework_id).order_by(Domain.sort_order)
    )
    domains = domains.scalars().all()

    result = []
    for domain in domains:
        controls = await db.execute(
            select(Control).where(Control.domain_id == domain.id).order_by(Control.code)
        )
        controls = controls.scalars().all()
        domain_data = {
            "domain": DomainOut.model_validate(domain).model_dump(),
            "controls": [],
        }
        for ctrl in controls:
            items = await db.execute(
                select(CheckItem).where(CheckItem.control_id == ctrl.id).order_by(CheckItem.code)
            )
            items = items.scalars().all()
            domain_data["controls"].append({
                "control": ControlOut.model_validate(ctrl).model_dump(),
                "check_items": [CheckItemOut.model_validate(i).model_dump() for i in items],
            })
        result.append(domain_data)
    return result


@router.get("/{framework_id}/stats", response_model=FrameworkStats)
async def get_framework_stats(framework_id: int, db: AsyncSession = Depends(get_db)):
    fw = await db.get(Framework, framework_id)
    if not fw:
        raise HTTPException(404, "Framework not found")

    domain_ids = (await db.execute(
        select(Domain.id).where(Domain.framework_id == framework_id)
    )).scalars().all()

    if not domain_ids:
        return FrameworkStats(
            framework_id=framework_id, framework_name=fw.name,
            total_controls=0, total_check_items=0, verified=0, implemented=0,
            in_progress=0, not_started=0, not_applicable=0,
            completion_rate=0.0, estimated_remaining_days=0.0,
        )

    control_ids = (await db.execute(
        select(Control.id).where(Control.domain_id.in_(domain_ids))
    )).scalars().all()

    total_controls = len(control_ids)
    if not control_ids:
        return FrameworkStats(
            framework_id=framework_id, framework_name=fw.name,
            total_controls=0, total_check_items=0, verified=0, implemented=0,
            in_progress=0, not_started=0, not_applicable=0,
            completion_rate=0.0, estimated_remaining_days=0.0,
        )

    items = (await db.execute(
        select(CheckItem).where(CheckItem.control_id.in_(control_ids))
    )).scalars().all()

    total = len(items)
    counts = {s: 0 for s in CheckItemStatus}
    remaining_days = 0.0
    for item in items:
        counts[item.status] += 1
        if item.status not in (CheckItemStatus.VERIFIED, CheckItemStatus.NOT_APPLICABLE):
            remaining_days += (item.estimated_days or 0)

    applicable = total - counts[CheckItemStatus.NOT_APPLICABLE]
    completion_rate = (counts[CheckItemStatus.VERIFIED] / applicable * 100) if applicable > 0 else 0.0

    return FrameworkStats(
        framework_id=framework_id,
        framework_name=fw.name,
        total_controls=total_controls,
        total_check_items=total,
        verified=counts[CheckItemStatus.VERIFIED],
        implemented=counts[CheckItemStatus.IMPLEMENTED],
        in_progress=counts[CheckItemStatus.IN_PROGRESS],
        not_started=counts[CheckItemStatus.NOT_STARTED],
        not_applicable=counts[CheckItemStatus.NOT_APPLICABLE],
        completion_rate=round(completion_rate, 1),
        estimated_remaining_days=round(remaining_days, 1),
    )
