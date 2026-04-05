import { useState, useRef, useEffect } from 'react'
import { Input, Button, Card, Space, Typography, Spin, Avatar, Divider } from 'antd'
import { SendOutlined, RobotOutlined, UserOutlined } from '@ant-design/icons'
import axios from 'axios'

const { Text, Paragraph } = Typography

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface AIChatProps {
  placeholder?: string
  systemContext?: string
  height?: number
}

export default function AIChat({ placeholder, systemContext, height = 400 }: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '你好！我是合规 AI 助手，可以帮助你解答 ISO 27001、SOC 2、GDPR 等合规框架的问题，提供差距分析建议，或解释具体控制点的要求。请问有什么可以帮助你的？',
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return

    const userMsg: Message = { role: 'user', content: text, timestamp: new Date() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      // Build conversation history for the API call
      const history = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content,
      }))

      const res = await axios.post('/api/ai/chat', {
        messages: history,
        system_context: systemContext,
      })

      const assistantMsg: Message = {
        role: 'assistant',
        content: res.data.response || res.data.content || '抱歉，无法获取回复。',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, assistantMsg])
    } catch {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: '连接失败，请确认后端服务和 Anthropic API Key 已正确配置。',
          timestamp: new Date(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height }}>
      {/* Message list */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '12px 4px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              alignItems: 'flex-start',
              gap: 8,
            }}
          >
            <Avatar
              size={32}
              icon={msg.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
              style={{
                flexShrink: 0,
                background: msg.role === 'user' ? '#1677ff' : '#52c41a',
              }}
            />
            <div
              style={{
                maxWidth: '80%',
                background: msg.role === 'user' ? '#e6f4ff' : '#f6ffed',
                border: `1px solid ${msg.role === 'user' ? '#91caff' : '#b7eb8f'}`,
                borderRadius: 8,
                padding: '8px 12px',
              }}
            >
              <Paragraph
                style={{ margin: 0, fontSize: 13, whiteSpace: 'pre-wrap' }}
              >
                {msg.content}
              </Paragraph>
              <Text type="secondary" style={{ fontSize: 11 }}>
                {msg.timestamp.toLocaleTimeString()}
              </Text>
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar size={32} icon={<RobotOutlined />} style={{ background: '#52c41a' }} />
            <Card size="small" style={{ background: '#f6ffed', border: '1px solid #b7eb8f' }}>
              <Spin size="small" />
              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>AI 思考中...</Text>
            </Card>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <Divider style={{ margin: '8px 0' }} />

      {/* Input */}
      <Space.Compact style={{ width: '100%' }}>
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onPressEnter={e => { if (!e.shiftKey) send() }}
          placeholder={placeholder ?? '输入合规问题，按 Enter 发送...'}
          disabled={loading}
          style={{ flex: 1 }}
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={send}
          loading={loading}
          disabled={!input.trim()}
        >
          发送
        </Button>
      </Space.Compact>
    </div>
  )
}
