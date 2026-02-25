'use client'

import Panel from './Panel'
import { OutboundService } from '@/lib/types'

interface OutboundServicesTableProps {
  services: OutboundService[]
}

function TypeIcon({ type }: { type: string }) {
  if (type === 'database') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[#a371f7]">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      </svg>
    )
  }
  if (type === 'external') {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-textSecondary">
        <path d="M18 10h-1.26A8 8 0 109 20h9a5 5 0 000-10z" />
      </svg>
    )
  }
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-success">
      <circle cx="12" cy="12" r="10" />
    </svg>
  )
}

export default function OutboundServicesTable({ services }: OutboundServicesTableProps) {
  const depIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 3 21 3 21 8" />
      <line x1="4" y1="20" x2="21" y2="3" />
      <polyline points="21 16 21 21 16 21" />
      <line x1="15" y1="15" x2="21" y2="21" />
      <line x1="4" y1="4" x2="9" y2="9" />
    </svg>
  )

  return (
    <Panel title="Outbound Services" subtitle={`${services.length} dependencies`} icon={depIcon}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-textSecondary border-b border-borderSubtle">
              <th className="text-left pb-2 font-medium">Service</th>
              <th className="text-left pb-2 font-medium">Type</th>
              <th className="text-right pb-2 font-medium">Duration (p95)</th>
              <th className="text-right pb-2 font-medium">Error</th>
            </tr>
          </thead>
          <tbody>
            {services.map((svc, idx) => (
              <tr key={svc.service} className={`border-b border-borderSubtle/50 hover:bg-surfaceHover transition-colors ${idx % 2 === 1 ? 'bg-background/30' : ''}`}>
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${svc.healthy ? 'bg-success' : 'bg-error'}`} />
                    <span className="text-textPrimary font-mono text-xs">{svc.service}</span>
                  </div>
                </td>
                <td className="py-2">
                  <div className="flex items-center gap-1.5">
                    <TypeIcon type={svc.type} />
                    <span className="text-xs text-textSecondary">{svc.type}</span>
                  </div>
                </td>
                <td className="py-2 text-right font-mono">
                  <span className={`text-xs ${svc.p95_duration_ms > 1000 ? 'text-error' : svc.p95_duration_ms > 500 ? 'text-warning' : 'text-textPrimary'}`}>
                    {svc.p95_duration_ms.toFixed(0)}ms
                  </span>
                </td>
                <td className="py-2 text-right font-mono">
                  <span className={`text-xs ${svc.error_rate > 5 ? 'text-error' : svc.error_rate > 0 ? 'text-warning' : 'text-success'}`}>
                    {svc.error_rate.toFixed(1)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
