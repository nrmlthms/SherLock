'use client'

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { MetricDataPoint } from '@/lib/types'

interface MetricsChartProps {
  title: string
  data: MetricDataPoint[]
  color?: string
  unit?: string
}

export default function MetricsChart({ title, data, color = '#58a6ff', unit = '' }: MetricsChartProps) {
  if (!data || data.length === 0) {
    return null
  }

  const chartData = data.map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    value: point.value,
  }))

  const avgValue = data.reduce((sum, d) => sum + d.value, 0) / data.length

  // Unique gradient ID based on title
  const gradientId = `gradient-${title.replace(/[^a-zA-Z]/g, '')}`

  return (
    <div className="bg-surface border border-borderSubtle rounded-lg p-3 animate-fade-in">
      <h3 className="text-xs font-semibold text-textPrimary mb-2">{title}</h3>

      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#21262d" vertical={false} />
          <XAxis
            dataKey="time"
            stroke="#7d8590"
            style={{ fontSize: '10px' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#7d8590"
            style={{ fontSize: '10px' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}${unit}`}
            width={50}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1e242c',
              border: '1px solid #30363d',
              borderRadius: '6px',
              color: '#e6edf3',
              fontSize: '12px',
            }}
            formatter={(value: number) => [`${value.toFixed(1)}${unit}`, title.split(' — ').pop()]}
            labelStyle={{ color: '#7d8590' }}
          />
          <ReferenceLine
            y={avgValue}
            stroke="#7d8590"
            strokeDasharray="3 3"
            label={{ value: 'avg', fill: '#7d8590', fontSize: 9, position: 'right' }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 3, fill: color, stroke: '#0d1117', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
