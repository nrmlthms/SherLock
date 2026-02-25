'use client'

interface ServiceHeaderProps {
  serviceName: string
  lastUpdated: string | null
}

export default function ServiceHeader({ serviceName, lastUpdated }: ServiceHeaderProps) {
  const timeAgo = lastUpdated ? getTimeAgo(lastUpdated) : null

  return (
    <div className="bg-surface border border-panelBorder/40 rounded-lg px-5 py-3 flex items-center justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-warning animate-pulse" />
        <span className="text-sm text-textSecondary">Service</span>
        <span className="text-sm font-semibold text-textPrimary font-mono">
          ecommerce/{serviceName}
        </span>
      </div>
      <div className="flex items-center gap-4">
        {timeAgo && (
          <span className="text-xs text-textSecondary">
            Latest metrics: <span className="text-textPrimary">{timeAgo}</span>
          </span>
        )}
        <span className="text-xs bg-background border border-border rounded px-2 py-1 text-textSecondary">
          Last 1h
        </span>
      </div>
    </div>
  )
}

function getTimeAgo(timestamp: string): string {
  const now = new Date()
  const then = new Date(timestamp)
  const diffMs = now.getTime() - then.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  return `${diffHr}h ${diffMin % 60}m ago`
}
