# 企业合规管理平台

企业内部合规管理平台，支持 **SOC 2 Type II / ISO 27001 / ISO 27701 / GDPR / 等保 2.0** 五大框架，覆盖从零到首次认证的全流程规划与追踪。

AI Agent 提供差距分析、工时预估、现状智能预填等能力，相比传统方式节省 **50-85%** 的人工投入。

---

## 技术栈

| 层 | 选型 |
|---|---|
| 后端 | Python 3.12 + FastAPI + SQLAlchemy 2.0 (async) |
| 前端 | Vite + React + TypeScript + Ant Design |
| 数据库 | PostgreSQL 16 |
| 数据库迁移 | Alembic |
| AI | Anthropic Claude API（claude-sonnet-4-6） |
| 部署 | Docker Compose |

---

## 项目结构

```
Compliance-Agent/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI 入口
│   │   ├── config.py                # 配置（环境变量）
│   │   ├── database.py              # 异步 DB 连接
│   │   ├── models/                  # SQLAlchemy 模型
│   │   │   ├── framework.py         # 框架/域/控制点/检查项
│   │   │   ├── evidence.py          # 证据管理
│   │   │   ├── legal.py             # 法务任务
│   │   │   ├── task.py              # 整改任务
│   │   │   └── user.py              # 用户/角色
│   │   ├── routers/                 # API 路由
│   │   │   ├── frameworks.py
│   │   │   ├── assessments.py
│   │   │   ├── dashboard.py
│   │   │   ├── legal.py
│   │   │   ├── ai_agent.py
│   │   │   └── seed.py              # 种子数据导入
│   │   ├── agents/                  # AI Agent 模块
│   │   │   ├── base.py              # Agent 基类（Claude API 封装）
│   │   │   ├── gap_agent.py         # 差距分析 Agent
│   │   │   ├── estimation_agent.py  # 工时预估 Agent
│   │   │   └── prefill_agent.py     # 现状智能预填 Agent
│   │   ├── schemas/                 # Pydantic 输入/输出模型
│   │   ├── services/                # 业务逻辑层
│   │   └── data/                    # 框架种子数据 JSON
│   │       ├── iso27001_controls.json
│   │       └── soc2_controls.json
│   ├── alembic/                     # DB 迁移脚本
│   ├── tests/
│   ├── .env.example
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx        # 总览看板（合规评分 + 框架状态）
│   │   │   ├── FrameworkDetail.tsx  # 框架详情（控制点列表）
│   │   │   ├── GapAnalysis.tsx      # 差距分析视图
│   │   │   └── Legal.tsx            # 法务工作台
│   │   ├── components/
│   │   │   ├── ComplianceScore.tsx  # 合规分数组件
│   │   │   ├── GapCard.tsx          # 差距分析卡片
│   │   │   └── AIChat.tsx           # AI 对话面板
│   │   ├── api/                     # 后端 API 调用层
│   │   ├── stores/                  # 状态管理（Zustand）
│   │   └── types/                   # TypeScript 类型定义
│   └── Dockerfile
├── docker-compose.yml
├── Makefile
└── .env.example
```

---

## 快速启动

### 前置条件

- Docker & Docker Compose
- Anthropic API Key

### 1. 配置环境变量

```bash
cp backend/.env.example backend/.env
```

编辑 `backend/.env`，至少填写：

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
SECRET_KEY=your-random-secret-key
```

### 2. 一键启动（推荐）

```bash
make init
```

等价于启动所有服务 + 自动导入框架种子数据。完成后访问：

| 服务 | 地址 |
|------|------|
| 前端 | http://localhost:5173 |
| 后端 API | http://localhost:8000 |
| API 文档 (Swagger) | http://localhost:8000/docs |

### 3. 单独启动

```bash
# 启动所有容器
make up

# 导入种子数据（ISO 27001 + SOC 2）
make seed

# 查看日志
make logs
```

---

## 本地开发（不使用 Docker）

> 需要本地运行 PostgreSQL 并在 `backend/.env` 配置好连接串。

```bash
# 后端
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 前端（另开终端）
cd frontend
npm install
npm run dev
```

---

## 常用 Make 命令

| 命令 | 说明 |
|------|------|
| `make init` | 一键启动 + 导入所有种子数据 |
| `make up` | 启动所有 Docker 容器 |
| `make down` | 停止所有容器 |
| `make logs` | 查看实时日志 |
| `make seed` | 导入 ISO 27001 + SOC 2 种子数据 |
| `make seed-iso27001` | 单独导入 ISO 27001 |
| `make seed-soc2` | 单独导入 SOC 2 |
| `make migrate` | 运行 Alembic 数据库迁移 |
| `make backend-dev` | 本地启动后端（无 Docker） |
| `make frontend-dev` | 本地启动前端（无 Docker） |
| `make backend-shell` | 进入后端容器 Shell |

---

## 主要功能

### 合规框架管理
- 五大框架（ISO 27001 / SOC 2 / ISO 27701 / GDPR / 等保 2.0）控制点全量数据
- 每个控制点支持：当前状态、目标状态、差距描述、整改方案、优先级、负责人

### AI 差距分析
- **智能预填**：输入公司画像（行业、规模、技术栈、已有工具）后，AI 批量推断所有控制点的预期现状，节省 60% 人工
- **Gap Agent**：逐点 AI 分析，输出差距清单、整改建议、协作部门
- **工时预估 Agent**：结合 AI 提效系数，自动估算整改人日

### Dashboard 看板
- 各框架实时合规评分
- 认证进度预测（基于剩余工作量计算预计拿证日期）
- 控制点状态分布

### 法务工作台
- 法务任务管理（合同审查、DPA、隐私政策等）
- 与合规控制点双向关联
- 法务工作量按框架汇总

### AI 知识问答
- 合规知识 AI 对话（基于 Claude API）

---

## API 端点概览

```
GET    /api/health                        # 健康检查
GET    /api/frameworks                    # 框架列表（含合规评分）
GET    /api/frameworks/{id}/controls      # 框架控制点
GET    /api/dashboard/overview            # 总览数据
POST   /api/ai/gap-analysis              # AI 差距分析
POST   /api/ai/batch-analysis            # AI 批量分析
POST   /api/ai/estimate                  # AI 工时预估
POST   /api/ai/chat                      # 合规知识问答
GET    /api/legal/tasks                   # 法务任务列表
POST   /api/seed                          # 导入所有框架种子数据
```

完整文档：http://localhost:8000/docs

---

## AI 提效对比

| 方式 | 300+ 控制点现状采集 |
|------|-------------------|
| 纯人工访谈 | ~20 人日 |
| AI 画像预填（第一层） | ~8 人日（节省 60%） |
| + 自动问卷（第二层） | ~5 人日（节省 75%） |
| + 技术探测（第三层，规划中） | ~3 人日（节省 85%） |

---

## 环境变量说明

| 变量 | 必填 | 说明 |
|------|------|------|
| `DATABASE_URL` | 是 | 异步连接串（asyncpg） |
| `DATABASE_URL_SYNC` | 是 | 同步连接串（Alembic 迁移用） |
| `ANTHROPIC_API_KEY` | 是 | Anthropic API 密钥 |
| `ANTHROPIC_MODEL` | 否 | 默认 `claude-sonnet-4-6` |
| `SECRET_KEY` | 是 | JWT 签名密钥，生产环境必须随机生成 |

> 所有敏感配置通过环境变量注入，禁止硬编码到代码或提交到版本库。

---

## 认证优先级建议

```
ISO 27001 → ISO 27701（27001 扩展）
    ↕              ↕
  SOC 2        GDPR 合规
                   ↕
             等保 2.0（国内业务）
```

建议先完成 ISO 27001（基础框架），再并行推进 SOC 2 和 ISO 27701。
