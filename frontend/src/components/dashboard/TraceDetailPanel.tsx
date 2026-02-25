'use client'

import { useState } from 'react'
import Panel from './Panel'
import { Trace, TraceSpan } from '@/lib/types'

interface TraceDetailPanelProps {
  trace: Trace | null
}

// Consistent service color map
const SERVICE_COLORS: Record<string, string> = {
  frontend: '#58a6ff',
  checkout: '#d29922',
  cart: '#3fb950',
  discount_calculation: '#a371f7',
  payment: '#f0883e',
  inventory: '#79c0ff',
  shipping: '#56d364',
  postgres_main: '#a371f7',
  postgres_promo: '#bc8cff',
}

function getServiceColor(service: string): string {
  const key = service.toLowerCase().replace(/\s+/g, '_')
  return SERVICE_COLORS[key] || '#7d8590'
}

export default function TraceDetailPanel({ trace }: TraceDetailPanelProps) {
  const [hoveredSpan, setHoveredSpan] = useState<number | null>(null)

  if (!trace) {
    return (
      <Panel title="Trace Detail" subtitle="select a trace">
        <div className="flex items-center justify-center h-48 text-textSecondary text-sm">
          Click a trace in the table to view its waterfall
        </div>
      </Panel>
    )
  }

  const maxDuration = trace.total_duration_ms

  // Build span offset map (simplified: parent spans start at 0, children offset)
  const spanOffsets = computeSpanOffsets(trace.spans, maxDuration)

  // Timeline ruler ticks
  const rulerTicks = [0, 0.25, 0.5, 0.75, 1].map((pct) => ({
    pct,
    label: `${Math.round(pct * maxDuration)}ms`,
  }))

  return (
    <Panel
      title="Trace Detail"
      subtitle={`${trace.trace_id} · ${trace.total_duration_ms}ms · ${trace.spans.length} spans`}
    >
      {/* Timeline ruler — same flex layout as span rows for alignment */}
      <div className="flex items-end mb-2">
        <div className="w-[140px] shrink-0" />
        <div className="flex-1 relative h-7 border-b border-borderSubtle">
          {rulerTicks.map((tick) => (
            <div
              key={tick.pct}
              className="absolute top-0 h-full flex flex-col justify-end items-center"
              style={{ left: `${tick.pct * 100}%` }}
            >
              <div className="w-px h-2 bg-borderSubtle" />
              <span className="text-[9px] text-textSecondary whitespace-nowrap translate-y-px" style={{ transform: tick.pct === 1 ? 'translateX(-100%)' : tick.pct === 0 ? 'none' : 'translateX(-50%)' }}>
                {tick.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Waterfall spans */}
      <div className="space-y-1">
        {trace.spans.map((span, idx) => {
          const widthPct = Math.max((span.duration_ms / maxDuration) * 100, 3)
          const offsetPct = spanOffsets[idx] || 0
          const isBottleneck = span.duration_ms > maxDuration * 0.5
          const depth = span.parent ? 1 : 0
          const serviceColor = getServiceColor(span.service)
          const isHovered = hoveredSpan === idx

          return (
            <div
              key={idx}
              className="group"
              onMouseEnter={() => setHoveredSpan(idx)}
              onMouseLeave={() => setHoveredSpan(null)}
            >
              <div className="flex items-center">
                {/* Label area — fixed width matching ruler spacer */}
                <div className="w-[140px] shrink-0 flex items-center pr-2" style={{ paddingLeft: `${depth * 14}px` }}>
                  {depth > 0 && (
                    <svg width="12" height="16" className="shrink-0 mr-1">
                      <path d="M6 0 L6 8 L12 8" fill="none" stroke="#30363d" strokeWidth="1" />
                    </svg>
                  )}
                  <div className="truncate">
                    <span className="text-[11px] font-mono font-medium" style={{ color: serviceColor }}>
                      {span.service}
                    </span>
                    <span className="text-[10px] text-textSecondary ml-1">
                      {span.operation}
                    </span>
                  </div>
                </div>

                {/* Bar area — flex-1 matches ruler bar area */}
                <div className="flex-1 relative h-6">
                  <div
                    className={`absolute top-0.5 h-5 rounded flex items-center px-2 transition-all duration-200 ${
                      isHovered ? 'ring-1 ring-white/20' : ''
                    }`}
                    style={{
                      left: `${offsetPct}%`,
                      width: `${widthPct}%`,
                      background: span.error
                        ? `linear-gradient(90deg, rgba(248,81,73,0.5), rgba(248,81,73,0.2))`
                        : isBottleneck
                          ? `linear-gradient(90deg, rgba(210,153,34,0.5), rgba(210,153,34,0.2))`
                          : `linear-gradient(90deg, ${serviceColor}66, ${serviceColor}22)`,
                    }}
                  >
                    <span className="text-[10px] text-textPrimary font-mono whitespace-nowrap">
                      {span.duration_ms}ms
                    </span>
                  </div>
                </div>
              </div>

              {/* Hover tooltip with attributes */}
              {isHovered && span.attributes && Object.keys(span.attributes).length > 0 && (
                <div className="ml-[140px] mt-0.5 mb-1 flex gap-1.5 flex-wrap animate-fade-in">
                  {Object.entries(span.attributes).map(([key, value]) => (
                    <span
                      key={key}
                      className="text-[10px] bg-background border border-borderSubtle rounded px-1.5 py-0.5 text-textSecondary"
                    >
                      {key}: {String(value)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function computeSpanOffsets(spans: TraceSpan[], maxDuration: number): number[] {
  // Simple offset: root spans at 0, child spans get a small offset based on parent position
  const offsets: number[] = []
  const parentIndices = new Map<string, number>()

  spans.forEach((span, idx) => {
    const key = `${span.service}::${span.operation}`
    if (!span.parent) {
      offsets.push(0)
    } else {
      const parentIdx = parentIndices.get(span.parent)
      if (parentIdx !== undefined) {
        // Offset child slightly after parent start
        const parentWidth = (spans[parentIdx].duration_ms / maxDuration) * 100
        const parentOffset = offsets[parentIdx] || 0
        offsets.push(Math.min(parentOffset + parentWidth * 0.05, 70))
      } else {
        offsets.push(2)
      }
    }
    parentIndices.set(key, idx)
  })

  return offsets
}
