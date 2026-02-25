'use client'

import { useMemo } from 'react'
import { LineChart, Line, ResponsiveContainer } from 'recharts'
import { MetricDataPoint, Trace, TraceSpan } from '@/lib/types'

interface KpiCardsProps {
  metrics: Record<string, Record<string, MetricDataPoint[]>>
  traces: Record<string, Trace>
}

interface KpiData {
  label: string
  value: string
  sparkline: { v: number }[]
  trend: 'up' | 'down' | 'flat'
  trendGood: boolean
  delta: string
  color: string
}

function computeKpis(
  metrics: Record<string, Record<string, MetricDataPoint[]>>,
  traces: Record<string, Trace>
): KpiData[] {
  // Request Rate
  const requestRateData = findMetric(metrics, 'request_rate')
  const reqRate = requestRateData.length > 0 ? requestRateData[requestRateData.length - 1].value : 0
  const reqRateFirst = requestRateData.length > 1 ? requestRateData[0].value : reqRate
  const reqDelta = reqRateFirst > 0 ? ((reqRate - reqRateFirst) / reqRateFirst) * 100 : 0

  // Error Rate
  const errorRateData = findMetric(metrics, 'error_rate')
  const errRate = errorRateData.length > 0 ? errorRateData[errorRateData.length - 1].value : 0
  const errRateFirst = errorRateData.length > 1 ? errorRateData[0].value : errRate
  const errDelta = errRateFirst > 0 ? ((errRate - errRateFirst) / errRateFirst) * 100 : 0

  // P95 Latency
  const latencyData = findMetric(metrics, 'latency_p95')
  const latency = latencyData.length > 0 ? latencyData[latencyData.length - 1].value : 0
  const latencyFirst = latencyData.length > 1 ? latencyData[0].value : latency
  const latDelta = latencyFirst > 0 ? ((latency - latencyFirst) / latencyFirst) * 100 : 0

  // Apdex (simplified: proportion of requests < 500ms)
  const allSpans: TraceSpan[] = []
  for (const trace of Object.values(traces)) {
    allSpans.push(...trace.spans)
  }
  const satisfied = allSpans.filter((s) => s.duration_ms < 500).length
  const tolerating = allSpans.filter((s) => s.duration_ms >= 500 && s.duration_ms < 2000).length
  const apdex = allSpans.length > 0 ? (satisfied + tolerating * 0.5) / allSpans.length : 1.0

  // Active Alerts (count services with error rate > 5% or latency > 1000ms)
  const alertCount = countAlerts(metrics)

  return [
    {
      label: 'Requests/sec',
      value: reqRate > 0 ? reqRate.toFixed(1) : '—',
      sparkline: requestRateData.map((p) => ({ v: p.value })),
      trend: reqDelta >= 0 ? 'up' : 'down',
      trendGood: reqDelta >= 0,
      delta: `${reqDelta >= 0 ? '+' : ''}${reqDelta.toFixed(1)}%`,
      color: '#58a6ff',
    },
    {
      label: 'Error Rate',
      value: errRate > 0 ? `${errRate.toFixed(2)}%` : '0%',
      sparkline: errorRateData.map((p) => ({ v: p.value })),
      trend: errDelta > 0 ? 'up' : errDelta < 0 ? 'down' : 'flat',
      trendGood: errDelta <= 0,
      delta: `${errDelta >= 0 ? '+' : ''}${errDelta.toFixed(1)}%`,
      color: '#f85149',
    },
    {
      label: 'P95 Latency',
      value: latency > 0 ? `${latency.toFixed(0)}ms` : '—',
      sparkline: latencyData.map((p) => ({ v: p.value })),
      trend: latDelta > 0 ? 'up' : 'down',
      trendGood: latDelta <= 0,
      delta: `${latDelta >= 0 ? '+' : ''}${latDelta.toFixed(1)}%`,
      color: '#d29922',
    },
    {
      label: 'Apdex Score',
      value: apdex.toFixed(2),
      sparkline: [],
      trend: apdex >= 0.9 ? 'up' : 'down',
      trendGood: apdex >= 0.85,
      delta: apdex >= 0.9 ? 'Good' : apdex >= 0.7 ? 'Fair' : 'Poor',
      color: '#3fb950',
    },
    {
      label: 'Active Alerts',
      value: String(alertCount),
      sparkline: [],
      trend: alertCount > 0 ? 'up' : 'flat',
      trendGood: alertCount === 0,
      delta: alertCount > 0 ? `${alertCount} firing` : 'None',
      color: alertCount > 0 ? '#f85149' : '#3fb950',
    },
  ]
}

function findMetric(
  metrics: Record<string, Record<string, MetricDataPoint[]>>,
  name: string
): MetricDataPoint[] {
  // Search across all services, prefer frontend
  if (metrics?.frontend?.[name]) return metrics.frontend[name]
  for (const svc of Object.values(metrics || {})) {
    if (svc[name] && svc[name].length > 0) return svc[name]
  }
  return []
}

function countAlerts(metrics: Record<string, Record<string, MetricDataPoint[]>>): number {
  let count = 0
  for (const svc of Object.values(metrics || {})) {
    if (svc.error_rate) {
      const last = svc.error_rate[svc.error_rate.length - 1]
      if (last && last.value > 5) count++
    }
    if (svc.latency_p95) {
      const last = svc.latency_p95[svc.latency_p95.length - 1]
      if (last && last.value > 1000) count++
    }
  }
  return count
}

export default function KpiCards({ metrics, traces }: KpiCardsProps) {
  const kpis = useMemo(() => computeKpis(metrics, traces), [metrics, traces])

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
      {kpis.map((kpi) => (
        <div
          key={kpi.label}
          className="bg-surface border border-borderSubtle rounded-lg p-3 animate-fade-in"
        >
          <div className="text-[11px] text-textSecondary mb-1">{kpi.label}</div>
          <div className="flex items-end justify-between gap-2">
            <span className="text-xl font-semibold font-mono text-textPrimary animate-count-up">
              {kpi.value}
            </span>
            {kpi.sparkline.length > 2 && (
              <div className="w-16 h-8">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={kpi.sparkline}>
                    <Line
                      type="monotone"
                      dataKey="v"
                      stroke={kpi.color}
                      strokeWidth={1.5}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 mt-1.5">
            {kpi.trend !== 'flat' && (
              <svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                fill={kpi.trendGood ? '#3fb950' : '#f85149'}
                className={kpi.trend === 'down' ? 'rotate-180' : ''}
              >
                <path d="M5 2L9 8H1L5 2Z" />
              </svg>
            )}
            <span
              className={`text-[10px] font-medium ${
                kpi.trendGood ? 'text-success' : 'text-error'
              }`}
            >
              {kpi.delta}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
