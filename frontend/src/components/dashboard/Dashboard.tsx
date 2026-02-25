'use client'

import { useState, useMemo } from 'react'
import Panel from './Panel'
import KpiCards from './KpiCards'
import OperationsTable from './OperationsTable'
import OutboundServicesTable from './OutboundServicesTable'
import TracesTable from './TracesTable'
import UptimeHeatmap from './UptimeHeatmap'
import TraceDetailPanel from './TraceDetailPanel'
import LogStream from './LogStream'
import DeploymentsList from './DeploymentsList'
import MetricsChart from '@/components/timeline/MetricsChart'
import ServiceGraph from '@/components/timeline/ServiceGraph'
import {
  Trace,
  TraceSpan,
  OperationMetrics,
  OutboundService,
  TraceListItem,
  ServiceGraphEdge,
  ServiceGraphNode,
  MetricDataPoint,
} from '@/lib/types'

interface DashboardProps {
  telemetry: {
    service_graph: any
    metrics: Record<string, Record<string, any[]>>
    deployments: any[]
    traces: Record<string, any>
    logs: Record<string, any[]>
  }
  scenarioDescription: string
  activeTab: string
}

// Derive operation metrics by aggregating spans across all traces
function deriveOperations(traces: Record<string, Trace>): OperationMetrics[] {
  const opMap = new Map<string, { durations: number[]; errors: number; total: number; service: string }>()

  for (const trace of Object.values(traces)) {
    for (const span of trace.spans) {
      const key = `${span.service}::${span.operation}`
      const entry = opMap.get(key) || { durations: [], errors: 0, total: 0, service: span.service }
      entry.durations.push(span.duration_ms)
      if (span.error) entry.errors++
      entry.total++
      opMap.set(key, entry)
    }
  }

  return Array.from(opMap.entries()).map(([key, data]) => {
    const sorted = [...data.durations].sort((a, b) => a - b)
    const p95Idx = Math.floor(sorted.length * 0.95)
    return {
      operation: key.split('::')[1],
      service: data.service,
      p95_duration_ms: sorted[Math.min(p95Idx, sorted.length - 1)],
      error_rate: (data.errors / data.total) * 100,
      rate: data.total * 2,
      count: data.total,
    }
  }).sort((a, b) => b.p95_duration_ms - a.p95_duration_ms)
}

// Derive outbound services from service graph edges + node info
function deriveOutboundServices(
  graph: { nodes: ServiceGraphNode[]; edges: ServiceGraphEdge[] } | null,
  traces: Record<string, Trace>
): OutboundService[] {
  if (!graph) return []

  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]))
  const serviceDurations = new Map<string, number[]>()
  for (const trace of Object.values(traces)) {
    for (const span of trace.spans) {
      const key = span.service.toLowerCase().replace(/\s+/g, '_')
      const list = serviceDurations.get(key) || []
      list.push(span.duration_ms)
      serviceDurations.set(key, list)
    }
  }

  const targets = new Set<string>()
  for (const edge of graph.edges) {
    targets.add(edge.target)
  }

  return Array.from(targets).map((targetId) => {
    const node = nodeMap.get(targetId)
    const durations = serviceDurations.get(targetId) || []
    const sorted = [...durations].sort((a, b) => a - b)
    const p95Idx = Math.floor(sorted.length * 0.95)

    return {
      service: node?.label || targetId,
      type: node?.type || 'service',
      p95_duration_ms: sorted.length > 0 ? sorted[Math.min(p95Idx, sorted.length - 1)] : 0,
      error_rate: node?.healthy === false ? 5.0 : 0,
      healthy: node?.healthy ?? true,
    }
  }).sort((a, b) => b.p95_duration_ms - a.p95_duration_ms)
}

// Derive trace list items from traces map
function deriveTraceList(traces: Record<string, Trace>): TraceListItem[] {
  return Object.values(traces).map((trace) => {
    const rootSpan = trace.spans[0]
    const hasError = trace.spans.some((s: TraceSpan) => s.error)
    const isSlow = trace.total_duration_ms > 1000

    return {
      trace_id: trace.trace_id,
      name: rootSpan ? `${rootSpan.operation}` : trace.trace_id,
      root_service: rootSpan?.service || 'unknown',
      start_time: rootSpan?.attributes?.timestamp || '2026-02-13T14:00:00Z',
      status: hasError ? 'error' as const : isSlow ? 'slow' as const : 'ok' as const,
      duration_ms: trace.total_duration_ms,
      span_count: trace.spans.length,
    }
  }).sort((a, b) => b.duration_ms - a.duration_ms)
}

export default function Dashboard({ telemetry, scenarioDescription, activeTab }: DashboardProps) {
  const { service_graph, metrics, traces, logs, deployments } = telemetry

  // Selected trace state — default to the slowest trace
  const traceEntries = Object.values(traces || {}) as Trace[]
  const defaultTraceId = traceEntries.length > 0
    ? traceEntries.reduce((slow, t) => (t.total_duration_ms > slow.total_duration_ms ? t : slow)).trace_id
    : null

  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(defaultTraceId)

  // Derived data
  const operations = useMemo(() => deriveOperations(traces || {}), [traces])
  const outboundServices = useMemo(() => deriveOutboundServices(service_graph, traces || {}), [service_graph, traces])
  const traceList = useMemo(() => deriveTraceList(traces || {}), [traces])

  // Get the selected trace object
  const selectedTrace: Trace | null = selectedTraceId ? (traces[selectedTraceId] || null) : null

  // Service list for dropdown & selected service state
  const serviceKeys = useMemo(() => Object.keys(metrics || {}), [metrics])
  const [selectedService, setSelectedService] = useState<string>('checkout')

  const METRIC_CONFIG: Record<string, { color: string; unit: string }> = {
    latency_p95: { color: '#d29922', unit: 'ms' },
    error_rate: { color: '#f85149', unit: '%' },
    request_rate: { color: '#58a6ff', unit: '/min' },
    db_queries_per_request: { color: '#a371f7', unit: '/req' },
    db_connections: { color: '#a371f7', unit: '' },
    thread_pool_active: { color: '#a371f7', unit: '' },
    external_api_latency: { color: '#d29922', unit: 'ms' },
    gc_pause_ms: { color: '#f85149', unit: 'ms' },
    cache_hit_rate: { color: '#3fb950', unit: '%' },
    cache_miss_rate: { color: '#f85149', unit: '%' },
    memory_usage_mb: { color: '#a371f7', unit: 'MB' },
    active_connections: { color: '#a371f7', unit: '' },
    query_latency_ms: { color: '#d29922', unit: 'ms' },
  }

  const formatName = (name: string) =>
    name.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

  const latencyCharts = useMemo(() => {
    const serviceMetrics = metrics?.[selectedService]
    if (!serviceMetrics) return []

    const charts: { title: string; data: MetricDataPoint[]; color: string; unit: string }[] = []
    for (const [metricName, dataPoints] of Object.entries(serviceMetrics)) {
      if (Array.isArray(dataPoints) && dataPoints.length > 0) {
        const cfg = METRIC_CONFIG[metricName] || { color: '#3fb950', unit: '' }
        charts.push({
          title: `${formatName(selectedService)} — ${formatName(metricName)}`,
          data: dataPoints,
          color: cfg.color,
          unit: cfg.unit,
        })
      }
    }
    return charts
  }, [metrics, selectedService])

  // Render different content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case 'traces':
        return (
          <div className="space-y-4">
            <TracesTable
              traces={traceList}
              selectedTraceId={selectedTraceId}
              onSelectTrace={setSelectedTraceId}
            />
            <TraceDetailPanel trace={selectedTrace} />
          </div>
        )

      case 'logs':
        return <LogStream logs={logs || {}} />

      case 'service-map':
        return service_graph ? (
          <ServiceGraph graph={service_graph} fullWidth />
        ) : (
          <div className="text-sm text-textSecondary text-center py-12">No service graph data available</div>
        )

      case 'alerts':
        return (
          <div className="space-y-4">
            <KpiCards metrics={metrics || {}} traces={traces || {}} />
            <div className="text-sm text-textSecondary text-center py-12 bg-surface border border-borderSubtle rounded-lg">
              Alert configurations and firing alerts will appear here
            </div>
          </div>
        )

      default:
        // Overview tab — main dashboard
        return renderOverview()
    }
  }

  const renderOverview = () => (
    <div className="space-y-4">
      {/* KPI Cards */}
      <KpiCards metrics={metrics || {}} traces={traces || {}} />

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN — col-span-7: heatmap, metrics, trace detail */}
        <div className="lg:col-span-7 space-y-4">
          <UptimeHeatmap metrics={metrics || {}} />

          {/* Service Metrics with dropdown filter */}
          <Panel title="Service Metrics" actions={
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value)}
              className="bg-background border border-borderSubtle rounded px-2 py-1 text-xs text-textPrimary focus:outline-none focus:border-accent"
            >
              {serviceKeys.map((svc) => (
                <option key={svc} value={svc}>{svc}</option>
              ))}
            </select>
          }>
            {latencyCharts.length > 0 ? (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {latencyCharts.map((chart, idx) => (
                  <MetricsChart
                    key={`${selectedService}-${idx}`}
                    title={chart.title}
                    data={chart.data}
                    color={chart.color}
                    unit={chart.unit}
                  />
                ))}
              </div>
            ) : (
              <div className="text-sm text-textSecondary py-4 text-center">No metrics available for {selectedService}</div>
            )}
          </Panel>

          {/* Trace detail waterfall */}
          <TraceDetailPanel trace={selectedTrace} />
        </div>

        {/* RIGHT COLUMN — col-span-5: operations, outbound, deploys, traces */}
        <div className="lg:col-span-5 space-y-4">
          <OperationsTable operations={operations} />
          <OutboundServicesTable services={outboundServices} />
          <DeploymentsList deployments={deployments || []} />
          <TracesTable
            traces={traceList}
            selectedTraceId={selectedTraceId}
            onSelectTrace={setSelectedTraceId}
          />
        </div>
      </div>
    </div>
  )

  return (
    <div className="p-4 max-w-[1800px] mx-auto animate-fade-in">
      {/* Tab bar */}
      <TabBar activeTab={activeTab} />

      {/* Tab content */}
      <div className="mt-4">
        {renderContent()}
      </div>
    </div>
  )
}

function TabBar({ activeTab }: { activeTab: string }) {
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'traces', label: 'Traces' },
    { id: 'logs', label: 'Logs' },
    { id: 'service-map', label: 'Service Map' },
  ]

  return (
    <div className="flex items-center gap-0 border-b border-borderSubtle">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
            activeTab === tab.id
              ? 'text-textPrimary border-accent'
              : 'text-textSecondary border-transparent hover:text-textPrimary'
          }`}
        >
          {tab.label}
        </div>
      ))}
    </div>
  )
}
