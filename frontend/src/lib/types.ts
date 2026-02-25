export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
}

export interface ToolCall {
  id: string
  name: string
  arguments: Record<string, any>
  timestamp: Date
}

export interface ToolResult {
  tool_call_id: string
  name: string
  result: any
  timestamp: Date
}

export interface Hypothesis {
  hypothesis: string
  confidence: string
  reasoning: string
}

export interface Conclusion {
  root_cause: string
  evidence: string[]
  immediate_fix: string
  recommendations: string[]
}

export interface MetricDataPoint {
  timestamp: string
  value: number
  provider?: string
}

export interface Deployment {
  id: string
  service: string
  version: string
  timestamp: string
  author: string
  summary: string
  status: string
}

export interface LogEntry {
  timestamp: string
  level: string
  message: string
  [key: string]: any
}

export type SSEEventType =
  | 'text'
  | 'tool_call'
  | 'tool_result'
  | 'hypothesis'
  | 'conclusion'
  | 'done'
  | 'error'

export interface SSEEvent {
  event: SSEEventType
  data: any
}

export interface ServiceGraphNode {
  id: string
  label: string
  type: 'service' | 'database' | 'external'
  healthy: boolean
}

export interface ServiceGraphEdge {
  source: string
  target: string
  latency?: 'high' | 'normal'
}

export interface ServiceGraph {
  nodes: ServiceGraphNode[]
  edges: ServiceGraphEdge[]
}

export interface TraceSpan {
  service: string
  operation: string
  duration_ms: number
  parent?: string
  error?: boolean
  attributes?: Record<string, any>
}

export interface Trace {
  trace_id: string
  total_duration_ms: number
  spans: TraceSpan[]
}

export interface InvestigationState {
  messages: Message[]
  toolCalls: ToolCall[]
  toolResults: ToolResult[]
  hypotheses: Hypothesis[]
  conclusion: Conclusion | null
  isInvestigating: boolean
  error: string | null
  metrics: Record<string, MetricDataPoint[]>
  deployments: Deployment[]
  logs: LogEntry[]
  serviceGraph: ServiceGraph | null
  traces: Trace[]
}

// Dashboard-specific types
export interface OperationMetrics {
  operation: string
  service: string
  p95_duration_ms: number
  error_rate: number
  rate: number
  count: number
}

export interface OutboundService {
  service: string
  type: 'service' | 'database' | 'external'
  p95_duration_ms: number
  error_rate: number
  healthy: boolean
}

export interface TraceListItem {
  trace_id: string
  name: string
  root_service: string
  start_time: string
  status: 'ok' | 'error' | 'slow'
  duration_ms: number
  span_count: number
}

export type Scenario = 'discount_code_latency' | 'deployment_bug' | 'third_party_outage'

export interface ScenarioInfo {
  id: Scenario
  name: string
  description: string
  initialPrompt: string
}
