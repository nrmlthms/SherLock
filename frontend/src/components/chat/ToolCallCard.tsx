import { ToolCall, ToolResult } from '@/lib/types'
import { useState } from 'react'

interface ToolCallCardProps {
  toolCall: ToolCall
  result?: ToolResult
}

export default function ToolCallCard({ toolCall, result }: ToolCallCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="mb-4 animate-slide-in">
      <div className="bg-surface border border-border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {!result && (
              <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
            )}
            <span className="text-accent font-mono text-sm font-semibold">
              {toolCall.name}
            </span>
          </div>
          <span className="text-xs text-textSecondary">
            {toolCall.timestamp.toLocaleTimeString()}
          </span>
        </div>

        <div className="text-xs text-textSecondary mb-2">
          <code className="bg-background px-2 py-1 rounded">
            {JSON.stringify(toolCall.arguments, null, 2)}
          </code>
        </div>

        {result && (
          <div className="mt-3 pt-3 border-t border-border">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs text-accent hover:text-accentHover mb-2"
            >
              {isExpanded ? '▼ Hide result' : '▶ Show result'}
            </button>

            {isExpanded && (
              <div className="text-xs bg-background p-3 rounded overflow-x-auto">
                <pre className="text-textSecondary">
                  {typeof result.result === 'string'
                    ? result.result
                    : JSON.stringify(result.result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
