import { useEffect, useState } from 'react'
import {
  Space, Typography, Table, Tag, Button, Select, Card,
  Row, Col, Statistic, Badge, Drawer, Form, Input,
  DatePicker, message, Modal, Divider,
} from 'antd'
import { PlusOutlined, EditOutlined, RobotOutlined } from '@ant-design/icons'
import type { LegalTask, LegalCategory, LegalStatus, Framework } from '../types'
import { getLegalTasks, createLegalTask, updateLegalTask, getFrameworks } from '../api'
import dayjs from 'dayjs'

const { Title, Text } = Typography
const { Option } = Select

const CATEGORY_LABELS: Record<LegalCategory, string> = {
  CONTRACT_REVIEW:        '合同审查',
  PRIVACY_POLICY:         '隐私政策',
  DPA:                    '数据处理协议',
  RISK_ASSESSMENT:        '风险评估',
  REGULATORY_MONITORING:  '监管变更追踪',
  AUDIT_RESPONSE:         '审计响应',
  LEGAL_SIGNOFF:          '法务签署',
}

const CATEGORY_COLORS: Record<LegalCategory, string> = {
  CONTRACT_REVIEW:        'blue',
  PRIVACY_POLICY:         'purple',
  DPA:                    'geekblue',
  RISK_ASSESSMENT:        'red',
  REGULATORY_MONITORING:  'cyan',
  AUDIT_RESPONSE:         'gold',
  LEGAL_SIGNOFF:          'green',
}

const STATUS_LABELS: Record<LegalStatus, string> = {
  PENDING:     '待处理',
  IN_PROGRESS: '进行中',
  REVIEW:      '审核中',
  COMPLETED:   '已完成',
}

const STATUS_COLORS: Record<LegalStatus, 'default' | 'processing' | 'warning' | 'success'> = {
  PENDING:     'default',
  IN_PROGRESS: 'processing',
  REVIEW:      'warning',
  COMPLETED:   'success',
}

export default function Legal() {
  const [tasks, setTasks] = useState<LegalTask[]>([])
  const [frameworks, setFrameworks] = useState<Framework[]>([])
  const [loading, setLoading] = useState(false)
  const [fwFilter, setFwFilter] = useState<number | undefined>()
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [editTask, setEditTask] = useState<LegalTask | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [form] = Form.useForm()
  const [createForm] = Form.useForm()

  const load = async () => {
    setLoading(true)
    try {
      const [ts, fws] = await Promise.all([
        getLegalTasks({ framework_id: fwFilter, status: statusFilter || undefined }),
        getFrameworks(),
      ])
      setTasks(ts)
      setFrameworks(fws)
    } catch {
      message.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [fwFilter, statusFilter])

  const handleCreate = async () => {
    const values = await createForm.validateFields()
    try {
      await createLegalTask({
        ...values,
        due_date: values.due_date ? values.due_date.format('YYYY-MM-DD') : undefined,
      })
      message.success('法务任务创建成功')
      setShowCreate(false)
      createForm.resetFields()
      load()
    } catch {
      message.error('创建失败')
    }
  }

  const handleSave = async () => {
    if (!editTask) return
    const values = await form.validateFields()
    try {
      await updateLegalTask(editTask.id, {
        ...values,
        due_date: values.due_date ? values.due_date.format('YYYY-MM-DD') : undefined,
      })
      message.success('保存成功')
      setEditTask(null)
      load()
    } catch {
      message.error('保存失败')
    }
  }

  const pending = tasks.filter(t => ['PENDING', 'IN_PROGRESS'].includes(t.status)).length
  const completed = tasks.filter(t => t.status === 'COMPLETED').length
  const totalDays = tasks.reduce((sum, t) => sum + (t.estimated_days ?? 0), 0)
  const actualDays = tasks.reduce((sum, t) => sum + (t.actual_days ?? 0), 0)

  const columns = [
    {
      title: '类别',
      dataIndex: 'category',
      width: 130,
      render: (c: LegalCategory) => (
        <Tag color={CATEGORY_COLORS[c]}>{CATEGORY_LABELS[c]}</Tag>
      ),
    },
    {
      title: '任务名称',
      dataIndex: 'title',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s: LegalStatus) => (
        <Badge status={STATUS_COLORS[s]} text={STATUS_LABELS[s]} />
      ),
    },
    {
      title: '负责人',
      dataIndex: 'assigned_to',
      width: 100,
      render: (t: string | null) => t || '-',
    },
    {
      title: '预估工时',
      dataIndex: 'estimated_days',
      width: 90,
      render: (d: number | null) => d ? `${d} 人日` : '-',
    },
    {
      title: '截止日期',
      dataIndex: 'due_date',
      width: 110,
      render: (d: string | null) => d || '-',
    },
    {
      title: '操作',
      width: 80,
      render: (_: unknown, record: LegalTask) => (
        <Button
          size="small"
          icon={<EditOutlined />}
          onClick={() => {
            setEditTask(record)
            form.setFieldsValue({
              ...record,
              due_date: record.due_date ? dayjs(record.due_date) : undefined,
            })
          }}
        >
          编辑
        </Button>
      ),
    },
  ]

  const taskForm = (fm: ReturnType<typeof Form.useForm>[0], isCreate = false) => (
    <Form form={fm} layout="vertical">
      {isCreate && (
        <Form.Item name="title" label="任务名称" rules={[{ required: true }]}>
          <Input />
        </Form.Item>
      )}
      <Row gutter={16}>
        {isCreate && (
          <Col span={12}>
            <Form.Item name="category" label="类别" rules={[{ required: true }]}>
              <Select>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <Option key={k} value={k}>{v}</Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        )}
        <Col span={12}>
          <Form.Item name="framework_id" label="关联框架">
            <Select allowClear>
              {frameworks.map(fw => <Option key={fw.id} value={fw.id}>{fw.name}</Option>)}
            </Select>
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="assigned_to" label="负责人">
            <Input />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="estimated_days" label="预估工时（人日）">
            <Input type="number" min={0} step={0.5} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="priority" label="优先级">
            <Select allowClear>
              {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(p => <Option key={p} value={p}>{p}</Option>)}
            </Select>
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="due_date" label="截止日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item name="description" label="任务描述">
        <Input.TextArea rows={3} />
      </Form.Item>
      <Form.Item name="deliverable_description" label="交付物说明">
        <Input.TextArea rows={2} />
      </Form.Item>
      {!isCreate && (
        <>
          <Form.Item name="status" label="状态">
            <Select>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <Option key={k} value={k}>{v}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="actual_days" label="实际工时（人日）">
            <Input type="number" min={0} step={0.5} />
          </Form.Item>
        </>
      )}
    </Form>
  )

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={20}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>法务工作台</Title>
          <Text type="secondary">管理各框架认证所需的法务任务</Text>
        </div>
        <Space wrap>
          <Select
            style={{ width: 180 }}
            value={fwFilter}
            onChange={setFwFilter}
            placeholder="筛选框架"
            allowClear
            onClear={() => setFwFilter(undefined)}
          >
            {frameworks.map(fw => <Option key={fw.id} value={fw.id}>{fw.name}</Option>)}
          </Select>
          <Select
            style={{ width: 120 }}
            value={statusFilter}
            onChange={setStatusFilter}
            placeholder="筛选状态"
            allowClear
            onClear={() => setStatusFilter('')}
          >
            {Object.entries(STATUS_LABELS).map(([k, v]) => <Option key={k} value={k}>{v}</Option>)}
          </Select>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowCreate(true)}>
            新建法务任务
          </Button>
        </Space>
      </div>

      {/* Metrics */}
      <Row gutter={16}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="待处理任务" value={pending} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="已完成" value={completed} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="预估总工时" value={totalDays.toFixed(1)} suffix="人日" />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="实际工时" value={actualDays.toFixed(1)} suffix="人日"
              valueStyle={{ color: actualDays > totalDays ? '#f5222d' : '#52c41a' }} />
          </Card>
        </Col>
      </Row>

      <Table
        dataSource={tasks}
        columns={columns}
        rowKey="id"
        loading={loading}
        size="small"
        pagination={{ pageSize: 15, showTotal: t => `共 ${t} 条` }}
      />

      {/* Create Modal */}
      <Modal
        title={<><PlusOutlined /> 新建法务任务</>}
        open={showCreate}
        onCancel={() => { setShowCreate(false); createForm.resetFields() }}
        onOk={handleCreate}
        okText="创建"
        width={640}
      >
        {taskForm(createForm, true)}
      </Modal>

      {/* Edit Drawer */}
      {editTask && (
        <Drawer
          title={<><EditOutlined /> 编辑法务任务</>}
          width={560}
          open
          onClose={() => setEditTask(null)}
          extra={
            <Button type="primary" onClick={handleSave}>保存</Button>
          }
        >
          {taskForm(form, false)}
        </Drawer>
      )}
    </Space>
  )
}
