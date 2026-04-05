from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.legal import LegalTask, LegalDeliverable
from app.models.framework import Framework
from app.schemas.legal import LegalTaskCreate, LegalTaskUpdate, LegalTaskOut, LegalWorkloadSummary

router = APIRouter(prefix="/api/legal", tags=["legal"])


@router.get("/tasks", response_model=list[LegalTaskOut])
async def list_legal_tasks(
    framework_id: int | None = None,
    status: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(LegalTask)
    if framework_id:
        query = query.where(LegalTask.framework_id == framework_id)
    if status:
        query = query.where(LegalTask.status == status)
    result = await db.execute(query.order_by(LegalTask.created_at.desc()))
    return result.scalars().all()


@router.post("/tasks", response_model=LegalTaskOut)
async def create_legal_task(data: LegalTaskCreate, db: AsyncSession = Depends(get_db)):
    task = LegalTask(**data.model_dump())
    db.add(task)
    await db.flush()
    await db.refresh(task)
    return task


@router.put("/tasks/{task_id}", response_model=LegalTaskOut)
async def update_legal_task(task_id: int, data: LegalTaskUpdate, db: AsyncSession = Depends(get_db)):
    task = await db.get(LegalTask, task_id)
    if not task:
        raise HTTPException(404, "Legal task not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(task, field, value)
    await db.flush()
    await db.refresh(task)
    return task


@router.get("/workload-summary", response_model=list[LegalWorkloadSummary])
async def legal_workload_summary(db: AsyncSession = Depends(get_db)):
    frameworks = (await db.execute(select(Framework))).scalars().all()
    result = []
    for fw in frameworks:
        tasks = (await db.execute(
            select(LegalTask).where(LegalTask.framework_id == fw.id)
        )).scalars().all()
        if not tasks:
            continue
        by_cat: dict[str, int] = {}
        total_est = 0.0
        total_act = 0.0
        completed = 0
        for t in tasks:
            by_cat[t.category.value] = by_cat.get(t.category.value, 0) + 1
            total_est += t.estimated_days or 0
            total_act += t.actual_days or 0
            if t.status.value == "COMPLETED":
                completed += 1
        result.append(LegalWorkloadSummary(
            framework_id=fw.id, framework_name=fw.name,
            total_tasks=len(tasks), completed_tasks=completed,
            total_estimated_days=round(total_est, 1),
            total_actual_days=round(total_act, 1),
            by_category=by_cat,
        ))
    return result
