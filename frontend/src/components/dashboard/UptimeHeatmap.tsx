'use client'

import { useMemo, useState } from 'react'
import Panel from './Panel'
import { MetricDataPoint } from '@/lib/types'

interface UptimeHeatmapProps {
  metrics: Record<string, Record<string, MetricDataPoint[]>>
}

interface CellData {
  service: string
  timestamp: string
  value: number
  time: string
}

function getCellColor(value: number, baseline: number): string {
  if (baseline <= 0) return '#0e4429'
  const ratio = value / baseline
  if (ratio <= 1.5) return '#0e4429'
  if (ratio <= 3.0) return '#006d32'
  if (ratio <= 8.0) return '#d29922'
  if (ratio <= 20) return '#f85149'
  return '#da3633'
}

function computeBaseline(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.floor(sorted.length * 0.25)
  return sorted[Math.min(idx, sorted.length - 1)]
}

export default function UptimeHeatmap({ metrics }: UptimeHeatmapProps) {
  const [tooltip, setTooltip] = useState<{ x: number; y: number; cell: CellData } | null>(null)

  const heatmapIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <rect x="7" y="7" width="3" height="9" />
      <rect x="14" y="7" width="3" height="5" />
    </svg>
  )

  const { services, timeLabels } = useMemo(() => {
    const serviceMap: Record<string, { data: MetricDataPoint[]; metricName: string }> = {}

    for (const [service, serviceMetrics] of Object.entries(metrics || {})) {
      if (serviceMetrics.latency_p95 && serviceMetrics.latency_p95.length > 0) {
        serviceMap[service] = { data: serviceMetrics.latency_p95, metricName: 'latency_p95' }
      } else if (serviceMetrics.error_rate && serviceMetrics.error_rate.length > 0) {
        serviceMap[service] = { data: serviceMetrics.error_rate, metricName: 'error_rate' }
      }
    }

    const allTimestamps = new Set<string>()
    for (const { data } of Object.values(serviceMap)) {
      for (const point of data) {
        allTimestamps.add(point.timestamp)
      }
    }
    const sortedTimestamps = Array.from(allTimestamps).sort()

    const labelInterval = Math.max(1, Math.floor(sortedTimestamps.length / 6))
    const labels = sortedTimestamps.map((ts, i) => ({
      index: i,
      label: i % labelInterval === 0
        ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '',
    }))

    const serviceRows = Object.entries(serviceMap).map(([service, { data }]) => {
      const valueMap = new Map(data.map((p) => [p.timestamp, p.value]))
      const values = sortedTimestamps.map((ts) => valueMap.get(ts) ?? 0)
      const baseline = computeBaseline(values)

      const cells: CellData[] = sortedTimestamps.map((ts, i) => ({
        service,
        timestamp: ts,
        value: values[i],
        time: new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))

      return { service, cells, baseline }
    })

    return { services: serviceRows, timeLabels: labels }
  }, [metrics])

  if (services.length === 0) {
    return null
  }

  return (
    <Panel title="Latency Overview" icon={heatmapIcon}>
      <div className="relative">
        <div className="flex flex-col gap-1">
          {services.map((row) => (
            <div key={row.service} className="flex items-center gap-2">
              <span className="text-xs text-textSecondary w-24 text-right truncate shrink-0">
                {row.service}
              </span>
              <div className="flex-1 grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${row.cells.length}, 1fr)` }}>
                {row.cells.map((cell, colIdx) => (
                  <div
                    key={colIdx}
                    className="h-[16px] rounded-[2px] cursor-pointer transition-opacity hover:opacity-80"
                    style={{ backgroundColor: getCellColor(cell.value, row.baseline) }}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect()
                      const parent = e.currentTarget.closest('.relative')
                      const parentRect = parent?.getBoundingClientRect()
                      setTooltip({
                        x: rect.left - (parentRect?.left ?? 0) + rect.width / 2,
                        y: rect.top - (parentRect?.top ?? 0) - 40,
                        cell,
                      })
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                ))}
              </div>
            </div>
          ))}

          {/* Time labels */}
          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0" />
            <div className="flex-1 grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${timeLabels.length}, 1fr)` }}>
              {timeLabels.map((tl, i) => (
                <div key={i} className="text-center overflow-hidden">
                  {tl.label && (
                    <span className="text-[9px] text-textSecondary whitespace-nowrap">
                      {tl.label}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tooltip */}
        {tooltip && (
          <div
            className="absolute z-10 pointer-events-none bg-surfaceRaised border border-borderSubtle rounded px-2.5 py-1.5 text-xs text-textPrimary shadow-lg"
            style={{ left: tooltip.x, top: tooltip.y, transform: 'translateX(-50%)' }}
          >
            <div className="font-semibold">{tooltip.cell.service}</div>
            <div className="text-textSecondary">{tooltip.cell.time} — {tooltip.cell.value.toFixed(1)}</div>
          </div>
        )}
      </div>
    </Panel>
  )
}
