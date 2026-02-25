'use client'

import { useRef, useEffect, useState } from 'react'
import { InvestigationState } from '@/lib/types'
import MessageBubble from './MessageBubble'
import ToolCallCard from './ToolCallCard'
import ConclusionCard from './ConclusionCard'
import ThinkingIndicator from './ThinkingIndicator'

interface ChatDrawerProps {
  open: boolean
  onClose: () => void
  state: InvestigationState
  onSubmit: (message: string) => void
  initialPrompt: string
}

export default function ChatDrawer({ open, onClose, state, onSubmit, initialPrompt }: ChatDrawerProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll on new content
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [state.messages, state.toolCalls, state.toolResults, state.conclusion])

  // Focus input when opened
  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300)
    }
  }, [open])

  // Pre-fill prompt when opened for first time with no messages
  useEffect(() => {
    if (open && state.messages.length === 0 && initialPrompt) {
      setInput(initialPrompt)
    }
  }, [open, state.messages.length, initialPrompt])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !state.isInvestigating) {
      onSubmit(input.trim())
      setInput('')
    }
  }

  // Filter thinking text (remove <think>...</think> and conclusion XML)
  const cleanMessages = state.messages.map((msg) => {
    if (msg.role === 'assistant') {
      let content = msg.content
      // Remove think blocks
      content = content.replace(/<think>[\s\S]*?<\/think>/g, '')
      // Remove FN_CALL lines and raw function calls
      content = content.replace(/FN_CALL=\w+\n?/g, '')
      content = content.replace(/^(get_\w+|query_\w+)\(.*\)$/gm, '')
      // Remove conclusion XML (we render it separately)
      content = content.replace(/<conclusion>[\s\S]*?<\/conclusion>/g, '')
      content = content.trim()
      return { ...msg, content }
    }
    return msg
  })

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-[480px] max-w-[90vw] bg-surface border-l border-border z-50 flex flex-col transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <div>
            <h2 className="text-base font-semibold text-textPrimary">Investigation</h2>
            {state.isInvestigating && (
              <span className="text-xs text-accent">Analyzing...</span>
            )}
            {state.conclusion && (
              <span className="text-xs text-success">Root cause identified</span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-textSecondary hover:text-textPrimary p-1 transition-colors"
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {state.messages.length === 0 && !state.isInvestigating && (
            <div className="text-center text-textSecondary text-sm mt-8">
              <p className="mb-2">Describe the incident to begin investigation</p>
              <p className="text-xs opacity-60">Sherlock will gather evidence, trace through services, and identify the root cause</p>
            </div>
          )}

          {cleanMessages.map((msg) =>
            msg.content ? <MessageBubble key={msg.id} message={msg} /> : null
          )}

          {state.toolCalls.map((tc) => {
            const result = state.toolResults.find((r) => r.tool_call_id === tc.id)
            return <ToolCallCard key={tc.id} toolCall={tc} result={result} />
          })}

          {state.conclusion && <ConclusionCard conclusion={state.conclusion} />}

          {state.isInvestigating && !state.conclusion && <ThinkingIndicator />}

          {state.error && (
            <div className="text-sm text-error bg-error bg-opacity-10 border border-error rounded p-3">
              {state.error}
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="border-t border-border p-3 shrink-0 flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={state.isInvestigating}
            placeholder="Describe the incident..."
            className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-textPrimary placeholder-textSecondary focus:outline-none focus:border-accent disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={state.isInvestigating || !input.trim()}
            className="bg-accent hover:bg-accentHover text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            Send
          </button>
        </form>
      </div>
    </>
  )
}
