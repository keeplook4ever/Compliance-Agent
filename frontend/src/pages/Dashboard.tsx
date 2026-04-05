import { useEffect, useState } from 'react'
import {
  Row, Col, Card, Statistic, Progress, Tag, Typography, Space,
  Spin, Alert, Button, Tooltip, Badge,
} from 'antd'
import {
  CheckCircleOutlined, ExclamationCircleOutlined, ClockCircleOutlined,
  TrophyOutlined, WarningOutlined, TeamOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { getDashboardOverview } from '../api'
import type { DashboardOverview, CertificationCard } from '../types'
import ComplianceScore from '../components/ComplianceScore'

const { Title, Text } = Typography

const FRAMEWORK_COLORS: Record<string, string> = {
  ISO27001: '#1677ff',
  SOC2: '#52c41a',
  ISO27701: '#722ed1',
  GDPR: '#fa8c16',
  MLPS: '#f5222d',
}

function FrameworkCard({ card, onClick }: { card: CertificationCard; onClick: () => void }) {
  const color = FRAMEWORK_COLORS[card.framework_code] ?? '#1677ff'
  const statusColor =
    card.is_certified ? 'success' :
    card.completion_rate >= 80 ? 'processing' :
    card.completion_rate >= 40 ? 'warning' : 'error'

  const statusText =
    card.is_certified ? '已认证' :
    card.completion_rate >= 80 ? '接近完成' :
    card.completion_rate >= 40 ? '进行中' : '待启动'

  return (
    <Card
      hoverable
      onClick={onClick}
      style={{ cursor: 'pointer', borderTop: `3px solid ${color}` }}
      bodyStyle={{ padding: '16px 20px' }}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={12}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <Title level={5} style={{ margin: 0, color }}>{card.framework_code}</Title>
            <Text type="secondary" style={{ fontSize: 12 }}>{card.framework_name}</Text>
          </div>
          <Badge status={statusColor} text={statusText} />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={{ fontSize: 12 }}>合规完成度</Text>
            <Text strong style={{ fontSize: 12 }}>{card.completion_rate}%</Text>
          </div>
          <Progress
            percent={card.completion_rate}
            showInfo={false}
            strokeColor={color}
            size="small"
          />
        </div>

        <Row gutter={8}>
          <Col span={12}>
            <Statistic
              title={<span style={{ fontSize: 11 }}>检查项总数</span>}
              value={card.total_check_items}
              valueStyle={{ fontSize: 18 }}
            />
          </Col>
          <Col span={12}>
            <Statistic
              title={<span style={{ fontSize: 11 }}>已验证</span>}
              value={card.verified_items}
              valueStyle={{ fontSize: 18, color: '#52c41a' }}
            />
          </Col>
        </Row>

        {!card.is_certified && (
          <div>
            {card.estimated_remaining_days > 0 && (
              <Space size={4}>
                <ClockCircleOutlined style={{ color: '#fa8c16', fontSize: 12 }} />
                <Text style={{ fontSize: 12 }} type="secondary">
                  剩余预估：<Text strong>{card.estimated_remaining_days}</Text> 人日
                </Text>
              </Space>
            )}
            {card.estimated_cert_date && (
              <div style={{ marginTop: 4 }}>
                <Space size={4}>
                  <TrophyOutlined style={{ color: color, fontSize: 12 }} />
                  <Text style={{ fontSize: 12 }} type="secondary">
                    预计拿证：<Text strong>{card.estimated_cert_date}</Text>
                  </Text>
                </Space>
              </div>
            )}
          </div>
        )}

        {card.is_certified && card.next_audit_date && (
          <Space size={4}>
            <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 12 }} />
            <Text style={{ fontSize: 12 }} type="secondary">
              下次审计：<Text strong>{card.next_audit_date}</Text>
            </Text>
          </Space>
        )}
      </Space>
    </Card>
  )
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const overview = await getDashboardOverview()
      setData(overview)
    } catch (e) {
      setError('无法加载看板数据，请确认后端服务已启动。')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 120 }}>
      <Spin size="large" tip="加载中..." />
    </div>
  )

  if (error) return (
    <Alert
      message="加载失败"
      description={error}
      type="error"
      showIcon
      action={<Button onClick={fetchData}>重试</Button>}
    />
  )

  if (!data) return null

  return (
    <Space direction="vertical" style={{ width: '100%' }} size={24}>
      {/* Header */}
      <div>
        <Title level={3} style={{ margin: 0 }}>合规总览看板</Title>
        <Text type="secondary">实时监控五大合规框架的认证状态与差距分析进度</Text>
      </div>

      {/* Top metrics */}
      <Row gutter={16}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <ComplianceScore value={data.overall_completion_rate} size={80} />
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>整体合规完成度</Text>
                <Title level={2} style={{ margin: 0 }}>{data.overall_completion_rate}%</Title>
              </div>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="差距总数"
              value={data.total_gaps}
              prefix={<ExclamationCircleOutlined style={{ color: '#fa8c16' }} />}
              valueStyle={{ color: '#fa8c16' }}
            />
            {data.critical_gaps > 0 && (
              <div style={{ marginTop: 8 }}>
                <Tag color="error" icon={<WarningOutlined />}>
                  {data.critical_gaps} 个高危差距
                </Tag>
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="预估剩余工作量"
              value={data.total_estimated_days}
              suffix="人日"
              prefix={<ClockCircleOutlined style={{ color: '#1677ff' }} />}
              valueStyle={{ color: '#1677ff' }}
            />
            <div style={{ marginTop: 8 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                含 AI 提效（节省 30-60%）
              </Text>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="法务任务待处理"
              value={data.legal_tasks_pending}
              prefix={<TeamOutlined style={{ color: '#722ed1' }} />}
              valueStyle={{ color: '#722ed1' }}
            />
            {data.legal_tasks_pending > 0 && (
              <div style={{ marginTop: 8 }}>
                <Button
                  type="link"
                  size="small"
                  onClick={() => navigate('/legal')}
                  style={{ padding: 0 }}
                >
                  查看法务工作台 →
                </Button>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Framework Cards */}
      <div>
        <Title level={4} style={{ marginBottom: 16 }}>
          认证状态概览
          <Text type="secondary" style={{ fontSize: 14, fontWeight: 400, marginLeft: 8 }}>
            （五大框架均处于首次认证路径）
          </Text>
        </Title>
        {data.certifications.length === 0 ? (
          <Alert
            message="暂无框架数据"
            description="请点击左侧「加载种子数据」按钮初始化 ISO 27001 和 SOC 2 框架数据。"
            type="info"
            showIcon
            action={
              <Button type="primary" onClick={() => navigate('/frameworks')}>
                前往框架管理
              </Button>
            }
          />
        ) : (
          <Row gutter={[16, 16]}>
            {data.certifications.map(card => (
              <Col key={card.framework_id} xs={24} sm={12} lg={8} xl={6}>
                <FrameworkCard
                  card={card}
                  onClick={() => navigate(`/frameworks/${card.framework_id}`)}
                />
              </Col>
            ))}
          </Row>
        )}
      </div>

      {/* Certification path hint */}
      <Card
        title="推荐认证路径"
        size="small"
        style={{ background: '#fafafa' }}
      >
        <Row gutter={8} align="middle" wrap>
          {[
            { code: 'ISO 27001', color: '#1677ff', note: '先行（基础框架）' },
            { code: '→', color: '#999', note: '' },
            { code: 'SOC 2', color: '#52c41a', note: '并行（客户要求）' },
            { code: '+', color: '#999', note: '' },
            { code: 'ISO 27701', color: '#722ed1', note: '27001 扩展' },
            { code: '→', color: '#999', note: '' },
            { code: 'GDPR', color: '#fa8c16', note: '按业务需要' },
            { code: '+', color: '#999', note: '' },
            { code: '等保 2.0', color: '#f5222d', note: '国内业务' },
          ].map((item, idx) => (
            item.note ? (
              <Col key={idx}>
                <Tooltip title={item.note}>
                  <Tag color={item.color} style={{ cursor: 'default', fontSize: 13, padding: '2px 10px' }}>
                    {item.code}
                  </Tag>
                </Tooltip>
              </Col>
            ) : (
              <Col key={idx}>
                <Text style={{ color: item.color, fontSize: 18, fontWeight: 'bold' }}>{item.code}</Text>
              </Col>
            )
          ))}
        </Row>
      </Card>
    </Space>
  )
}
