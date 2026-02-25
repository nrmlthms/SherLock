'use client'

import { useRef, useEffect } from 'react'
import { InvestigationState } from '@/lib/types'
import MessageBubble from './MessageBubble'
import ToolCallCard from './ToolCallCard'
import ConclusionCard from './ConclusionCard'
import ThinkingIndicator from './ThinkingIndicator'
import InputBar from './InputBar'

interface ChatPanelProps {
  state: InvestigationState
  onSubmit: (message: string) => void
}

export default function ChatPanel({ state, onSubmit }: ChatPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [state.messages, state.toolCalls, state.toolResults])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border p-4">
        <h2 className="text-xl font-bold text-textPrimary">Investigation</h2>
        {state.error && (
          <div className="mt-2 text-sm text-error bg-error bg-opacity-10 border border-error rounded p-2">
            Error: {state.error}
          </div>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
        {state.messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {state.toolCalls.map((toolCall) => {
          const result = state.toolResults.find((r) => r.tool_call_id === toolCall.id)
          return <ToolCallCard key={toolCall.id} toolCall={toolCall} result={result} />
        })}

        {state.conclusion && <ConclusionCard conclusion={state.conclusion} />}

        {state.isInvestigating && !state.conclusion && <ThinkingIndicator />}
      </div>

      {/* Input */}
      <div className="border-t border-border p-4">
        <InputBar onSubmit={onSubmit} disabled={state.isInvestigating} />
      </div>
    </div>
  )
}
