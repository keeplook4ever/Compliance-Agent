import { useEffect, useState, useCallback } from 'react'
import {
  Space, Typography, Card, Table, Tag, Button, Select,
  Progress, Badge, Drawer, Form, Input, Row, Col,
  Statistic, message, Spin, Alert, Modal, Divider, Tooltip,
} from 'antd'
import {
  RobotOutlined, EditOutlined, ExclamationCircleOutlined,
  ClockCircleOutlined, CheckOutlined, BulbOutlined,
} from '@ant-design/icons'
import type { CheckItem, CheckItemStatus, Priority, Framework, CompanyProfile } from '../types'
import {
  getFrameworks, listCheckItems, updateCheckItem,
  aiGapAnalysis, aiPrefill,
} from '../api'

const { Title, Text, Paragraph } = Typography
const { Option } = Select

const STATUS_COLORS: Record<CheckItemStatus, string> = {
  NOT_STARTED: 'default',
  IN_PROGRESS: 'processing',
  IMPLEMENTED: 'success',
  VERIFIED:    'success',
  NOT_APPLICABLE: 'warning',
}
const STATUS_LABELS: Record<CheckItemStatus, string> = {
  NOT_STARTED: '未开始',
  IN_PROGRESS: '进行中',
  IMPLEMENTED: '已实施',
  VERIFIED:    '已验证',
  NOT_APPLICABLE: '不适用',
}
const PRIORITY_COLORS: Record<Priority, string> = {
  CRITICAL: 'red',
  HIGH: 'orange',
  MEDIUM: 'gold',
  LOW: 'green',
}
const PRIORITY_LABELS: Record<Priority, string> = {
  CRITICAL: '严重',
  HIGH: '高',
  MEDIUM: '中',
  LOW: '低',
}

const DEFAULT_PROFILE: CompanyProfile = {
  industry: 'SaaS / 软件即服务',
  employee_count: '50-200人',
  tech_stack: ['AWS', 'Kubernetes', 'GitHub', 'PostgreSQL'],
  cloud_providers: ['AWS'],
  security_tools: ['WAF', 'MFA'],
  existing_policies: ['信息安全基础政策'],
  code_management: ['PR Review', 'CI/CD', 'GitHub Actions'],
  data_management: ['数据加密传输（TLS）', '数据库定期备份'],
  physical_security: '全云上部署，无自有机房',
  third_party_management: '有供应商清单，无正式安全评估流程',
  additional_context: '处于快速成长阶段，重视安全合规，计划本年度完成 ISO 27001 首次认证。',
}

function PrefillModal({
  frameworkId,
  onClose,
  onComplete,
}: {
  frameworkId: number
  onClose: () => void
  onComplete: () => void
}) {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    const values = await form.validateFields()
    const profile: CompanyProfile = {
      ...values,
      tech_stack: values.tech_stack ? values.tech_stack.split(',').map((s: string) => s.trim()) : [],
      cloud_providers: values.cloud_providers ? values.cloud_providers.split(',').map((s: string) => s.trim()) : [],
      security_tools: values.security_tools ? values.security_tools.split(',').map((s: string) => s.trim()) : [],
      existing_policies: values.existing_policies ? values.existing_policies.split(',').map((s: string) => s.trim()) : [],
      code_management: values.code_management ? values.code_management.split(',').map((s: string) => s.trim()) : [],
      data_management: values.data_management ? values.data_management.split(',').map((s: string) => s.trim()) : [],
    }
    setLoading(true)
    try {
      const result = await aiPrefill(frameworkId, profile)
      message.success(`AI 预填完成：共处理 ${result.prefilled} 个检查项`)
      onComplete()
      onClose()
    } catch {
      message.error('AI 预填失败，请检查 Anthropic API Key 是否已配置')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      title={
        <Space>
          <RobotOutlined />
          AI 公司画像预填 — 批量推断当前状态
        </Space>
      }
      open
      onCancel={onClose}
      onOk={handleSubmit}
      confirmLoading={loading}
      okText="开始 AI 预填"
      width={700}
    >
      <Alert
        message="AI 将根据公司画像，批量推断所有控制点的当前实施状态（跳过已评估的项目）"
        description="预填结果供参考，请在差距分析页审核并修正不准确的内容。平均节省 60% 的人工调研时间。"
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          ...DEFAULT_PROFILE,
          tech_stack: DEFAULT_PROFILE.tech_stack.join(', '),
          cloud_providers: DEFAULT_PROFILE.cloud_providers.join(', '),
          security_tools: DEFAULT_PROFILE.security_tools.join(', '),
          existing_policies: DEFAULT_PROFILE.existing_policies.join(', '),
          code_management: DEFAULT_PROFILE.code_management.join(', '),
          data_management: DEFAULT_PROFILE.data_management.join(', '),
        }}
      >
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="industry" label="行业" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="employee_count" label="员工规模" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="tech_stack" label="技术栈（逗号分隔）">
              <Input placeholder="AWS, Kubernetes, GitHub..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="cloud_providers" label="云服务商（逗号分隔）">
              <Input placeholder="AWS, GCP, Azure..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="security_tools" label="已有安全工具（逗号分隔）">
              <Input placeholder="WAF, SIEM, EDR, MFA..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="existing_policies" label="已有制度文档（逗号分隔）">
              <Input placeholder="信息安全政策, 隐私政策..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="code_management" label="代码管理（逗号分隔）">
              <Input placeholder="PR Review, CI/CD, SAST..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="data_management" label="数据管理（逗号分隔）">
              <Input placeholder="数据加密, 备份, 数据分类..." />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="physical_security" label="物理安全">
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="third_party_management" label="第三方管理">
              <Input />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="additional_context" label="补充说明">
              <Input.TextArea rows={2} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  )
}

export default function GapAnalysis() {
  const [frameworks, setFrameworks] = useState<Framework[]>([])
  const [selectedFwId, setSelectedFwId] = useState<number | null>(null)
  const [items, setItems] = useState<CheckItem[]>([])
  const [loading, setLoading] = useState(false)
  const [analyzingId, setAnalyzingId] = useState<number | null>(null)
  const [editItem, setEditItem] = useState<CheckItem | null>(null)
  const [showPrefill, setShowPrefill] = useState(false)
  const [form] = Form.useForm()
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [priorityFilter, setPriorityFilter] = useState<string>('')

  useEffect(() => {
    getFrameworks().then(fws => {
      setFrameworks(fws)
      if (fws.length > 0) setSelectedFwId(fws[0].id)
    })
  }, [])

  const loadItems = useCallback(async () => {
    if (!selectedFwId) return
    setLoading(true)
    try {
      const data = await listCheckItems({
        framework_id: selectedFwId,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
      })
      setItems(data)
    } catch {
      message.error('加载检查项失败')
    } finally {
      setLoading(false)
    }
  }, [selectedFwId, statusFilter, priorityFilter])

  useEffect(() => { loadItems() }, [loadItems])

  const handleAnalyze = async (item: CheckItem) => {
    setAnalyzingId(item.id)
    try {
      const result = await aiGapAnalysis(item.id, item.current_state ?? undefined)
      if (!result.analysis.parse_error) {
        message.success('AI 分析完成')
        await loadItems()
      } else {
        message.warning('AI 返回内容解析失败')
      }
    } catch {
      message.error('AI 分析失败')
    } finally {
      setAnalyzingId(null)
    }
  }

  const handleSave = async () => {
    if (!editItem) return
    const values = await form.validateFields()
    try {
      await updateCheckItem(editItem.id, values)
      message.success('保存成功')
      setEditItem(null)
      await loadItems()
    } catch {
      message.error('保存失败')
    }
  }

  const gapItems = items.filter(i =>
    i.gap_description || i.status === 'NOT_STARTED' || i.status === 'IN_PROGRESS'
  )
  const withAI = items.filter(i => i.ai_analyzed_at).length
  const criticalCount = items.filter(i => i.priority === 'CRITICAL').length
  const totalDays = items.reduce((sum, i) => sum + (i.estimated_days ?? 0), 0)

  const columns = [
    {
      title: '检查项',
      dataIndex: 'code',
      width: 130,
      render: (code: string) => <Text code style={{ fontSize: 12 }}>{code}</Text>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      ellipsis: true,
      render: (t: string) => <Text style={{ fontSize: 13 }}>{t || '-'}</Text>,
    },
    {
      title: '当前状态',
      dataIndex: 'current_state',
      width: 200,
      ellipsis: true,
      render: (t: string) => t ? (
        <Text style={{ fontSize: 12 }} type="secondary">{t}</Text>
      ) : (
        <Text type="secondary" style={{ fontSize: 12, fontStyle: 'italic' }}>未填写</Text>
      ),
    },
    {
      title: '差距',
      dataIndex: 'gap_description',
      width: 200,
      ellipsis: true,
      render: (t: string) => t ? (
        <Text style={{ fontSize: 12, color: '#f5222d' }}>{t}</Text>
      ) : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: CheckItemStatus) => (
        <Badge
          status={STATUS_COLORS[s] as 'default' | 'processing' | 'success' | 'warning' | 'error'}
          text={STATUS_LABELS[s]}
        />
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      width: 80,
      render: (p: Priority | null) =>
        p ? <Tag color={PRIORITY_COLORS[p]}>{PRIORITY_LABELS[p]}</Tag> : '-',
    },
    {
      title: '预估(人日)',
      dataIndex: 'estimated_days',
      width: 100,
      render: (d: number | null) => d ? (
        <Space size={4}>
          <ClockCircleOutlined style={{ fontSize: 12 }} />
          <Text style={{ fontSize: 13 }}>{d}</Text>
        </Space>
      ) : '-',
    },
    {
      title: 'AI',
      dataIndex: 'ai_analyzed_at',
      width: 50,
      render: (t: string | null) => t ? (
        <Tooltip title={`AI 已分析：${new Date(t).toLocaleDateString()}`}>
          <RobotOutlined style={{ color: '#1677ff' }} />
        </Tooltip>
      ) : null,
    },
    {
      title: '操作',
      width: 140,
      render: (_: unknown, record: CheckItem) => (
        <Space size={4}>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => { setEditItem(record); form.setFieldsValue(record) }}
          />
          <Button
            size="small"
            icon={<RobotOutlined />}
            loading={analyzingId === record.id}
            onClick={() => handleAnalyze(record)}
            type="primary"
            ghost
          >
            AI分析
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={20}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>差距分析</Title>
          <Text type="secondary">查看合规差距，触发 AI 差距分析与工时预估</Text>
        </div>
        <Space wrap>
          <Select
            style={{ width: 200 }}
            value={selectedFwId}
            onChange={setSelectedFwId}
            placeholder="选择框架"
          >
            {frameworks.map(fw => <Option key={fw.id} value={fw.id}>{fw.name}</Option>)}
          </Select>
          <Select
            style={{ width: 120 }}
            value={statusFilter}
            onChange={setStatusFilter}
            placeholder="状态"
            allowClear
            onClear={() => setStatusFilter('')}
          >
            {Object.entries(STATUS_LABELS).map(([k, v]) => <Option key={k} value={k}>{v}</Option>)}
          </Select>
          <Select
            style={{ width: 100 }}
            value={priorityFilter}
            onChange={setPriorityFilter}
            placeholder="优先级"
            allowClear
            onClear={() => setPriorityFilter('')}
          >
            {Object.entries(PRIORITY_LABELS).map(([k, v]) => <Option key={k} value={k}>{v}</Option>)}
          </Select>
          {selectedFwId && (
            <Button
              icon={<RobotOutlined />}
              type="primary"
              onClick={() => setShowPrefill(true)}
            >
              AI 画像预填
            </Button>
          )}
        </Space>
      </div>

      {/* Summary */}
      <Row gutter={16}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="检查项总数" value={items.length} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="有差距项" value={gapItems.length} valueStyle={{ color: '#fa8c16' }}
              prefix={<ExclamationCircleOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="高危差距" value={criticalCount} valueStyle={{ color: '#f5222d' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="预估总工时" value={totalDays.toFixed(1)} suffix="人日"
              prefix={<ClockCircleOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
      </Row>

      {/* AI coverage */}
      {items.length > 0 && (
        <Card size="small">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <Space>
              <RobotOutlined style={{ color: '#1677ff' }} />
              <Text>AI 分析覆盖率</Text>
            </Space>
            <Text strong>{withAI}/{items.length}</Text>
          </div>
          <Progress
            percent={Math.round(withAI / items.length * 100)}
            strokeColor={{ '0%': '#1677ff', '100%': '#52c41a' }}
            size="small"
          />
        </Card>
      )}

      {/* Table */}
      <Spin spinning={loading}>
        <Table
          dataSource={items}
          columns={columns}
          rowKey="id"
          size="small"
          scroll={{ x: 1200 }}
          pagination={{ pageSize: 20, showSizeChanger: true, showTotal: t => `共 ${t} 项` }}
          rowClassName={record => record.priority === 'CRITICAL' ? 'ant-table-row-critical' : ''}
        />
      </Spin>

      {/* Edit Drawer */}
      {editItem && (
        <Drawer
          title={<><EditOutlined /> 编辑检查项 — {editItem.code}</>}
          width={560}
          open
          onClose={() => setEditItem(null)}
          extra={
            <Button type="primary" icon={<CheckOutlined />} onClick={handleSave}>
              保存
            </Button>
          }
        >
          <Form form={form} layout="vertical">
            <Form.Item name="status" label="状态">
              <Select>
                {Object.entries(STATUS_LABELS).map(([k, v]) => <Option key={k} value={k}>{v}</Option>)}
              </Select>
            </Form.Item>
            <Form.Item name="current_state" label="当前实施状态">
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item name="gap_description" label="差距描述">
              <Input.TextArea rows={3} />
            </Form.Item>
            <Form.Item name="remediation_plan" label="整改方案">
              <Input.TextArea rows={4} />
            </Form.Item>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="estimated_days" label="预估工作量（人日）">
                  <Input type="number" min={0} step={0.5} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="priority" label="优先级">
                  <Select allowClear>
                    {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                      <Option key={k} value={k}><Tag color={PRIORITY_COLORS[k as Priority]}>{v}</Tag></Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>
          </Form>

          {editItem.ai_analysis && !(editItem.ai_analysis as Record<string,unknown>).parse_error && (
            <>
              <Divider>AI 分析结果</Divider>
              {((editItem.ai_analysis as Record<string,unknown>).risks as string[] | undefined)?.length ? (
                <div style={{ marginBottom: 12 }}>
                  <Text strong style={{ color: '#f5222d' }}>风险清单：</Text>
                  <ul style={{ paddingLeft: 20, marginTop: 4 }}>
                    {((editItem.ai_analysis as Record<string,unknown>).risks as string[]).map((r, i) => (
                      <li key={i} style={{ fontSize: 13 }}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {((editItem.ai_analysis as Record<string,unknown>).quick_wins as string[] | undefined)?.length ? (
                <div>
                  <Text strong style={{ color: '#52c41a' }}><BulbOutlined /> 快速改进项：</Text>
                  <ul style={{ paddingLeft: 20, marginTop: 4 }}>
                    {((editItem.ai_analysis as Record<string,unknown>).quick_wins as string[]).map((q, i) => (
                      <li key={i} style={{ fontSize: 13 }}>{q}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </Drawer>
      )}

      {/* Prefill Modal */}
      {showPrefill && selectedFwId && (
        <PrefillModal
          frameworkId={selectedFwId}
          onClose={() => setShowPrefill(false)}
          onComplete={loadItems}
        />
      )}
    </Space>
  )
}
