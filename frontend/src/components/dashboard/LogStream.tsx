'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import Panel from './Panel'
import { LogEntry } from '@/lib/types'

interface LogStreamProps {
  logs: Record<string, LogEntry[]>
}

const LEVEL_COLORS: Record<string, string> = {
  ERROR: 'bg-error/20 text-error',
  WARNING: 'bg-warning/20 text-warning',
  WARN: 'bg-warning/20 text-warning',
  INFO: 'bg-accent/20 text-accent',
  DEBUG: 'bg-borderSubtle text-textSecondary',
}

type LogLevel = 'ERROR' | 'WARNING' | 'INFO'

export default function LogStream({ logs }: LogStreamProps) {
  const [filters, setFilters] = useState<Set<LogLevel>>(() => new Set<LogLevel>(['ERROR', 'WARNING', 'INFO']))
  const [autoScroll, setAutoScroll] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Flatten all service logs into a single sorted stream
  const allLogs = useMemo(() => {
    const flat: (LogEntry & { _service: string })[] = []
    for (const [service, entries] of Object.entries(logs || {})) {
      for (const entry of entries) {
        flat.push({ ...entry, _service: service })
      }
    }
    return flat.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  }, [logs])

  const filteredLogs = useMemo(() => {
    return allLogs.filter((log) => {
      const level = log.level?.toUpperCase()
      if (level === 'ERROR') return filters.has('ERROR')
      if (level === 'WARNING' || level === 'WARN') return filters.has('WARNING')
      if (level === 'INFO') return filters.has('INFO')
      return true // show DEBUG etc. always
    })
  }, [allLogs, filters])

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [filteredLogs, autoScroll])

  const toggleFilter = (level: LogLevel) => {
    setFilters((prev) => {
      const next = new Set(prev)
      if (next.has(level)) next.delete(level)
      else next.add(level)
      return next
    })
  }

  const handleScroll = () => {
    if (!scrollRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current
    setAutoScroll(scrollHeight - scrollTop - clientHeight < 40)
  }

  const levelFilterIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  )

  return (
    <Panel title="Log Stream" icon={levelFilterIcon} actions={
      <div className="flex items-center gap-1.5">
        {(['ERROR', 'WARNING', 'INFO'] as LogLevel[]).map((level) => (
          <button
            key={level}
            onClick={() => toggleFilter(level)}
            className={`text-[10px] font-semibold px-2 py-0.5 rounded transition-colors ${
              filters.has(level)
                ? LEVEL_COLORS[level]
                : 'bg-background text-textSecondary opacity-50'
            }`}
          >
            {level}
          </button>
        ))}
      </div>
    }>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="log-stream overflow-y-auto bg-background rounded font-mono text-xs leading-relaxed"
        style={{ maxHeight: 400, minHeight: 200 }}
      >
        {filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-textSecondary text-sm">
            No logs match current filters
          </div>
        ) : (
          filteredLogs.map((log, idx) => {
            const level = log.level?.toUpperCase()
            return (
              <div
                key={idx}
                className="flex gap-2 px-3 py-1 hover:bg-surfaceHover/50 transition-colors border-b border-borderSubtle/30"
              >
                <span className="text-textSecondary shrink-0 w-[72px]">
                  {formatLogTime(log.timestamp)}
                </span>
                <span className={`shrink-0 w-[52px] text-center text-[10px] font-semibold px-1 py-0.5 rounded ${
                  LEVEL_COLORS[level] || LEVEL_COLORS.DEBUG
                }`}>
                  {level}
                </span>
                <span className="text-accent shrink-0 w-[80px] truncate">
                  {log._service}
                </span>
                <span className="text-textPrimary break-all">{log.message}</span>
              </div>
            )
          })
        )}
      </div>

      {!autoScroll && filteredLogs.length > 0 && (
        <button
          onClick={() => {
            setAutoScroll(true)
            if (scrollRef.current) {
              scrollRef.current.scrollTop = scrollRef.current.scrollHeight
            }
          }}
          className="absolute bottom-6 right-6 text-[10px] bg-accent/20 text-accent px-2 py-1 rounded hover:bg-accent/30 transition-colors"
        >
          New logs ↓
        </button>
      )}
    </Panel>
  )
}

function formatLogTime(ts: string): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  } catch {
    return ts
  }
}
