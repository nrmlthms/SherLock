'use client'

import { Trace } from '@/lib/types'

interface TraceViewProps {
  trace: Trace
}

export default function TraceView({ trace }: TraceViewProps) {
  const maxDuration = trace.total_duration_ms

  return (
    <div className="bg-surface border border-border rounded-lg p-4 mb-4 animate-slide-in">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-textPrimary">
          Trace: {trace.trace_id}
        </h3>
        <span className={`text-xs font-mono ${trace.total_duration_ms > 1000 ? 'text-error' : 'text-success'}`}>
          {trace.total_duration_ms}ms total
        </span>
      </div>

      <div className="space-y-2">
        {trace.spans.map((span, idx) => {
          const widthPct = Math.max((span.duration_ms / maxDuration) * 100, 5)
          const isBottleneck = span.duration_ms > maxDuration * 0.5

          return (
            <div key={idx} className="group">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-textSecondary w-32 truncate font-mono">
                  {span.service}
                </span>
                <span className="text-xs text-textSecondary truncate">
                  {span.operation}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-background rounded h-5 overflow-hidden">
                  <div
                    className={`h-full rounded flex items-center px-2 transition-all ${
                      span.error
                        ? 'bg-error bg-opacity-40'
                        : isBottleneck
                          ? 'bg-warning bg-opacity-40'
                          : 'bg-accent bg-opacity-30'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  >
                    <span className="text-xs text-textPrimary font-mono whitespace-nowrap">
                      {span.duration_ms}ms
                    </span>
                  </div>
                </div>
              </div>
              {span.attributes && (
                <div className="mt-1 flex gap-2 flex-wrap">
                  {Object.entries(span.attributes).map(([key, value]) => (
                    <span
                      key={key}
                      className="text-xs bg-background border border-border rounded px-1.5 py-0.5 text-textSecondary"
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
    </div>
  )
}
