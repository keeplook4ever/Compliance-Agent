import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { Layout, Menu, Typography, Space, Button, message } from 'antd'
import {
  DashboardOutlined,
  AuditOutlined,
  BugOutlined,
  FileProtectOutlined,
  SafetyOutlined,
  DatabaseOutlined,
} from '@ant-design/icons'
import Dashboard from './pages/Dashboard'
import FrameworkDetail from './pages/FrameworkDetail'
import GapAnalysis from './pages/GapAnalysis'
import Legal from './pages/Legal'
import { seedAll } from './api'

const { Sider, Content, Header } = Layout
const { Title } = Typography

const NAV_ITEMS = [
  { key: '/', label: <Link to="/">总览看板</Link>, icon: <DashboardOutlined /> },
  { key: '/frameworks', label: <Link to="/frameworks">合规框架</Link>, icon: <AuditOutlined /> },
  { key: '/gap', label: <Link to="/gap">差距分析</Link>, icon: <BugOutlined /> },
  { key: '/legal', label: <Link to="/legal">法务工作台</Link>, icon: <FileProtectOutlined /> },
]

function AppLayout() {
  const location = useLocation()
  const selectedKey = '/' + location.pathname.split('/')[1]

  const handleSeed = async () => {
    try {
      const result = await seedAll()
      const seeded = result.seeded as { code: string; status: string }[]
      const loaded = seeded.filter(s => s.status === 'loaded').map(s => s.code)
      const skipped = seeded.filter(s => s.status === 'skipped').map(s => s.code)
      if (loaded.length > 0) {
        message.success(`已加载框架: ${loaded.join(', ')}`)
      } else {
        message.info(`框架已存在，跳过: ${skipped.join(', ')}`)
      }
    } catch {
      message.error('种子数据加载失败')
    }
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220} theme="dark">
        <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Space>
            <SafetyOutlined style={{ color: '#1677ff', fontSize: 22 }} />
            <Title level={5} style={{ color: '#fff', margin: 0, lineHeight: 1.3 }}>
              企业合规平台
            </Title>
          </Space>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey === '/' ? '/' : selectedKey]}
          items={NAV_ITEMS}
          style={{ marginTop: 8 }}
        />
        <div style={{ position: 'absolute', bottom: 16, left: 0, right: 0, padding: '0 16px' }}>
          <Button
            block
            icon={<DatabaseOutlined />}
            onClick={handleSeed}
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
          >
            加载种子数据
          </Button>
        </div>
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', borderBottom: '1px solid #f0f0f0' }}>
          <Title level={4} style={{ margin: 0, lineHeight: '64px', color: '#333' }}>
            Compliance Management Platform
          </Title>
        </Header>
        <Content style={{ padding: 24, background: '#f5f5f5', minHeight: 'calc(100vh - 64px)' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/frameworks" element={<FrameworkDetail />} />
            <Route path="/frameworks/:id" element={<FrameworkDetail />} />
            <Route path="/gap" element={<GapAnalysis />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}
