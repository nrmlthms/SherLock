import { useReducer, useCallback } from 'react'
import { InvestigationState, Message, ToolCall, ToolResult, Conclusion, Trace, ServiceGraph } from '@/lib/types'
import { streamInvestigation, InvestigateRequest } from '@/lib/api'

type Action =
  | { type: 'START_INVESTIGATION' }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'APPEND_TEXT'; payload: string }
  | { type: 'ADD_TOOL_CALL'; payload: ToolCall }
  | { type: 'ADD_TOOL_RESULT'; payload: ToolResult }
  | { type: 'SET_CONCLUSION'; payload: Conclusion }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'DONE' }
  | { type: 'RESET' }

const initialState: InvestigationState = {
  messages: [],
  toolCalls: [],
  toolResults: [],
  hypotheses: [],
  conclusion: null,
  isInvestigating: false,
  error: null,
  metrics: {},
  deployments: [],
  logs: [],
  serviceGraph: null,
  traces: [],
}

function investigationReducer(state: InvestigationState, action: Action): InvestigationState {
  switch (action.type) {
    case 'START_INVESTIGATION':
      return {
        ...state,
        isInvestigating: true,
        error: null,
      }

    case 'ADD_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.payload],
      }

    case 'APPEND_TEXT': {
      const messages = [...state.messages]
      const lastMessage = messages[messages.length - 1]

      if (lastMessage && lastMessage.role === 'assistant') {
        lastMessage.content += action.payload
      } else {
        messages.push({
          id: Date.now().toString(),
          role: 'assistant',
          content: action.payload,
          timestamp: new Date(),
        })
      }

      return {
        ...state,
        messages,
      }
    }

    case 'ADD_TOOL_CALL':
      return {
        ...state,
        toolCalls: [...state.toolCalls, action.payload],
      }

    case 'ADD_TOOL_RESULT': {
      const newToolResults = [...state.toolResults, action.payload]

      let newMetrics = { ...state.metrics }
      let newDeployments = [...state.deployments]
      let newLogs = [...state.logs]
      let newServiceGraph = state.serviceGraph
      let newTraces = [...state.traces]

      const { name, result } = action.payload

      if (name === 'get_metrics' && Array.isArray(result)) {
        const metricName = state.toolCalls.find(
          (tc) => tc.id === action.payload.tool_call_id
        )?.arguments.metric || 'unknown'
        newMetrics[metricName] = result
      } else if (name === 'get_recent_deployments' && Array.isArray(result)) {
        newDeployments = [...result]
      } else if (name === 'query_logs' && Array.isArray(result)) {
        newLogs = [...newLogs, ...result]
      } else if (name === 'get_service_graph' && result && result.nodes) {
        newServiceGraph = result
      } else if (name === 'get_trace' && result && result.spans) {
        newTraces = [...newTraces, result]
      }

      return {
        ...state,
        toolResults: newToolResults,
        metrics: newMetrics,
        deployments: newDeployments,
        logs: newLogs,
        serviceGraph: newServiceGraph,
        traces: newTraces,
      }
    }

    case 'SET_CONCLUSION':
      return {
        ...state,
        conclusion: action.payload,
      }

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        isInvestigating: false,
      }

    case 'DONE':
      return {
        ...state,
        isInvestigating: false,
      }

    case 'RESET':
      return initialState

    default:
      return state
  }
}

export function useInvestigation() {
  const [state, dispatch] = useReducer(investigationReducer, initialState)

  const startInvestigation = useCallback(async (request: InvestigateRequest) => {
    dispatch({ type: 'RESET' })
    dispatch({ type: 'START_INVESTIGATION' })

    dispatch({
      type: 'ADD_MESSAGE',
      payload: {
        id: Date.now().toString(),
        role: 'user',
        content: request.message,
        timestamp: new Date(),
      },
    })

    try {
      for await (const { event, data } of streamInvestigation(request)) {
        if (event === 'text') {
          dispatch({ type: 'APPEND_TEXT', payload: data.content })
        } else if (event === 'tool_call') {
          dispatch({
            type: 'ADD_TOOL_CALL',
            payload: {
              id: data.id,
              name: data.name,
              arguments: data.arguments,
              timestamp: new Date(),
            },
          })
        } else if (event === 'tool_result') {
          dispatch({
            type: 'ADD_TOOL_RESULT',
            payload: {
              tool_call_id: data.tool_call_id,
              name: data.name,
              result: data.result,
              timestamp: new Date(),
            },
          })
        } else if (event === 'conclusion') {
          dispatch({ type: 'SET_CONCLUSION', payload: data })
        } else if (event === 'done') {
          dispatch({ type: 'DONE' })
        } else if (event === 'error') {
          dispatch({ type: 'SET_ERROR', payload: data.error })
        }
      }
    } catch (error) {
      dispatch({
        type: 'SET_ERROR',
        payload: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  }, [])

  return {
    state,
    startInvestigation,
  }
}
