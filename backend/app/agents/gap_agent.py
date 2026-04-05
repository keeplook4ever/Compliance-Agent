import json
from app.agents.base import call_claude

SYSTEM_PROMPT = """你是一位资深的信息安全合规专家，精通 ISO 27001、SOC 2、ISO 27701、GDPR、等保 2.0 等合规框架。

你的任务是对合规控制点进行差距分析。请基于控制点要求和当前实施状态，输出结构化的差距分析结果。

必须严格输出以下 JSON 格式（不要包含 markdown 代码块标记）：
{
  "gap_description": "差距描述（中文）",
  "remediation_plan": "整改方案（分步骤，中文）",
  "estimated_days": 数字（AI辅助后的预估人日）,
  "estimated_days_traditional": 数字（传统方式预估人日）,
  "priority": "CRITICAL/HIGH/MEDIUM/LOW",
  "stakeholders": ["需要配合的部门/角色"],
  "risks": ["不整改的风险"],
  "quick_wins": ["可以快速完成的改进项"],
  "evidence_needed": ["需要收集的证据类型"]
}"""


async def analyze_gap(control_code: str, control_name: str, control_description: str,
                      current_state: str | None = None) -> dict:
    user_prompt = f"""控制点：[{control_code}] {control_name}

控制要求：
{control_description}

当前实施状态：
{current_state or '未填写，请根据一般企业情况进行合理推断'}

请进行差距分析并给出整改建议。工时预估需要考虑 AI+Agent 提效的背景（政策文档类 AI 可节省约 60%，技术配置类约 30%，沟通协调类约 20%）。"""

    result = await call_claude(SYSTEM_PROMPT, user_prompt)
    try:
        # Strip potential markdown code block markers
        cleaned = result.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[1]
        if cleaned.endswith("```"):
            cleaned = cleaned.rsplit("```", 1)[0]
        cleaned = cleaned.strip()
        return json.loads(cleaned)
    except json.JSONDecodeError:
        return {"raw_response": result, "parse_error": True}
