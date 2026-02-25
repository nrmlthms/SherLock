'use client'

import { useState } from 'react'

interface IncidentBannerProps {
  description: string
  severity?: 'P1' | 'P2' | 'P3'
  affectedServices?: number
  startedAt?: string
}

export default function IncidentBanner({
  description,
  severity = 'P2',
  affectedServices = 3,
  startedAt,
}: IncidentBannerProps) {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed || !description) return null

  const severityColors = {
    P1: 'bg-error/20 text-error border-error/40',
    P2: 'bg-warning/20 text-warning border-warning/40',
    P3: 'bg-accent/20 text-accent border-accent/40',
  }

  const dotColors = {
    P1: 'bg-error',
    P2: 'bg-warning',
    P3: 'bg-accent',
  }

  const timeSinceStart = startedAt ? getTimeSince(startedAt) : '~15m'

  return (
    <div className="mx-4 mt-3 border border-borderSubtle rounded-lg bg-surfaceRaised/50 flex items-center px-4 py-2.5 gap-3 animate-fade-in"
      style={{ borderLeftWidth: 3, borderLeftColor: severity === 'P1' ? '#f85149' : '#d29922' }}
    >
      {/* Pulsing dot */}
      <div className={`w-2 h-2 rounded-full ${dotColors[severity]} animate-pulse shrink-0`} />

      {/* Severity badge */}
      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${severityColors[severity]} shrink-0`}>
        {severity}
      </span>

      {/* Description */}
      <span className="text-sm text-textPrimary truncate flex-1">
        {description}
      </span>

      {/* Meta info */}
      <div className="flex items-center gap-4 shrink-0 text-xs text-textSecondary">
        <span>{timeSinceStart} ago</span>
        <span>{affectedServices} services affected</span>
      </div>

      {/* Dismiss */}
      <button
        onClick={() => setDismissed(true)}
        className="text-textSecondary hover:text-textPrimary transition-colors shrink-0"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  )
}

function getTimeSince(timestamp: string): string {
  const now = new Date()
  const then = new Date(timestamp)
  const diffMs = now.getTime() - then.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return '<1m'
  if (diffMin < 60) return `${diffMin}m`
  const diffHr = Math.floor(diffMin / 60)
  return `${diffHr}h ${diffMin % 60}m`
}
