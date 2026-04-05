"""
Seed data loader — loads framework JSON files into the database.
POST /api/seed  → load all framework JSON files
POST /api/seed/{code}  → load one framework by code (e.g. ISO27001, SOC2)
"""
import json
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.framework import Framework, Domain, Control, CheckItem

router = APIRouter(prefix="/api/seed", tags=["seed"])

DATA_DIR = Path(__file__).parent.parent / "data"

FRAMEWORK_FILES = {
    "ISO27001": DATA_DIR / "iso27001_controls.json",
    "SOC2": DATA_DIR / "soc2_controls.json",
}


async def _load_framework_file(path: Path, db: AsyncSession) -> dict:
    with open(path, encoding="utf-8") as f:
        data = json.load(f)

    fw_data = data["framework"]
    code = fw_data["code"]

    # Check if already exists
    existing = (await db.execute(
        select(Framework).where(Framework.code == code)
    )).scalar_one_or_none()

    if existing:
        return {"code": code, "status": "skipped", "reason": "already exists"}

    framework = Framework(
        name=fw_data["name"],
        code=code,
        version=fw_data.get("version"),
        description=fw_data.get("description"),
        is_certified=False,
    )
    db.add(framework)
    await db.flush()

    domain_count = 0
    control_count = 0
    item_count = 0

    for sort_idx, domain_data in enumerate(data.get("domains", [])):
        domain = Domain(
            framework_id=framework.id,
            code=domain_data["code"],
            name=domain_data["name"],
            description=domain_data.get("description"),
            sort_order=sort_idx,
        )
        db.add(domain)
        await db.flush()
        domain_count += 1

        for ctrl_data in domain_data.get("controls", []):
            control = Control(
                domain_id=domain.id,
                code=ctrl_data["code"],
                name=ctrl_data["name"],
                description=ctrl_data.get("description"),
                guidance=ctrl_data.get("guidance"),
                is_mandatory=ctrl_data.get("is_mandatory", True),
            )
            db.add(control)
            await db.flush()
            control_count += 1

            # Create one CheckItem per Control (main check item)
            check_item = CheckItem(
                control_id=control.id,
                code=ctrl_data["code"] + ".CI",
                description=ctrl_data.get("description"),
            )
            db.add(check_item)
            item_count += 1

            # Also create sub-items if specified
            for sub_idx, sub_data in enumerate(ctrl_data.get("check_items", [])):
                sub_item = CheckItem(
                    control_id=control.id,
                    code=f"{ctrl_data['code']}.{sub_idx + 1}",
                    description=sub_data.get("description"),
                )
                db.add(sub_item)
                item_count += 1

    await db.flush()
    return {
        "code": code,
        "status": "loaded",
        "framework_id": framework.id,
        "domains": domain_count,
        "controls": control_count,
        "check_items": item_count,
    }


@router.post("")
async def seed_all(db: AsyncSession = Depends(get_db)):
    """Load all framework seed data files."""
    results = []
    for code, path in FRAMEWORK_FILES.items():
        if not path.exists():
            results.append({"code": code, "status": "skipped", "reason": "file not found"})
            continue
        result = await _load_framework_file(path, db)
        results.append(result)
    await db.flush()
    return {"seeded": results}


@router.post("/{code}")
async def seed_framework(code: str, db: AsyncSession = Depends(get_db)):
    """Load a single framework seed data file by code."""
    code_upper = code.upper()
    path = FRAMEWORK_FILES.get(code_upper)
    if not path:
        raise HTTPException(404, f"No seed file for framework code '{code_upper}'")
    if not path.exists():
        raise HTTPException(404, f"Seed file not found: {path.name}")
    result = await _load_framework_file(path, db)
    return result
