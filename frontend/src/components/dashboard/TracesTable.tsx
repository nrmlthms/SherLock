'use client'

import Panel from './Panel'
import { TraceListItem } from '@/lib/types'

interface TracesTableProps {
  traces: TraceListItem[]
  selectedTraceId: string | null
  onSelectTrace: (traceId: string) => void
}

export default function TracesTable({ traces, selectedTraceId, onSelectTrace }: TracesTableProps) {
  const traceIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
      <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
    </svg>
  )

  return (
    <Panel title="Traces" subtitle={`${traces.length} traces`} icon={traceIcon}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-textSecondary border-b border-borderSubtle">
              <th className="text-left pb-2 font-medium">Name</th>
              <th className="text-right pb-2 font-medium">Spans</th>
              <th className="text-right pb-2 font-medium">Time</th>
              <th className="text-center pb-2 font-medium">Status</th>
              <th className="text-right pb-2 font-medium">Duration</th>
            </tr>
          </thead>
          <tbody>
            {traces.map((t, idx) => (
              <tr
                key={t.trace_id}
                onClick={() => onSelectTrace(t.trace_id)}
                className={`border-b border-borderSubtle/50 cursor-pointer transition-colors ${
                  selectedTraceId === t.trace_id
                    ? 'bg-accentMuted/20'
                    : idx % 2 === 1 ? 'bg-background/30 hover:bg-surfaceHover' : 'hover:bg-surfaceHover'
                }`}
              >
                <td className="py-2 pr-3">
                  <div className="flex flex-col">
                    <span className="text-textPrimary text-xs font-mono truncate max-w-[180px]">
                      {t.name}
                    </span>
                    <span className="text-[10px] text-textSecondary">{t.root_service}</span>
                  </div>
                </td>
                <td className="py-2 text-right font-mono text-xs text-textSecondary">
                  {t.span_count}
                </td>
                <td className="py-2 text-right text-xs text-textSecondary whitespace-nowrap">
                  {formatRelativeTime(t.start_time)}
                </td>
                <td className="py-2 text-center">
                  <StatusBadge status={t.status} />
                </td>
                <td className="py-2 text-right font-mono text-xs">
                  <span className={t.duration_ms > 1000 ? 'text-error' : t.duration_ms > 500 ? 'text-warning' : 'text-textPrimary'}>
                    {t.duration_ms.toFixed(0)}ms
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

function StatusBadge({ status }: { status: 'ok' | 'error' | 'slow' }) {
  const config = {
    ok: { label: 'OK', className: 'bg-success/20 text-success' },
    error: { label: 'ERR', className: 'bg-error/20 text-error' },
    slow: { label: 'SLOW', className: 'bg-warning/20 text-warning' },
  }
  const { label, className } = config[status]
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${className}`}>
      {label}
    </span>
  )
}

function formatRelativeTime(timestamp: string): string {
  try {
    const now = new Date()
    const then = new Date(timestamp)
    const diffMin = Math.floor((now.getTime() - then.getTime()) / 60000)
    if (diffMin < 1) return 'just now'
    if (diffMin < 60) return `${diffMin}m ago`
    const diffHr = Math.floor(diffMin / 60)
    if (diffHr < 24) return `${diffHr}h ago`
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return timestamp
  }
}
