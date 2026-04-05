/**
 * ComplianceScore — 环形进度图，展示整体合规完成度
 */
interface ComplianceScoreProps {
  value: number    // 0-100
  size?: number    // 直径 px，默认 120
  strokeWidth?: number
}

const COLOR_STOPS = [
  { at: 0,   from: '#f5222d', to: '#fa8c16' },  // red → orange
  { at: 40,  from: '#fa8c16', to: '#fadb14' },  // orange → yellow
  { at: 70,  from: '#fadb14', to: '#52c41a' },  // yellow → green
  { at: 100, from: '#52c41a', to: '#52c41a' },
]

function getColor(value: number): string {
  if (value < 40) return '#f5222d'
  if (value < 70) return '#fa8c16'
  if (value < 90) return '#1677ff'
  return '#52c41a'
}

export default function ComplianceScore({ value, size = 120, strokeWidth = 10 }: ComplianceScoreProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - value / 100)
  const color = getColor(value)
  const cx = size / 2
  const cy = size / 2

  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      {/* Background track */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="#f0f0f0"
        strokeWidth={strokeWidth}
      />
      {/* Progress arc */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease' }}
      />
      {/* Center text — rotated back */}
      <text
        x={cx}
        y={cy + 6}
        textAnchor="middle"
        style={{
          transform: `rotate(90deg)`,
          transformOrigin: `${cx}px ${cy}px`,
          fontSize: size * 0.2,
          fontWeight: 700,
          fill: color,
        }}
      >
        {value}%
      </text>
    </svg>
  )
}
