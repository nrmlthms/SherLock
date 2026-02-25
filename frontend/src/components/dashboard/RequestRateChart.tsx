'use client'

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import Panel from './Panel'
import { MetricDataPoint } from '@/lib/types'

interface RequestRateChartProps {
  data: MetricDataPoint[]
  title?: string
}

export default function RequestRateChart({ data, title = 'Request Rate' }: RequestRateChartProps) {
  if (!data || data.length === 0) return null

  const chartData = data.map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    value: point.value,
    raw: point.value,
  }))

  const maxValue = Math.max(...data.map((d) => d.value))
  const avgValue = data.reduce((sum, d) => sum + d.value, 0) / data.length

  return (
    <Panel title={title} subtitle={`avg ${avgValue.toFixed(1)}/min`}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} barCategoryGap="15%">
          <CartesianGrid strokeDasharray="3 3" stroke="#30363d" vertical={false} />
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
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#161b22',
              border: '1px solid #30363d',
              borderRadius: '6px',
              color: '#e6edf3',
              fontSize: '12px',
            }}
            formatter={(value: number) => [`${value.toFixed(1)}/min`, 'Rate']}
            cursor={{ fill: 'rgba(88,166,255,0.05)' }}
          />
          <Bar dataKey="value" radius={[3, 3, 0, 0]}>
            {chartData.map((entry, idx) => (
              <Cell
                key={idx}
                fill={entry.raw > maxValue * 0.8 ? '#f85149' : entry.raw > maxValue * 0.5 ? '#d29922' : '#58a6ff'}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Panel>
  )
}
