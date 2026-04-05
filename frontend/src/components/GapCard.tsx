import { Card, Tag, Space, Typography, Progress, Badge, Tooltip, Button } from 'antd'
import { ClockCircleOutlined, RobotOutlined, WarningOutlined } from '@ant-design/icons'
import type { CheckItem, Priority, CheckItemStatus } from '../types'

const { Text, Paragraph } = Typography

const PRIORITY_CONFIG: Record<Priority, { color: string; label: string }> = {
  CRITICAL: { color: 'red',    label: '严重' },
  HIGH:     { color: 'orange', label: '高'   },
  MEDIUM:   { color: 'gold',   label: '中'   },
  LOW:      { color: 'green',  label: '低'   },
}

const STATUS_CONFIG: Record<CheckItemStatus, { badge: 'default' | 'processing' | 'success' | 'warning' | 'error'; label: string }> = {
  NOT_STARTED:    { badge: 'error',      label: '未开始' },
  IN_PROGRESS:    { badge: 'processing', label: '进行中' },
  IMPLEMENTED:    { badge: 'success',    label: '已实施' },
  VERIFIED:       { badge: 'success',    label: '已验证' },
  NOT_APPLICABLE: { badge: 'warning',    label: '不适用' },
}

interface GapCardProps {
  item: CheckItem
  controlCode?: string
  controlName?: string
  onAnalyze?: (item: CheckItem) => void
  onEdit?: (item: CheckItem) => void
  analyzing?: boolean
}

export default function GapCard({
  item,
  controlCode,
  controlName,
  onAnalyze,
  onEdit,
  analyzing,
}: GapCardProps) {
  const statusCfg = STATUS_CONFIG[item.status]
  const priorityCfg = item.priority ? PRIORITY_CONFIG[item.priority] : null

  return (
    <Card
      size="small"
      style={{
        borderLeft: `3px solid ${priorityCfg ? (priorityCfg.color === 'red' ? '#f5222d' :
          priorityCfg.color === 'orange' ? '#fa8c16' :
          priorityCfg.color === 'gold' ? '#fadb14' : '#52c41a') : '#d9d9d9'}`,
        marginBottom: 12,
      }}
      actions={[
        onEdit && (
          <Button key="edit" type="link" size="small" onClick={() => onEdit(item)}>
            编辑
          </Button>
        ),
        onAnalyze && (
          <Button
            key="analyze"
            type="link"
            size="small"
            icon={<RobotOutlined />}
            loading={analyzing}
            onClick={() => onAnalyze(item)}
          >
            AI 分析
          </Button>
        ),
      ].filter(Boolean)}
    >
      <Space direction="vertical" style={{ width: '100%' }} size={8}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <Space size={4}>
              {controlCode && <Text code style={{ fontSize: 11 }}>{controlCode}</Text>}
              <Badge status={statusCfg.badge} text={statusCfg.label} />
              {priorityCfg && (
                <Tag color={priorityCfg.color} style={{ margin: 0 }}>
                  {priorityCfg.color === 'red' && <WarningOutlined />} {priorityCfg.label}
                </Tag>
              )}
            </Space>
            {controlName && (
              <div style={{ marginTop: 2 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>{controlName}</Text>
              </div>
            )}
          </div>
          {item.estimated_days != null && (
            <Tooltip title={`预估工时：${item.estimated_days} 人日`}>
              <Space size={4}>
                <ClockCircleOutlined style={{ fontSize: 12, color: '#999' }} />
                <Text style={{ fontSize: 12, color: '#999' }}>{item.estimated_days}d</Text>
              </Space>
            </Tooltip>
          )}
        </div>

        {/* Description */}
        {item.description && (
          <Paragraph
            ellipsis={{ rows: 2 }}
            style={{ margin: 0, fontSize: 13 }}
          >
            {item.description}
          </Paragraph>
        )}

        {/* Current state */}
        {item.current_state && (
          <div>
            <Text type="secondary" style={{ fontSize: 11 }}>当前状态：</Text>
            <Text style={{ fontSize: 12 }}>{item.current_state}</Text>
          </div>
        )}

        {/* Gap */}
        {item.gap_description && (
          <div style={{
            background: '#fff7e6',
            border: '1px solid #ffd591',
            borderRadius: 4,
            padding: '4px 8px',
          }}>
            <Text type="secondary" style={{ fontSize: 11 }}>差距：</Text>
            <Text style={{ fontSize: 12, color: '#d46b08' }}>{item.gap_description}</Text>
          </div>
        )}

        {/* AI indicator */}
        {item.ai_analyzed_at && (
          <Space size={4}>
            <RobotOutlined style={{ color: '#1677ff', fontSize: 11 }} />
            <Text type="secondary" style={{ fontSize: 11 }}>
              AI 已分析 · {new Date(item.ai_analyzed_at).toLocaleDateString()}
            </Text>
          </Space>
        )}

        {/* Stakeholders */}
        {item.stakeholders && item.stakeholders.length > 0 && (
          <Space size={4} wrap>
            {item.stakeholders.map((s, i) => (
              <Tag key={i} style={{ fontSize: 11, margin: 0 }}>{s}</Tag>
            ))}
          </Space>
        )}
      </Space>
    </Card>
  )
}
