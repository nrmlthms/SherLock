import { LogEntry } from '@/lib/types'

interface LogViewerProps {
  logs: LogEntry[]
  maxLogs?: number
}

export default function LogViewer({ logs, maxLogs = 10 }: LogViewerProps) {
  if (logs.length === 0) {
    return null
  }

  const displayLogs = logs.slice(0, maxLogs)

  const getLevelColor = (level: string) => {
    switch (level.toUpperCase()) {
      case 'ERROR':
        return 'text-error'
      case 'WARNING':
        return 'text-warning'
      case 'INFO':
        return 'text-accent'
      default:
        return 'text-textSecondary'
    }
  }

  return (
    <div className="bg-surface border border-border rounded-lg p-4 mb-4 animate-slide-in">
      <h3 className="text-sm font-semibold text-textPrimary mb-3">Recent Logs</h3>

      <div className="space-y-2 font-mono text-xs">
        {displayLogs.map((log, idx) => (
          <div
            key={idx}
            className="bg-background rounded p-2 border border-border hover:border-accent transition-colors"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-textSecondary">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
              <span className={`font-semibold ${getLevelColor(log.level)}`}>
                {log.level}
              </span>
            </div>
            <div className="text-textSecondary break-words">{log.message}</div>
          </div>
        ))}
      </div>

      {logs.length > maxLogs && (
        <div className="text-xs text-textSecondary mt-2">
          Showing {maxLogs} of {logs.length} logs
        </div>
      )}
    </div>
  )
}
