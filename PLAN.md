# 企业合规管理平台（Compliance Management Platform）

## Context

作为公司安全合规负责人，需要一个内部平台来：
- 持续监控 SOC 2 Type II / ISO 27001 / ISO 27701 / GDPR / 等保 2.0 五大合规框架的达标状态
- 对每个控制点做现状差距分析（目标、当前状态、差距、整改方案、预估工时、协作方）
- **公司当前状态：五大框架均未认证**，全部需要首次认证 → 平台核心场景是"从零到认证"的规划追踪
- 法务模块第一期作为可分割模块集成，第二期可独立拆分为 Legal Agent
- AI Agent 提供智能辅助 + 自动化（差距分析、工作量预估、整改建议、证据审查），人工审核确认
- 所有工时预估考虑 AI+Agent 提效背景（较传统方式缩减 30-50%）

## 实施节奏：第 1 周核心骨架 + 持续迭代

**策略**：第 1 周交付可运行的核心平台（数据模型 + AI Agent + 基础 UI），后续每周迭代补充框架数据和功能模块。

---

## ⚡ 现状数据采集：AI 提效方案（重点）

### 问题：现状数据是最大的人工瓶颈

合规平台的核心价值在于"知道我们现在在哪"。五大框架合计 300+ 控制点，每个都需要回答：
- 当前做到什么程度？
- 有哪些已有制度/工具/流程覆盖了？
- 差距在哪里？

**传统方式**：逐个控制点访谈各部门 → 每个 ~30 分钟 → 300 个 ≈ **20 人日**（灾难性瓶颈）

### AI 提效方案：三层预填 + 人工审核

#### 第一层：公司画像驱动的智能预填（节省 60%）

平台提供"公司画像问卷"（约 20 个问题），一次填写，AI 推断所有控制点的预期现状：

```
公司画像输入（示例）：
├── 行业：SaaS / 金融科技 / 电商 / ...
├── 规模：50-200 人
├── 技术栈：AWS / K8s / GitHub / ...
├── 已有安全工具：WAF? SIEM? EDR? MFA?
├── 已有制度文档：信息安全政策? 入职安全培训? ...
├── 代码管理：PR review? CI/CD? SAST?
├── 数据管理：有无数据分类? 加密? 备份策略?
├── 物理安全：自有机房? 云上? 办公室门禁?
├── 第三方管理：供应商安全评估? SLA?
└── 已通过的认证（无）
```

**AI 处理逻辑**：
```python
# 每个控制点的预填 prompt
prompt = f"""
基于以下公司画像：{company_profile}

对于控制点 [{control.code}] {control.name}：
要求：{control.description}

请推断该公司最可能的实现现状，输出：
1. current_state: 当前实现程度描述（具体到工具/流程/制度）
2. status: NOT_STARTED / PARTIAL / MOSTLY_DONE（三档预判）
3. confidence: HIGH / MEDIUM / LOW（推断置信度）
4. gaps: 可能存在的差距列表
5. evidence_hints: 建议收集的证据类型
6. stakeholders: 需要确认的部门/角色
"""
```

**输出示例**（ISO 27001 A.8.9 配置管理）：
```json
{
  "control": "A.8.9 Configuration Management",
  "current_state": "使用 Terraform + Ansible 管理基础设施配置，K8s 使用 Helm charts。但配置变更审批流程未正式文档化，无独立的配置基线库。",
  "status": "PARTIAL",
  "confidence": "MEDIUM",
  "gaps": [
    "缺少正式的配置管理政策文档",
    "配置变更审批流程未纳入 ISMS",
    "无定期配置审查机制"
  ],
  "evidence_hints": ["Terraform 仓库截图", "变更管理 PR 记录", "Helm chart 版本控制"],
  "stakeholders": ["DevOps", "SRE"]
}
```

→ **你只需审核 AI 预填结果，修改不准确的部分**，而不是从空白开始填写。

#### 第二层：部门协作问卷自动生成（节省 70% 沟通成本）

AI 根据控制点自动生成**部门定向问卷**，发给对应部门负责人填写：

```
自动生成给 DevOps 团队的问卷（约 15 个问题）：
├── 你们使用什么 CI/CD 工具？部署频率？
├── 代码合并是否要求 PR review？最少几人 approve？
├── 是否有 SAST/DAST 扫描？工具是什么？
├── 密钥管理使用什么方案？（Vault / AWS KMS / ...）
├── 日志集中到哪里？保留多久？
├── 服务器/容器有补丁管理策略吗？频率？
└── ...

自动生成给 HR 的问卷（约 8 个问题）：
├── 入职是否有安全培训？内容和频率？
├── 离职是否有权限回收 checklist？
├── 背景调查覆盖哪些岗位？
├── 保密协议签署覆盖率？
└── ...
```

**流程**：
1. AI 根据五大框架的控制点 → 按部门聚合相关问题 → 生成问卷
2. 平台内置问卷分发功能（或导出为 Google Form / 飞书表单链接）
3. 收到回复后 → AI 自动将回答映射回控制点现状字段
4. 合规负责人审核确认

#### 第三层：技术控制点自动探测（Week 3+ 迭代）

对于技术类控制点，AI Agent 可以调用 API 自动采集部分证据：

| 数据源 | 可自动采集的控制点 | 方式 |
|--------|-----------------|------|
| GitHub/GitLab API | 分支保护策略、PR review 要求、CI 配置 | API 读取 |
| AWS/GCP/Azure API | MFA 启用状态、加密配置、日志开启、网络 ACL | SDK 查询 |
| Jira/Linear API | 变更管理流程、事件响应记录 | API 读取 |
| HRIS 系统 | 培训完成率、入离职流程执行 | API 或导出 |
| MDM/EDR | 终端安全策略覆盖率 | API 查询 |

→ 技术控制点约占 40%，其中一半可自动化 → **额外节省 ~20% 人工**

### 综合提效对比

| 方式 | 300+ 控制点现状采集 | 说明 |
|------|-------------------|------|
| **纯人工** | ~20 人日 | 逐项访谈、手动记录 |
| **第一层：AI 画像预填** | ~8 人日 | 审核修改为主，节省 60% |
| **+第二层：自动问卷** | ~5 人日 | 部门自助填写，AI 回填，节省 75% |
| **+第三层：技术探测** | ~3 人日 | 技术控制点自动采集，节省 85% |

### 实施集成到 Week 1-2

| 时间 | 现状采集工作 |
|------|------------|
| **D2** | 开发公司画像问卷页面 + AI 预填接口 |
| **D3** | 你填写公司画像 → AI 批量预填 ISO 27001 + SOC 2 所有控制点 |
| **D5** | 你在 Dashboard 上审核预填结果，标记需修正项 |
| **W2** | 开发部门问卷生成 + 分发功能；补充 3 个框架的预填 |
| **W3+** | 技术探测接口集成（GitHub / 云平台 API） |

## 技术栈

| 层 | 选型 |
|---|---|
| 后端 | Python 3.12 + FastAPI |
| 前端 | Vite + React + TypeScript + Ant Design |
| 数据库 | PostgreSQL 16（dev 环境可用 SQLite） |
| ORM | SQLAlchemy 2.0 + Alembic 迁移 |
| AI | Anthropic Claude API（claude-sonnet-4-6） |
| 任务队列 | Celery + Redis（异步 AI 分析任务） |
| 认证 | JWT + RBAC |
| 部署 | Docker Compose |

---

## 一、项目结构

```
CISSP-Agent/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI 入口
│   │   ├── config.py                # 配置管理
│   │   ├── database.py              # DB 连接
│   │   ├── models/                  # SQLAlchemy 模型
│   │   │   ├── framework.py         # 框架/域/控制点/检查项
│   │   │   ├── assessment.py        # 差距评估
│   │   │   ├── evidence.py          # 证据管理
│   │   │   ├── certification.py     # 认证状态
│   │   │   ├── task.py              # 整改任务
│   │   │   ├── legal.py             # 法务任务
│   │   │   └── user.py              # 用户/角色
│   │   ├── routers/                 # API 路由
│   │   │   ├── frameworks.py
│   │   │   ├── assessments.py
│   │   │   ├── certifications.py
│   │   │   ├── dashboard.py
│   │   │   ├── evidence.py
│   │   │   ├── legal.py             # 法务模块（独立 router）
│   │   │   ├── ai_agent.py
│   │   │   ├── export.py
│   │   │   └── auth.py
│   │   ├── services/                # 业务逻辑
│   │   │   ├── gap_analysis.py
│   │   │   ├── estimation.py        # 工时预估引擎
│   │   │   ├── legal_service.py     # 法务业务（独立 service）
│   │   │   └── export_service.py
│   │   ├── agents/                  # AI Agent 模块
│   │   │   ├── base.py              # Agent 基类
│   │   │   ├── gap_agent.py         # 差距分析 Agent
│   │   │   ├── estimation_agent.py  # 工时预估 Agent
│   │   │   ├── evidence_agent.py    # 证据审查 Agent
│   │   │   ├── legal_agent.py       # 法务辅助 Agent
│   │   │   └── prompts/             # Agent 提示词模板
│   │   │       ├── gap_analysis.md
│   │   │       ├── estimation.md
│   │   │       └── legal_review.md
│   │   ├── data/                    # 框架基线数据（种子数据）
│   │   │   ├── soc2_controls.json
│   │   │   ├── iso27001_controls.json
│   │   │   ├── iso27701_controls.json
│   │   │   ├── gdpr_articles.json
│   │   │   └── mlps_controls.json   # 等保 2.0
│   │   └── schemas/                 # Pydantic schemas
│   ├── alembic/                     # DB 迁移
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx        # 总览看板
│   │   │   ├── FrameworkDetail.tsx   # 框架详情（控制点列表）
│   │   │   ├── GapAnalysis.tsx      # 差距分析视图
│   │   │   ├── Certification.tsx    # 认证状态
│   │   │   ├── Kanban.tsx           # 整改任务看板
│   │   │   ├── Legal.tsx            # 法务工作台
│   │   │   ├── Evidence.tsx         # 证据库
│   │   │   ├── AuditExport.tsx      # 审计导出
│   │   │   └── Settings.tsx
│   │   ├── components/
│   │   │   ├── ComplianceScore.tsx   # 合规分数环形图
│   │   │   ├── ControlHeatmap.tsx    # 控制点热力图
│   │   │   ├── GapCard.tsx           # 差距分析卡片
│   │   │   ├── TimelineGantt.tsx     # 甘特图
│   │   │   ├── AIChat.tsx            # AI 对话面板
│   │   │   └── LegalTaskCard.tsx     # 法务任务卡片
│   │   ├── api/                      # API 调用层
│   │   ├── stores/                   # 状态管理 (zustand)
│   │   └── types/                    # TypeScript 类型
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml
├── Makefile
└── README.md
```

---

## 二、数据库核心模型

### 2.1 框架体系

```
Framework（合规框架）
├── id, name, version, description
├── is_certified: bool          # 是否已取得认证
├── certified_date              # 取得日期
├── expiry_date                 # 有效期截止
├── next_audit_date             # 下次审计日期
├── estimated_cert_days         # 未认证时：预计拿证总人日
└── estimated_cert_date         # 未认证时：预计拿证日期

Domain（控制域/类别）
├── id, framework_id (FK), code, name, description
└── sort_order

Control（控制点）
├── id, domain_id (FK), code, name
├── description                 # 控制要求原文
├── guidance                    # 实施指南
└── is_mandatory: bool

CheckItem（检查项 — 最小粒度）
├── id, control_id (FK), code, description
├── status: enum [NOT_STARTED, IN_PROGRESS, IMPLEMENTED, VERIFIED, NOT_APPLICABLE]
├── current_state               # 当前实现描述
├── target_state                # 目标要求
├── gap_description             # 差距说明
├── remediation_plan            # 整改方案
├── estimated_days: float       # 预估整改人日（AI辅助后）
├── estimated_days_traditional: float  # 传统预估人日（对比用）
├── priority: enum [CRITICAL, HIGH, MEDIUM, LOW]
├── owner_id (FK → User)
├── stakeholders: JSON          # ["Security", "Engineering", "Legal", "HR"]
├── dependencies: JSON          # [check_item_id, ...]
├── evidence_ids: JSON
├── ai_analysis: JSON           # AI 生成的分析结果缓存
├── ai_analyzed_at: datetime
├── created_at, updated_at
└── verified_at, verified_by
```

### 2.2 证据管理

```
Evidence（证据）
├── id, title, description
├── file_path / url
├── evidence_type: enum [DOCUMENT, SCREENSHOT, CONFIG, LOG, POLICY, REPORT]
├── check_item_ids: M2M         # 关联多个检查项
├── uploaded_by, uploaded_at
├── ai_review_result: JSON      # AI 审查结论
└── is_sufficient: bool         # AI 判断是否充分
```

### 2.3 法务模块（独立表，方便拆分）

```
LegalTask（法务任务）
├── id, framework_id (FK)
├── category: enum [CONTRACT_REVIEW, PRIVACY_POLICY, DPA, RISK_ASSESSMENT,
│                    REGULATORY_MONITORING, AUDIT_RESPONSE, LEGAL_SIGNOFF]
├── title, description
├── status: enum [PENDING, IN_PROGRESS, REVIEW, COMPLETED]
├── assigned_to                  # 法务人员
├── estimated_days: float        # 预估人日
├── actual_days: float
├── related_check_items: JSON    # 关联的合规检查项
├── deliverable_description      # 交付物说明
├── due_date
├── priority
├── ai_draft: TEXT               # AI 草拟内容（合同/政策草稿）
└── created_at, updated_at

LegalDeliverable（法务交付物）
├── id, legal_task_id (FK)
├── title, file_path
├── version, status
└── reviewed_by, reviewed_at
```

### 2.4 整改任务与用户

```
RemediationTask（整改任务 — 看板用）
├── id, check_item_id (FK)
├── title, description
├── assignee_id (FK → User)
├── status: enum [TODO, IN_PROGRESS, BLOCKED, IN_REVIEW, DONE]
├── due_date, priority
├── blocked_reason
└── created_at, updated_at

User
├── id, name, email, role: enum [ADMIN, COMPLIANCE_OFFICER, CONTRIBUTOR, LEGAL, AUDITOR]
└── department
```

---

## 三、API 端点设计

### 框架管理
```
GET    /api/frameworks                    # 列出所有框架（含合规评分）
GET    /api/frameworks/{id}               # 框架详情
GET    /api/frameworks/{id}/domains       # 框架下的控制域
GET    /api/frameworks/{id}/controls      # 框架下所有控制点（含检查项）
GET    /api/frameworks/{id}/stats         # 统计数据（达标率、差距数等）
```

### 差距分析
```
GET    /api/check-items/{id}              # 检查项详情（含差距分析）
PUT    /api/check-items/{id}              # 更新检查项状态/分析
POST   /api/check-items/{id}/ai-analyze   # 触发 AI 差距分析
GET    /api/gap-summary?framework_id=     # 差距汇总报告
```

### 认证状态
```
GET    /api/certifications                # 所有认证状态总览
PUT    /api/certifications/{framework_id} # 更新认证状态
GET    /api/certifications/{id}/timeline  # 认证时间线（预计/实际）
```

### 法务模块
```
GET    /api/legal/tasks                   # 法务任务列表
POST   /api/legal/tasks                   # 创建法务任务
PUT    /api/legal/tasks/{id}              # 更新法务任务
GET    /api/legal/tasks/{id}/deliverables # 法务交付物
POST   /api/legal/ai-draft               # AI 草拟法务文件
GET    /api/legal/workload-summary        # 法务工作量汇总（按框架）
```

### AI Agent
```
POST   /api/ai/gap-analysis              # AI 差距分析（单个控制点）
POST   /api/ai/batch-analysis            # AI 批量分析
POST   /api/ai/estimate                  # AI 工时预估
POST   /api/ai/evidence-review           # AI 证据审查
POST   /api/ai/chat                      # 合规知识问答
```

### 看板 & 导出
```
GET    /api/dashboard/overview            # 总览数据
GET    /api/tasks                         # 整改任务（看板数据）
PUT    /api/tasks/{id}                    # 更新任务状态
GET    /api/export/{framework_id}/pdf     # 导出 PDF 报告
GET    /api/export/{framework_id}/excel   # 导出 Excel
GET    /api/audit-view/{token}            # 审计员只读视图（外部链接）
```

---

## 四、AI Agent 架构

```
用户操作
  ↓
FastAPI Router → Service Layer → Agent 调度
                                    ↓
                              ┌─────────────┐
                              │  Base Agent  │
                              │  (Claude API)│
                              └──────┬───────┘
                    ┌────────────┬────┴────┬──────────────┐
                    ▼            ▼         ▼              ▼
              Gap Agent    Estimation   Evidence      Legal Agent
              差距分析       工时预估    证据审查       法务辅助
```

### Agent 工作流示例（差距分析）

1. 用户选中一个控制点，点击「AI 分析」
2. 后端将控制点原文 + 用户填写的当前状态 → Gap Agent
3. Gap Agent 调用 Claude API，prompt 包含：
   - 控制要求原文（如 ISO 27001 A.5.1 信息安全政策）
   - 当前实现状态描述
   - 要求输出：差距清单、整改建议、优先级、需要协作的部门、预估人日
4. 返回结构化 JSON，写入 `check_item.ai_analysis`
5. 前端展示 AI 分析结果，用户可编辑确认

### 工时预估逻辑

```python
# 传统人日基线
base_days = control_complexity_factor * scope_factor

# AI 提效系数（按任务类型不同）
AI_EFFICIENCY = {
    "policy_drafting": 0.4,      # 政策文档：AI 可大幅提效，节省 60%
    "technical_config": 0.7,     # 技术配置：仍需人工，节省 30%
    "vendor_management": 0.8,    # 供应商管理：大量沟通，节省 20%
    "training": 0.5,             # 培训材料：AI 辅助生成，节省 50%
    "legal_review": 0.6,         # 法务审查：AI 草拟+人工审核，节省 40%
    "audit_preparation": 0.5,    # 审计准备：证据整理自动化，节省 50%
}

estimated_days = base_days * AI_EFFICIENCY[task_type]
```

---

## 五、法务在各认证中的具体工作及预估人日

| 框架 | 法务工作内容 | 传统人日 | AI辅助人日 |
|------|------------|---------|-----------|
| **ISO 27001** | 信息安全政策法务审核、供应商合同安全条款、知识产权保护、合规声明 | 15 | **9** |
| **SOC 2 Type II** | 隐私政策审查、客户合同安全附录、子处理者协议(SPA)、审计报告法务评审 | 12 | **7** |
| **ISO 27701** | DPA 起草/审核、隐私影响评估法务输入、数据主体权利流程法律意见、跨境传输法律审查(SCC) | 18 | **11** |
| **GDPR** | 隐私政策(Art.13/14)、DPA(Art.28)、DPIA法律审查、数据泄露通知法律审查、DPO任命法律意见、监管变更追踪 | 30 | **18** |
| **等保 2.0** | 安全管理制度法务审核、网络安全责任制度、应急预案法务评审、监管备案配合 | 12 | **7** |
| **合计** | | **87** | **~52** |

### 法务模块功能清单

1. **合同审查工作台** — DPA / SCC / BAA / 供应商安全条款的审查队列
2. **政策文档管理** — 隐私政策、安全政策等法务相关文档的版本控制
3. **监管变更追踪** — GDPR/等保等法规更新的监控与影响评估
4. **法务意见库** — 对合规问题的法律意见记录（可复用）
5. **法务工作量看板** — 按框架、按任务类型展示法务工作进度
6. **AI 辅助起草** — AI 根据模板和框架要求草拟合同条款/政策文档，法务审核修改

---

## 六、各框架首次认证预估时间线（全部从零开始）

**当前状态：五大框架均未认证。** 建议认证优先级和路径：

```
ISO 27001 ──→ ISO 27701（27001 扩展）
     ↕               ↕
   SOC 2         GDPR 合规
                     ↕
               等保 2.0（如有国内业务）
```

**推荐路径**：ISO 27001 先行（基础框架），然后 SOC 2（客户要求）和 ISO 27701 并行，GDPR 和等保按业务需要。

| 框架 | 控制点数 | 传统耗时 | AI辅助耗时 | 认证费用参考 | 关键依赖 |
|------|---------|---------|-----------|------------|---------|
| **ISO 27001:2022** | 93 controls | 6-9 月 | **3-5 月** | ¥15-30 万 | 需建立 ISMS，文档量大，AI 提效显著 |
| **SOC 2 Type II** | ~60 criteria | 6-12 月 | **4-6 月** | $20-50K | Type I 可先 3 月达成，Type II 需 3-6 月运行期 |
| **ISO 27701** | ~50 扩展 | 3-4 月 | **2-3 月** | ¥8-15 万 | **前提：ISO 27001 已建立** |
| **GDPR** | ~99 条款 | 4-6 月 | **2-4 月** | 内部成本为主 | 技术+法务并行，需 DPO |
| **等保 2.0** | 视等级 | 3-6 月 | **2-4 月** | ¥10-25 万 | 需配合测评机构，部分周期不可压缩 |

### 认证进度公式（Dashboard 实时展示）

```python
# 框架整体完成度
completion_rate = verified_items / total_items * 100

# 预计拿证日期 = 今天 + 剩余工作人日 / 并行度
remaining_days = Σ(未完成 check_item.estimated_days)
parallel_factor = team_size * 0.6  # 考虑并行度
estimated_cert_date = today + remaining_days / parallel_factor

# 未来拿到认证后，差距弥补人日
gap_remediation_days = Σ(有差距的 check_item.estimated_days)
```

---

## 七、实施分期（1 周核心 + 持续迭代）

### Week 1：核心骨架（5 个工作日）

**目标：可运行的合规平台骨架，覆盖 ISO 27001 + SOC 2 两大框架，AI Agent 可用**

| 天 | 开发任务 | 交付物 |
|----|---------|--------|
| **D1** | 项目脚手架（FastAPI + Vite + Docker + DB）+ 数据模型 + Alembic 迁移 | 可启动的前后端 + 空数据库 |
| **D2** | AI 生成 ISO 27001 + SOC 2 种子数据 JSON + 入库 + 框架 CRUD API + **公司画像问卷接口** | 两大框架控制点可查询 + 画像输入入口 |
| **D3** | 框架浏览页 + 控制点列表 + 差距分析 CRUD + **AI 现状预填接口**（画像→批量预填） | 填完画像后 AI 自动预填所有控制点现状 |
| **D4** | AI Gap Agent + 工时预估 Agent 集成（Claude API）| 点击"AI 分析"可自动生成差距分析和工时预估 |
| **D5** | Dashboard 总览（合规评分 + 框架状态卡片 + 认证时间线）+ 联调 | 可用的 MVP，含 AI 预填的现状数据 |

**Week 1 不做的事（推到迭代）**：法务模块、证据管理、Kanban、导出、RBAC、高级可视化

### Week 2 迭代：补充框架 + 认证规划

| 任务 | 人日 |
|------|-----|
| ISO 27701 + GDPR + 等保 2.0 种子数据生成入库 | 1.5 |
| 认证状态管理（预计拿证时间、里程碑） | 1 |
| AI 批量分析（一键分析整个框架所有控制点） | 1 |
| 现状数据预填（AI 根据公司类型生成典型现状模板） | 1 |
| Bug 修复 + UI 完善 | 0.5 |

### Week 3 迭代：法务 + 任务管理

| 任务 | 人日 |
|------|-----|
| 法务模块（任务 CRUD + 框架关联 + 工作量看板） | 2 |
| Kanban 看板（整改任务拖拽管理） | 1.5 |
| 用户认证 + RBAC（Admin/Compliance/Legal/Auditor） | 1 |
| 导出功能（PDF/Excel 合规报告） | 0.5 |

### Week 4 迭代：证据 + 审计支持

| 任务 | 人日 |
|------|-----|
| 证据管理（上传/关联控制点/AI 审查） | 2 |
| 审计员只读外部链接 | 0.5 |
| 法务 AI 辅助起草 | 1 |
| 甘特图时间线 + 控制点热力图 | 1.5 |

### 后续：法务 Agent 独立化 + 高级功能

- 法务模块拆分为独立 Legal Agent 服务
- 持续监控集成（连接云平台 API 自动采集证据）
- 多租户支持（如需服务多个 BU）
- 自动化工作流（整改到期提醒、审计日期通知）
- 监管变更自动追踪

---

## 九、验证方案

### Week 1 交付验收（D5）
1. **启动验证** — `docker-compose up` 一键启动前后端 + 数据库
2. **种子数据** — ISO 27001（93 控制点）和 SOC 2 数据完整加载
3. **核心流程** — 选择 ISO 27001 A.5.1 → 填写当前状态 → 点击 AI 分析 → 确认输出差距分析 + 工时预估
4. **Dashboard** — 合规评分正确计算，框架状态卡片展示，认证时间线可见

### 后续迭代验收
5. **法务模块** — 创建法务任务、关联控制点、查看法务工作量汇总
6. **导出** — 生成 PDF/Excel 报告，检查内容完整性
7. **RBAC** — 审计员角色只能查看，不能编辑
8. **证据管理** — 上传文件关联控制点，AI 审查给出是否充分判定

---

## 十、关键文件清单（实施时需修改/创建）

**后端核心：**
- `backend/app/main.py` — FastAPI 应用入口
- `backend/app/models/*.py` — 全部数据模型
- `backend/app/routers/*.py` — API 路由
- `backend/app/agents/*.py` — AI Agent 实现
- `backend/app/agents/prompts/*.md` — Agent 提示词
- `backend/app/data/*.json` — 框架种子数据

**前端核心：**
- `frontend/src/pages/Dashboard.tsx` — 总览看板
- `frontend/src/pages/FrameworkDetail.tsx` — 框架详情
- `frontend/src/pages/GapAnalysis.tsx` — 差距分析
- `frontend/src/pages/Legal.tsx` — 法务工作台
- `frontend/src/components/*.tsx` — 可复用组件
