'use client'

import { useState, useEffect, useCallback } from 'react'
import { useInvestigation } from '@/hooks/useInvestigation'
import ChatDrawer from '@/components/chat/ChatDrawer'
import Dashboard from '@/components/dashboard/Dashboard'
import Sidebar from '@/components/layout/Sidebar'
import IncidentBanner from '@/components/dashboard/IncidentBanner'
import { Scenario, ScenarioInfo } from '@/lib/types'

const SCENARIOS: ScenarioInfo[] = [
  {
    id: 'discount_code_latency',
    name: 'Discount Code Latency Spikes',
    description: 'Periodic latency spikes every ~4 hours on checkout — traced through microservices to discount calculation',
    initialPrompt:
      'Investigate the latency spikes in the frontend checkout service that happen every 4 hours. Users are reporting slow checkouts and timeouts. Tell me why.',
  },
  {
    id: 'deployment_bug',
    name: 'Deployment Bug — Retry Storm',
    description: 'A recent deployment introduced an infinite retry loop',
    initialPrompt:
      '500 errors spiking on checkout service since 14:05 UTC after today\'s deployment. Customers are reporting timeouts. What\'s the root cause?',
  },
  {
    id: 'third_party_outage',
    name: 'Third-Party Outage',
    description: 'External payment API experiencing degradation',
    initialPrompt:
      'Checkout failures started at 15:53 UTC with no recent deployments. Users seeing payment errors. What\'s happening?',
  },
]

const TIME_RANGES = ['15m', '1h', '6h', '24h'] as const

interface TelemetryData {
  service_graph: any
  metrics: Record<string, Record<string, any[]>>
  deployments: any[]
  traces: Record<string, any>
  logs: Record<string, any[]>
}

export default function InvestigatePage() {
  const { state, startInvestigation } = useInvestigation()
  const [selectedScenario, setSelectedScenario] = useState<Scenario>('discount_code_latency')
  const [chatOpen, setChatOpen] = useState(false)
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [timeRange, setTimeRange] = useState<string>('1h')

  const loadTelemetry = useCallback(async (scenarioId: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/scenario/${scenarioId}/telemetry`)
      if (res.ok) {
        const data = await res.json()
        setTelemetry(data)
      }
    } catch (e) {
      console.error('Failed to load telemetry', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTelemetry(selectedScenario)
  }, [selectedScenario, loadTelemetry])

  const handleInvestigate = (message: string) => {
    startInvestigation({ message, scenario: selectedScenario })
  }

  const scenarioInfo = SCENARIOS.find((s) => s.id === selectedScenario)

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      {/* Left Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="border-b border-borderSubtle bg-surface px-4 py-2 flex items-center justify-between shrink-0">
          {/* Left: Environment badge + service breadcrumb */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-success/10 border border-success/20 rounded-full px-2.5 py-0.5">
              <div className="w-1.5 h-1.5 rounded-full bg-success" />
              <span className="text-[11px] font-medium text-success">production</span>
            </div>
            <div className="h-4 w-px bg-borderSubtle" />
            <span className="text-xs text-textSecondary">ecommerce</span>
            <span className="text-xs text-textSecondary">/</span>
            <span className="text-xs text-textPrimary font-medium">frontend</span>
          </div>

          {/* Center: Time range picker */}
          <div className="flex items-center bg-background rounded-md border border-borderSubtle p-0.5">
            {TIME_RANGES.map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                  timeRange === range
                    ? 'bg-accentMuted text-accent'
                    : 'text-textSecondary hover:text-textPrimary'
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          {/* Right: Scenario dropdown + Investigate + status */}
          <div className="flex items-center gap-3">
            <select
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value as Scenario)}
              className="bg-background border border-borderSubtle rounded px-2.5 py-1 text-textPrimary text-xs focus:outline-none focus:border-accent"
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <button
              onClick={() => setChatOpen(true)}
              className="bg-accent hover:bg-accentHover text-white px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Investigate
            </button>

            {/* Connection status */}
            <div className="w-2 h-2 rounded-full bg-success" title="Connected" />
          </div>
        </header>

        {/* Incident Banner */}
        <IncidentBanner
          description={scenarioInfo?.description || ''}
          severity={selectedScenario === 'deployment_bug' ? 'P1' : 'P2'}
          affectedServices={selectedScenario === 'third_party_outage' ? 2 : 3}
        />

        {/* Main dashboard area */}
        <main className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center h-full text-textSecondary">
              <div className="animate-pulse-slow">Loading telemetry...</div>
            </div>
          )}

          {!loading && telemetry && (
            <Dashboard
              telemetry={telemetry}
              scenarioDescription={scenarioInfo?.description || ''}
              activeTab={activeTab}
            />
          )}
        </main>
      </div>

      {/* Chat drawer from right */}
      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        state={state}
        onSubmit={handleInvestigate}
        initialPrompt={scenarioInfo?.initialPrompt || ''}
      />
    </div>
  )
}
