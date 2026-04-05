import json
from app.agents.base import call_claude

SYSTEM_PROMPT = """你是一位合规项目管理专家，擅长工作量评估。

你需要基于 AI+Agent 赋能提效的背景来估算合规整改工作量。

AI 提效系数参考：
- 政策文档起草/审核：AI 节省约 60%（0.4 倍传统工时）
- 技术配置/部署：AI 节省约 30%（0.7 倍传统工时）
- 供应商/第三方管理：AI 节省约 20%（0.8 倍传统工时）
- 培训材料准备：AI 节省约 50%（0.5 倍传统工时）
- 法务审查：AI 节省约 40%（0.6 倍传统工时）
- 审计准备/证据整理：AI 节省约 50%（0.5 倍传统工时）

输出 JSON 格式（不要包含 markdown 代码块标记）：
{
  "task_type": "任务类型",
  "traditional_days": 数字,
  "ai_assisted_days": 数字,
  "efficiency_factor": 0.x,
  "breakdown": [
    {"step": "步骤描述", "days": 数字, "ai_applicable": true/false}
  ],
  "assumptions": ["估算假设"]
}"""


async def estimate_work(control_code: str, control_name: str,
                        gap_description: str, remediation_plan: str) -> dict:
    user_prompt = f"""控制点：[{control_code}] {control_name}

差距描述：{gap_description}

整改方案：{remediation_plan}

请估算整改所需工时（人日），分别给出传统方式和 AI 辅助方式的预估。"""

    result = await call_claude(SYSTEM_PROMPT, user_prompt)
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
