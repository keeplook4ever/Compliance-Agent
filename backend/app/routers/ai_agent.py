from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.framework import CheckItem, Control, Domain, CheckItemStatus
from app.schemas.framework import CompanyProfile, CheckItemOut
from app.agents.gap_agent import analyze_gap
from app.agents.estimation_agent import estimate_work
from app.agents.prefill_agent import prefill_check_item
from app.agents.base import call_claude

router = APIRouter(prefix="/api/ai", tags=["ai"])


class GapAnalysisRequest(BaseModel):
    check_item_id: int
    current_state: str | None = None


class BatchAnalysisRequest(BaseModel):
    framework_id: int


class PrefillRequest(BaseModel):
    framework_id: int
    company_profile: CompanyProfile


@router.post("/gap-analysis")
async def ai_gap_analysis(req: GapAnalysisRequest, db: AsyncSession = Depends(get_db)):
    item = await db.get(CheckItem, req.check_item_id)
    if not item:
        raise HTTPException(404, "CheckItem not found")

    control = await db.get(Control, item.control_id)

    result = await analyze_gap(
        control_code=control.code,
        control_name=control.name,
        control_description=control.description or "",
        current_state=req.current_state or item.current_state,
    )

    if not result.get("parse_error"):
        item.ai_analysis = result
        item.ai_analyzed_at = datetime.now(timezone.utc)
        item.gap_description = result.get("gap_description", item.gap_description)
        item.remediation_plan = result.get("remediation_plan", item.remediation_plan)
        item.estimated_days = result.get("estimated_days", item.estimated_days)
        item.estimated_days_traditional = result.get("estimated_days_traditional", item.estimated_days_traditional)
        if result.get("priority"):
            item.priority = result["priority"]
        if result.get("stakeholders"):
            item.stakeholders = result["stakeholders"]
        await db.flush()

    return {"check_item_id": item.id, "analysis": result}


@router.post("/estimate")
async def ai_estimate(req: GapAnalysisRequest, db: AsyncSession = Depends(get_db)):
    item = await db.get(CheckItem, req.check_item_id)
    if not item:
        raise HTTPException(404, "CheckItem not found")

    control = await db.get(Control, item.control_id)
    result = await estimate_work(
        control_code=control.code,
        control_name=control.name,
        gap_description=item.gap_description or "尚未进行差距分析",
        remediation_plan=item.remediation_plan or "尚未制定整改方案",
    )

    if not result.get("parse_error"):
        item.estimated_days = result.get("ai_assisted_days", item.estimated_days)
        item.estimated_days_traditional = result.get("traditional_days", item.estimated_days_traditional)
        await db.flush()

    return {"check_item_id": item.id, "estimation": result}


@router.post("/prefill")
async def ai_prefill(req: PrefillRequest, db: AsyncSession = Depends(get_db)):
    """Use company profile to AI-prefill all check items for a framework."""
    domain_ids = (await db.execute(
        select(Domain.id).where(Domain.framework_id == req.framework_id)
    )).scalars().all()

    if not domain_ids:
        raise HTTPException(404, "Framework has no domains")

    control_rows = (await db.execute(
        select(Control).where(Control.domain_id.in_(domain_ids))
    )).scalars().all()

    profile_dict = req.company_profile.model_dump()
    results = []
    for control in control_rows:
        items = (await db.execute(
            select(CheckItem).where(CheckItem.control_id == control.id)
        )).scalars().all()

        for item in items:
            if item.status != CheckItemStatus.NOT_STARTED:
                results.append({"check_item_id": item.id, "skipped": True, "reason": "already assessed"})
                continue

            prefill = await prefill_check_item(
                company_profile=profile_dict,
                control_code=control.code,
                control_name=control.name,
                control_description=control.description or "",
            )

            if not prefill.get("parse_error"):
                item.current_state = prefill.get("current_state")
                item.gap_description = "; ".join(prefill.get("gaps", []))
                item.stakeholders = prefill.get("stakeholders")
                item.estimated_days = prefill.get("estimated_days")
                item.ai_analysis = prefill
                item.ai_analyzed_at = datetime.now(timezone.utc)

                status_map = {
                    "NOT_STARTED": CheckItemStatus.NOT_STARTED,
                    "IN_PROGRESS": CheckItemStatus.IN_PROGRESS,
                    "IMPLEMENTED": CheckItemStatus.IMPLEMENTED,
                }
                ai_status = prefill.get("status", "NOT_STARTED")
                item.status = status_map.get(ai_status, CheckItemStatus.NOT_STARTED)

                priority_val = prefill.get("priority")
                if priority_val:
                    item.priority = priority_val

            results.append({"check_item_id": item.id, "prefill": prefill})

    await db.flush()
    return {"framework_id": req.framework_id, "prefilled": len(results), "results": results}


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    system_context: str | None = None


@router.post("/chat")
async def ai_chat(req: ChatRequest):
    """General-purpose compliance Q&A chat."""
    system_prompt = """你是一位资深企业合规专家，精通 ISO 27001、SOC 2 Type II、ISO 27701、GDPR 和等保 2.0 等合规框架。

你的职责：
1. 解答关于合规框架的技术问题
2. 分析具体控制点的要求和实施方式
3. 提供差距分析和整改建议
4. 解释法规条款和认证要求
5. 推荐最佳实践和实施策略

回答时请使用中文，条理清晰，可引用具体条款编号，给出可操作的建议。"""

    if req.system_context:
        system_prompt += f"\n\n当前上下文：\n{req.system_context}"

    # Use only the last message for simple Q&A (stateless)
    user_content = req.messages[-1].content if req.messages else ""
    if not user_content:
        return {"response": "请输入您的问题。"}

    try:
        response = await call_claude(system_prompt, user_content, max_tokens=2048)
        return {"response": response}
    except Exception as e:
        raise HTTPException(500, f"AI 服务暂时不可用: {str(e)}")
