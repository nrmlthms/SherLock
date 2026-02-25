'use client'

import Panel from './Panel'
import { OperationMetrics } from '@/lib/types'

interface OperationsTableProps {
  operations: OperationMetrics[]
}

export default function OperationsTable({ operations }: OperationsTableProps) {
  const maxDuration = Math.max(...operations.map((o) => o.p95_duration_ms), 1)

  const tableIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  )

  return (
    <Panel title="HTTP Operations" subtitle={`${operations.length} operations`} icon={tableIcon}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-textSecondary border-b border-borderSubtle">
              <th className="text-left pb-2 font-medium">Operation</th>
              <th className="text-right pb-2 font-medium">Duration (p95)</th>
              <th className="text-right pb-2 font-medium">Error %</th>
              <th className="text-right pb-2 font-medium">Rate</th>
            </tr>
          </thead>
          <tbody>
            {operations.map((op, idx) => (
              <tr
                key={`${op.service}-${op.operation}`}
                className={`border-b border-borderSubtle/50 hover:bg-surfaceHover transition-colors ${
                  idx % 2 === 1 ? 'bg-background/30' : ''
                }`}
              >
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-textSecondary font-mono">{op.service}</span>
                    <span className="text-textPrimary font-mono text-xs">{op.operation}</span>
                  </div>
                </td>
                <td className="py-2 text-right font-mono">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-12 h-1.5 bg-background rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          op.p95_duration_ms > 1000 ? 'bg-error' : op.p95_duration_ms > 500 ? 'bg-warning' : 'bg-accent'
                        }`}
                        style={{ width: `${Math.min((op.p95_duration_ms / maxDuration) * 100, 100)}%` }}
                      />
                    </div>
                    <span className={`text-xs ${op.p95_duration_ms > 1000 ? 'text-error' : op.p95_duration_ms > 500 ? 'text-warning' : 'text-textPrimary'}`}>
                      {op.p95_duration_ms.toFixed(0)}ms
                    </span>
                  </div>
                </td>
                <td className="py-2 text-right font-mono">
                  <span className={`text-xs ${op.error_rate > 5 ? 'text-error' : op.error_rate > 1 ? 'text-warning' : 'text-success'}`}>
                    {op.error_rate.toFixed(1)}%
                  </span>
                </td>
                <td className="py-2 text-right font-mono text-xs text-textSecondary">
                  {op.rate.toFixed(1)}/min
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
