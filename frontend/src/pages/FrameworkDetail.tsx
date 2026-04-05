import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Select, Card, Space, Typography, Tag, Progress, Collapse,
  Table, Badge, Button, Spin, Alert, Drawer, Form, Input,
  Statistic, Row, Col, Divider, message, Tooltip, Select as ASelect,
} from 'antd'
import {
  RobotOutlined, EditOutlined, CheckOutlined,
  ExclamationCircleOutlined, ClockCircleOutlined,
} from '@ant-design/icons'
import type { Framework, CheckItem, CheckItemStatus, Priority } from '../types'
import {
  getFrameworks, getFramework, getFrameworkControls,
  getFrameworkStats, updateCheckItem, aiGapAnalysis,
} from '../api'

const { Title, Text, Paragraph } = Typography
const { Option } = ASelect

const STATUS_CONFIG: Record<CheckItemStatus, { color: string; label: string }> = {
  NOT_STARTED:    { color: 'default', label: '未开始' },
  IN_PROGRESS:    { color: 'processing', label: '进行中' },
  IMPLEMENTED:    { color: 'success', label: '已实施' },
  VERIFIED:       { color: 'success', label: '已验证' },
  NOT_APPLICABLE: { color: 'warning', label: '不适用' },
}

const PRIORITY_CONFIG: Record<Priority, { color: string; label: string }> = {
  CRITICAL: { color: 'red', label: '严重' },
  HIGH:     { color: 'orange', label: '高' },
  MEDIUM:   { color: 'gold', label: '中' },
  LOW:      { color: 'green', label: '低' },
}

interface ControlsData {
  domain: { id: number; code: string; name: string }
  controls: {
    control: { id: number; code: string; name: string; description: string | null }
    check_items: CheckItem[]
  }[]
}

function CheckItemDrawer({
  item,
  controlName,
  onClose,
  onSaved,
}: {
  item: CheckItem
  controlName: string
  onClose: () => void
  onSaved: (updated: CheckItem) => void
}) {
  const [form] = Form.useForm()
  const [analyzing, setAnalyzing] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    form.setFieldsValue({
      status: item.status,
      current_state: item.current_state,
      gap_description: item.gap_description,
      remediation_plan: item.remediation_plan,
      estimated_days: item.estimated_days,
      priority: item.priority,
    })
  }, [item, form])

  const handleAIAnalyze = async () => {
    setAnalyzing(true)
    try {
      const currentState = form.getFieldValue('current_state')
      const result = await aiGapAnalysis(item.id, currentState)
      const analysis = result.analysis
      if (!analysis.parse_error) {
        form.setFieldsValue({
          gap_description: analysis.gap_description,
          remediation_plan: analysis.remediation_plan,
          estimated_days: analysis.estimated_days,
          priority: analysis.priority,
        })
        message.success('AI 差距分析完成')
      } else {
        message.warning('AI 返回内容无法解析，请查看原始响应')
      }
    } catch {
      message.error('AI 分析请求失败')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSave = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      const updated = await updateCheckItem(item.id, values)
      message.success('保存成功')
      onSaved(updated)
      onClose()
    } catch {
      message.error('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const analysis = item.ai_analysis as Record<string, unknown> | null

  return (
    <Drawer
      title={
        <Space direction="vertical" size={2}>
          <Text strong>{item.code}</Text>
          <Text type="secondary" style={{ fontSize: 13, fontWeight: 400 }}>{controlName}</Text>
        </Space>
      }
      width={600}
      open
      onClose={onClose}
      extra={
        <Space>
          <Button
            icon={<RobotOutlined />}
            loading={analyzing}
            onClick={handleAIAnalyze}
            type="primary"
            ghost
          >
            AI 差距分析
          </Button>
          <Button icon={<CheckOutlined />} type="primary" loading={saving} onClick={handleSave}>
            保存
          </Button>
        </Space>
      }
    >
      <Form form={form} layout="vertical">
        <Form.Item name="status" label="状态">
          <ASelect>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <Option key={k} value={k}>{v.label}</Option>
            ))}
          </ASelect>
        </Form.Item>

        <Form.Item name="current_state" label="当前实施状态">
          <Input.TextArea rows={3} placeholder="描述当前的实施情况、使用的工具和流程..." />
        </Form.Item>

        <Form.Item name="gap_description" label="差距描述">
          <Input.TextArea rows={3} placeholder="描述与合规要求的差距..." />
        </Form.Item>

        <Form.Item name="remediation_plan" label="整改方案">
          <Input.TextArea rows={4} placeholder="详细的整改步骤..." />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="estimated_days" label="预估工作量（人日）">
              <Input type="number" min={0} step={0.5} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="priority" label="优先级">
              <ASelect allowClear>
                {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
                  <Option key={k} value={k}>
                    <Tag color={v.color}>{v.label}</Tag>
                  </Option>
                ))}
              </ASelect>
            </Form.Item>
          </Col>
        </Row>
      </Form>

      {analysis && !analysis.parse_error && (
        <>
          <Divider>AI 分析结果</Divider>
          {(analysis.risks as string[] | undefined)?.length ? (
            <div style={{ marginBottom: 12 }}>
              <Text strong style={{ color: '#f5222d' }}>风险：</Text>
              <ul style={{ marginTop: 4, paddingLeft: 20 }}>
                {(analysis.risks as string[]).map((r, i) => (
                  <li key={i}><Text style={{ fontSize: 13 }}>{r}</Text></li>
                ))}
              </ul>
            </div>
          ) : null}
          {(analysis.quick_wins as string[] | undefined)?.length ? (
            <div style={{ marginBottom: 12 }}>
              <Text strong style={{ color: '#52c41a' }}>快速改进项：</Text>
              <ul style={{ marginTop: 4, paddingLeft: 20 }}>
                {(analysis.quick_wins as string[]).map((q, i) => (
                  <li key={i}><Text style={{ fontSize: 13 }}>{q}</Text></li>
                ))}
              </ul>
            </div>
          ) : null}
          {(analysis.evidence_needed as string[] | undefined)?.length ? (
            <div>
              <Text strong style={{ color: '#1677ff' }}>需要收集的证据：</Text>
              <ul style={{ marginTop: 4, paddingLeft: 20 }}>
                {(analysis.evidence_needed as string[]).map((e, i) => (
                  <li key={i}><Text style={{ fontSize: 13 }}>{e}</Text></li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </Drawer>
  )
}

export default function FrameworkDetail() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()

  const [frameworks, setFrameworks] = useState<Framework[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(id ? Number(id) : null)
  const [framework, setFramework] = useState<Framework | null>(null)
  const [controlsData, setControlsData] = useState<ControlsData[]>([])
  const [stats, setStats] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [selectedItem, setSelectedItem] = useState<{ item: CheckItem; controlName: string } | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('')

  useEffect(() => {
    getFrameworks().then(fws => {
      setFrameworks(fws)
      if (!selectedId && fws.length > 0) {
        setSelectedId(fws[0].id)
      }
    })
  }, [])

  const loadFramework = useCallback(async (fwId: number) => {
    setLoading(true)
    try {
      const [fw, controls, fwStats] = await Promise.all([
        getFramework(fwId),
        getFrameworkControls(fwId),
        getFrameworkStats(fwId),
      ])
      setFramework(fw)
      setControlsData(controls as unknown as ControlsData[])
      setStats({
        verified: fwStats.verified,
        implemented: fwStats.implemented,
        in_progress: fwStats.in_progress,
        not_started: fwStats.not_started,
        total_check_items: fwStats.total_check_items,
        completion_rate: fwStats.completion_rate,
        estimated_remaining_days: fwStats.estimated_remaining_days,
      })
    } catch {
      message.error('加载框架数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedId) loadFramework(selectedId)
  }, [selectedId, loadFramework])

  const handleItemSaved = useCallback((updated: CheckItem) => {
    setControlsData(prev =>
      prev.map(d => ({
        ...d,
        controls: d.controls.map(c => ({
          ...c,
          check_items: c.check_items.map(ci => ci.id === updated.id ? updated : ci),
        })),
      }))
    )
    if (selectedId) {
      getFrameworkStats(selectedId).then(s => setStats({
        verified: s.verified,
        implemented: s.implemented,
        in_progress: s.in_progress,
        not_started: s.not_started,
        total_check_items: s.total_check_items,
        completion_rate: s.completion_rate,
        estimated_remaining_days: s.estimated_remaining_days,
      }))
    }
  }, [selectedId])

  const columns = [
    {
      title: '编号',
      dataIndex: 'code',
      width: 120,
      render: (code: string) => <Text code style={{ fontSize: 12 }}>{code}</Text>,
    },
    {
      title: '描述',
      dataIndex: 'description',
      ellipsis: true,
      render: (desc: string) => <Text style={{ fontSize: 13 }}>{desc || '-'}</Text>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status: CheckItemStatus) => {
        const cfg = STATUS_CONFIG[status]
        return <Badge status={cfg.color as 'default' | 'processing' | 'success' | 'warning' | 'error'} text={cfg.label} />
      },
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      width: 80,
      render: (p: Priority | null) =>
        p ? <Tag color={PRIORITY_CONFIG[p].color}>{PRIORITY_CONFIG[p].label}</Tag> : '-',
    },
    {
      title: '预估工作量',
      dataIndex: 'estimated_days',
      width: 110,
      render: (d: number | null) => d ? <><ClockCircleOutlined /> {d} 人日</> : '-',
    },
    {
      title: '操作',
      width: 80,
      render: (_: unknown, record: CheckItem & { _controlName?: string }) => (
        <Button
          type="link"
          icon={<EditOutlined />}
          onClick={() => setSelectedItem({ item: record, controlName: record._controlName || '' })}
          size="small"
        >
          编辑
        </Button>
      ),
    },
  ]

  const filteredControlsData = controlsData.map(d => ({
    ...d,
    controls: d.controls.map(c => ({
      ...c,
      check_items: c.check_items
        .filter(ci => !statusFilter || ci.status === statusFilter)
        .map(ci => ({ ...ci, _controlName: c.control.name })),
    })).filter(c => c.check_items.length > 0),
  })).filter(d => d.controls.length > 0)

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={20}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>合规框架详情</Title>
          <Text type="secondary">查看和编辑各框架的控制点检查项</Text>
        </div>
        <Space wrap>
          <Select
            style={{ width: 220 }}
            value={selectedId}
            onChange={id => { setSelectedId(id); navigate(`/frameworks/${id}`) }}
            placeholder="选择框架"
          >
            {frameworks.map(fw => (
              <Option key={fw.id} value={fw.id}>{fw.name}</Option>
            ))}
          </Select>
          <Select
            style={{ width: 140 }}
            value={statusFilter}
            onChange={setStatusFilter}
            placeholder="筛选状态"
            allowClear
            onClear={() => setStatusFilter('')}
          >
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <Option key={k} value={k}>{v.label}</Option>
            ))}
          </Select>
        </Space>
      </div>

      {/* Stats */}
      {framework && (
        <Card size="small">
          <Row gutter={16}>
            <Col xs={12} sm={6} md={4}>
              <Statistic title="完成度" value={stats.completion_rate ?? 0} suffix="%" valueStyle={{ color: '#1677ff' }} />
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Statistic title="已验证" value={stats.verified ?? 0} valueStyle={{ color: '#52c41a' }} />
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Statistic title="已实施" value={stats.implemented ?? 0} valueStyle={{ color: '#1677ff' }} />
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Statistic title="进行中" value={stats.in_progress ?? 0} valueStyle={{ color: '#fa8c16' }} />
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Statistic title="未开始" value={stats.not_started ?? 0} valueStyle={{ color: '#999' }} />
            </Col>
            <Col xs={12} sm={6} md={4}>
              <Statistic
                title="剩余工时"
                value={stats.estimated_remaining_days ?? 0}
                suffix="人日"
                valueStyle={{ color: '#722ed1' }}
              />
            </Col>
          </Row>
          {typeof stats.total_check_items === 'number' && stats.total_check_items > 0 && (
            <Progress
              percent={stats.completion_rate ?? 0}
              style={{ marginTop: 12 }}
              strokeColor={{ '0%': '#1677ff', '100%': '#52c41a' }}
            />
          )}
        </Card>
      )}

      {/* Controls */}
      <Spin spinning={loading}>
        {!selectedId ? (
          <Alert message="请选择一个框架" type="info" showIcon />
        ) : frameworks.length === 0 ? (
          <Alert
            message="没有框架数据"
            description="请点击左侧「加载种子数据」按钮初始化框架数据。"
            type="warning"
            showIcon
          />
        ) : (
          <Collapse accordion>
            {filteredControlsData.map(domainGroup => (
              <Collapse.Panel
                key={domainGroup.domain.id}
                header={
                  <Space>
                    <Text strong>{domainGroup.domain.code}</Text>
                    <Text>{domainGroup.domain.name}</Text>
                    <Tag color="blue">
                      {domainGroup.controls.reduce((sum, c) => sum + c.check_items.length, 0)} 项
                    </Tag>
                  </Space>
                }
              >
                {domainGroup.controls.map(({ control, check_items }) => (
                  <Card
                    key={control.id}
                    size="small"
                    style={{ marginBottom: 12 }}
                    title={
                      <Space>
                        <Text code>{control.code}</Text>
                        <Text>{control.name}</Text>
                      </Space>
                    }
                    extra={
                      control.description ? (
                        <Tooltip title={control.description}>
                          <ExclamationCircleOutlined style={{ color: '#999' }} />
                        </Tooltip>
                      ) : null
                    }
                  >
                    <Table
                      dataSource={check_items}
                      columns={columns}
                      rowKey="id"
                      size="small"
                      pagination={false}
                      onRow={record => ({
                        style: { cursor: 'pointer' },
                        onClick: () => setSelectedItem({
                          item: record as CheckItem,
                          controlName: control.name,
                        }),
                      })}
                    />
                  </Card>
                ))}
              </Collapse.Panel>
            ))}
          </Collapse>
        )}
      </Spin>

      {selectedItem && (
        <CheckItemDrawer
          item={selectedItem.item}
          controlName={selectedItem.controlName}
          onClose={() => setSelectedItem(null)}
          onSaved={handleItemSaved}
        />
      )}
    </Space>
  )
}
