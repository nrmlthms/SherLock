'use client'

import { useState } from 'react'
import Panel from './Panel'
import { Deployment } from '@/lib/types'

interface DeploymentsListProps {
  deployments: Deployment[]
}

export default function DeploymentsList({ deployments }: DeploymentsListProps) {
  const [expanded, setExpanded] = useState<string | null>(null)

  const recent = deployments.slice(0, 5)

  const deployIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  )

  if (recent.length === 0) {
    return (
      <Panel title="Recent Deploys" icon={deployIcon}>
        <div className="text-sm text-textSecondary text-center py-4">No deployments</div>
      </Panel>
    )
  }

  return (
    <Panel title="Recent Deploys" icon={deployIcon}>
      <div className="space-y-1">
        {recent.map((dep) => {
          const isExpanded = expanded === dep.id
          const statusColor = dep.status === 'success' ? 'bg-success' : dep.status === 'failed' ? 'bg-error' : 'bg-warning'

          return (
            <div key={dep.id}>
              <button
                onClick={() => setExpanded(isExpanded ? null : dep.id)}
                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-surfaceHover transition-colors text-left"
              >
                <div className={`w-1.5 h-1.5 rounded-full ${statusColor} shrink-0`} />
                <span className="font-mono text-xs text-accent truncate">{dep.version}</span>
                <span className="text-[11px] text-textSecondary truncate flex-1">{dep.service}</span>
                <span className="text-[10px] text-textSecondary shrink-0">{formatRelativeTime(dep.timestamp)}</span>
              </button>
              {isExpanded && (
                <div className="ml-6 pl-2 border-l border-borderSubtle text-[11px] text-textSecondary py-1 space-y-0.5 animate-fade-in">
                  <div>Author: <span className="text-textPrimary">{dep.author}</span></div>
                  <div>Summary: <span className="text-textPrimary">{dep.summary}</span></div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Panel>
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
    return `${Math.floor(diffHr / 24)}d ago`
  } catch {
    return timestamp
  }
}
