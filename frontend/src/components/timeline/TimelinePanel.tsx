'use client'

import { InvestigationState } from '@/lib/types'
import MetricsChart from './MetricsChart'
import DeploymentMarker from './DeploymentMarker'
import LogViewer from './LogViewer'
import ServiceGraph from './ServiceGraph'
import TraceView from './TraceView'

interface TimelinePanelProps {
  state: InvestigationState
}

export default function TimelinePanel({ state }: TimelinePanelProps) {
  const hasData =
    Object.keys(state.metrics).length > 0 ||
    state.deployments.length > 0 ||
    state.logs.length > 0 ||
    state.serviceGraph !== null ||
    state.traces.length > 0

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border p-4">
        <h2 className="text-xl font-bold text-textPrimary">Telemetry & Traces</h2>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {!hasData && (
          <div className="flex items-center justify-center h-full text-textSecondary">
            <div className="text-center">
              <div className="text-4xl mb-4">📊</div>
              <p className="text-sm">
                Metrics, traces, and service graphs will appear here as Sherlock investigates
              </p>
            </div>
          </div>
        )}

        {/* Service Graph */}
        {state.serviceGraph && <ServiceGraph graph={state.serviceGraph} />}

        {/* Traces */}
        {state.traces.map((trace) => (
          <TraceView key={trace.trace_id} trace={trace} />
        ))}

        {/* Deployments */}
        {state.deployments.length > 0 && (
          <div className="mb-2">
            <h3 className="text-sm font-semibold text-textPrimary mb-3">Recent Deployments</h3>
            {state.deployments.map((deployment) => (
              <DeploymentMarker key={deployment.id} deployment={deployment} />
            ))}
          </div>
        )}

        {/* Metrics Charts */}
        {Object.entries(state.metrics).map(([metricName, data]) => (
          <MetricsChart
            key={metricName}
            title={formatMetricName(metricName)}
            data={data}
            color={getMetricColor(metricName)}
            unit={getMetricUnit(metricName)}
          />
        ))}

        {/* Logs */}
        {state.logs.length > 0 && <LogViewer logs={state.logs} />}
      </div>
    </div>
  )
}

function formatMetricName(name: string): string {
  return name
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function getMetricColor(name: string): string {
  if (name.includes('error')) return '#f85149'
  if (name.includes('latency')) return '#d29922'
  if (name.includes('request')) return '#58a6ff'
  if (name.includes('connection') || name.includes('db_queries')) return '#a371f7'
  return '#3fb950'
}

function getMetricUnit(name: string): string {
  if (name.includes('rate')) return '%'
  if (name.includes('latency')) return 'ms'
  if (name.includes('request')) return '/min'
  if (name.includes('queries')) return '/req'
  return ''
}
