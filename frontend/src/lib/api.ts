import { Scenario } from './types'

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '/api'

export interface InvestigateRequest {
  message: string
  scenario: Scenario
  conversation_history?: Array<{ role: string; content: string }>
}

export async function* streamInvestigation(
  request: InvestigateRequest
): AsyncGenerator<{ event: string; data: any }> {
  const response = await fetch(`${API_BASE}/investigate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`)
  }

  if (!response.body) {
    throw new Error('No response body')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        break
      }

      buffer += decoder.decode(value, { stream: true })

      // Normalize line endings: \r\n -> \n
      buffer = buffer.replace(/\r\n/g, '\n')

      // SSE messages are separated by double newlines
      const messages = buffer.split('\n\n')
      // Keep the last (potentially incomplete) message in buffer
      buffer = messages.pop() || ''

      for (const message of messages) {
        if (!message.trim()) continue

        let eventType = 'message'
        let dataStr = ''

        for (const line of message.split('\n')) {
          const trimmed = line.trim()
          if (trimmed.startsWith('event:')) {
            eventType = trimmed.slice(6).trim()
          } else if (trimmed.startsWith('data:')) {
            dataStr = trimmed.slice(5).trim()
          }
        }

        if (dataStr) {
          try {
            const data = JSON.parse(dataStr)
            yield { event: eventType, data }
          } catch (e) {
            // skip unparseable data
          }
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}

export async function getScenarios() {
  const response = await fetch(`${API_BASE}/scenarios`)
  return response.json()
}
