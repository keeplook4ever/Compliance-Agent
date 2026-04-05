from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.framework import Framework, Domain, Control, CheckItem, CheckItemStatus, Priority
from app.models.legal import LegalTask, LegalStatus
from app.schemas.dashboard import DashboardOverview, CertificationCard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/overview", response_model=DashboardOverview)
async def get_dashboard(db: AsyncSession = Depends(get_db)):
    frameworks = (await db.execute(select(Framework))).scalars().all()

    cards = []
    total_items_all = 0
    verified_all = 0
    total_gaps = 0
    critical_gaps = 0
    total_est_days = 0.0

    for fw in frameworks:
        domain_ids = (await db.execute(
            select(Domain.id).where(Domain.framework_id == fw.id)
        )).scalars().all()

        if not domain_ids:
            cards.append(CertificationCard(
                framework_id=fw.id, framework_name=fw.name, framework_code=fw.code,
                is_certified=fw.is_certified, completion_rate=0.0,
                total_check_items=0, verified_items=0,
                estimated_cert_date=fw.estimated_cert_date,
                estimated_remaining_days=0.0, next_audit_date=fw.next_audit_date,
            ))
            continue

        control_ids = (await db.execute(
            select(Control.id).where(Control.domain_id.in_(domain_ids))
        )).scalars().all()

        items = (await db.execute(
            select(CheckItem).where(CheckItem.control_id.in_(control_ids))
        )).scalars().all()

        total = len(items)
        verified = sum(1 for i in items if i.status == CheckItemStatus.VERIFIED)
        na = sum(1 for i in items if i.status == CheckItemStatus.NOT_APPLICABLE)
        applicable = total - na
        rate = (verified / applicable * 100) if applicable > 0 else 0.0
        remaining = sum((i.estimated_days or 0) for i in items
                       if i.status not in (CheckItemStatus.VERIFIED, CheckItemStatus.NOT_APPLICABLE))

        gaps = sum(1 for i in items if i.gap_description and i.status != CheckItemStatus.VERIFIED)
        crits = sum(1 for i in items if i.priority == Priority.CRITICAL
                    and i.status != CheckItemStatus.VERIFIED)

        total_items_all += applicable
        verified_all += verified
        total_gaps += gaps
        critical_gaps += crits
        total_est_days += remaining

        cards.append(CertificationCard(
            framework_id=fw.id, framework_name=fw.name, framework_code=fw.code,
            is_certified=fw.is_certified, completion_rate=round(rate, 1),
            total_check_items=total, verified_items=verified,
            estimated_cert_date=fw.estimated_cert_date,
            estimated_remaining_days=round(remaining, 1),
            next_audit_date=fw.next_audit_date,
        ))

    overall = (verified_all / total_items_all * 100) if total_items_all > 0 else 0.0

    legal_pending = (await db.execute(
        select(LegalTask).where(LegalTask.status.in_([LegalStatus.PENDING, LegalStatus.IN_PROGRESS]))
    )).scalars().all()

    return DashboardOverview(
        certifications=cards,
        overall_completion_rate=round(overall, 1),
        total_gaps=total_gaps,
        critical_gaps=critical_gaps,
        total_estimated_days=round(total_est_days, 1),
        legal_tasks_pending=len(legal_pending),
    )
