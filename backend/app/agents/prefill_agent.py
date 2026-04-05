import json
from app.agents.base import call_claude

SYSTEM_PROMPT = """你是一位资深信息安全合规顾问。根据提供的公司画像信息，推断每个控制点的当前实施状态。

你的推断应该基于该类型和规模的公司通常的安全实践水平。需要具体到工具、流程、制度层面。

对每个控制点输出 JSON 格式（不要包含 markdown 代码块标记）：
{
  "current_state": "当前实现程度描述（具体到工具/流程/制度）",
  "status": "NOT_STARTED / IN_PROGRESS / IMPLEMENTED",
  "confidence": "HIGH / MEDIUM / LOW",
  "gaps": ["可能存在的差距"],
  "evidence_hints": ["建议收集的证据类型"],
  "stakeholders": ["需要确认的部门/角色"],
  "estimated_days": 数字（AI辅助下整改所需人日）,
  "priority": "CRITICAL / HIGH / MEDIUM / LOW"
}"""


async def prefill_check_item(company_profile: dict, control_code: str,
                              control_name: str, control_description: str) -> dict:
    profile_text = "\n".join(f"- {k}: {v}" for k, v in company_profile.items())

    user_prompt = f"""公司画像：
{profile_text}

控制点：[{control_code}] {control_name}
控制要求：{control_description}

请推断该公司对此控制点最可能的实现现状。"""

    result = await call_claude(SYSTEM_PROMPT, user_prompt, max_tokens=2048)
    try:
        cleaned = result.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[1]
        if cleaned.endswith("```"):
            cleaned = cleaned.rsplit("```", 1)[0]
        cleaned = cleaned.strip()
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return {"raw_response": result, "parse_error": True}
