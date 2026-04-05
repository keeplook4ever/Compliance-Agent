"""initial schema

Revision ID: 001
Revises:
Create Date: 2026-04-04

"""
from alembic import op
import sqlalchemy as sa

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # users
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("hashed_password", sa.String(255), nullable=False),
        sa.Column("role", sa.Enum("ADMIN", "COMPLIANCE_OFFICER", "CONTRIBUTOR", "LEGAL", "AUDITOR",
                                  name="userrole"), nullable=False, server_default="CONTRIBUTOR"),
        sa.Column("department", sa.String(100)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    # frameworks
    op.create_table(
        "frameworks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("code", sa.String(50), nullable=False, unique=True),
        sa.Column("version", sa.String(50)),
        sa.Column("description", sa.Text),
        sa.Column("is_certified", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("certified_date", sa.Date()),
        sa.Column("expiry_date", sa.Date()),
        sa.Column("next_audit_date", sa.Date()),
        sa.Column("estimated_cert_days", sa.Float()),
        sa.Column("estimated_cert_date", sa.Date()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_frameworks_code", "frameworks", ["code"], unique=True)

    # domains
    op.create_table(
        "domains",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("framework_id", sa.Integer(), sa.ForeignKey("frameworks.id"), nullable=False),
        sa.Column("code", sa.String(50), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
    )

    # controls
    op.create_table(
        "controls",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("domain_id", sa.Integer(), sa.ForeignKey("domains.id"), nullable=False),
        sa.Column("code", sa.String(50), nullable=False),
        sa.Column("name", sa.String(300), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("guidance", sa.Text),
        sa.Column("is_mandatory", sa.Boolean(), nullable=False, server_default="true"),
    )

    # check_items
    op.create_table(
        "check_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("control_id", sa.Integer(), sa.ForeignKey("controls.id"), nullable=False),
        sa.Column("code", sa.String(50), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("status", sa.Enum(
            "NOT_STARTED", "IN_PROGRESS", "IMPLEMENTED", "VERIFIED", "NOT_APPLICABLE",
            name="checkitemstatus"
        ), nullable=False, server_default="NOT_STARTED"),
        sa.Column("current_state", sa.Text),
        sa.Column("target_state", sa.Text),
        sa.Column("gap_description", sa.Text),
        sa.Column("remediation_plan", sa.Text),
        sa.Column("estimated_days", sa.Float()),
        sa.Column("estimated_days_traditional", sa.Float()),
        sa.Column("priority", sa.Enum("CRITICAL", "HIGH", "MEDIUM", "LOW", name="priority")),
        sa.Column("owner_id", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("stakeholders", sa.JSON),
        sa.Column("dependencies", sa.JSON),
        sa.Column("ai_analysis", sa.JSON),
        sa.Column("ai_analyzed_at", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("verified_at", sa.DateTime(timezone=True)),
        sa.Column("verified_by", sa.Integer(), sa.ForeignKey("users.id")),
    )

    # evidences
    op.create_table(
        "evidences",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("file_path", sa.String(500)),
        sa.Column("url", sa.String(500)),
        sa.Column("evidence_type", sa.Enum(
            "DOCUMENT", "SCREENSHOT", "CONFIG", "LOG", "POLICY", "REPORT",
            name="evidencetype"
        ), nullable=False),
        sa.Column("check_item_ids", sa.JSON),
        sa.Column("uploaded_by", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("ai_review_result", sa.JSON),
        sa.Column("is_sufficient", sa.Boolean()),
    )

    # legal_tasks
    op.create_table(
        "legal_tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("framework_id", sa.Integer(), sa.ForeignKey("frameworks.id")),
        sa.Column("category", sa.Enum(
            "CONTRACT_REVIEW", "PRIVACY_POLICY", "DPA", "RISK_ASSESSMENT",
            "REGULATORY_MONITORING", "AUDIT_RESPONSE", "LEGAL_SIGNOFF",
            name="legalcategory"
        ), nullable=False),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("status", sa.Enum(
            "PENDING", "IN_PROGRESS", "REVIEW", "COMPLETED",
            name="legalstatus"
        ), nullable=False, server_default="PENDING"),
        sa.Column("assigned_to", sa.String(100)),
        sa.Column("estimated_days", sa.Float()),
        sa.Column("actual_days", sa.Float()),
        sa.Column("related_check_items", sa.JSON),
        sa.Column("deliverable_description", sa.Text),
        sa.Column("due_date", sa.Date()),
        sa.Column("priority", sa.String(20)),
        sa.Column("ai_draft", sa.Text),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # legal_deliverables
    op.create_table(
        "legal_deliverables",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("legal_task_id", sa.Integer(), sa.ForeignKey("legal_tasks.id"), nullable=False),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("file_path", sa.String(500)),
        sa.Column("version", sa.String(50)),
        sa.Column("status", sa.String(50)),
        sa.Column("reviewed_by", sa.String(100)),
        sa.Column("reviewed_at", sa.DateTime(timezone=True)),
    )

    # remediation_tasks
    op.create_table(
        "remediation_tasks",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("check_item_id", sa.Integer(), sa.ForeignKey("check_items.id")),
        sa.Column("title", sa.String(300), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("assignee_id", sa.Integer(), sa.ForeignKey("users.id")),
        sa.Column("status", sa.Enum(
            "TODO", "IN_PROGRESS", "BLOCKED", "IN_REVIEW", "DONE",
            name="taskstatus"
        ), nullable=False, server_default="TODO"),
        sa.Column("due_date", sa.Date()),
        sa.Column("priority", sa.String(20)),
        sa.Column("blocked_reason", sa.Text),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("remediation_tasks")
    op.drop_table("legal_deliverables")
    op.drop_table("legal_tasks")
    op.drop_table("evidences")
    op.drop_table("check_items")
    op.drop_table("controls")
    op.drop_table("domains")
    op.drop_table("frameworks")
    op.drop_table("users")
    op.execute("DROP TYPE IF EXISTS userrole")
    op.execute("DROP TYPE IF EXISTS checkitemstatus")
    op.execute("DROP TYPE IF EXISTS priority")
    op.execute("DROP TYPE IF EXISTS evidencetype")
    op.execute("DROP TYPE IF EXISTS legalcategory")
    op.execute("DROP TYPE IF EXISTS legalstatus")
    op.execute("DROP TYPE IF EXISTS taskstatus")
