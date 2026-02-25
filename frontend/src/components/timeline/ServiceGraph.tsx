'use client'

import { ServiceGraph as ServiceGraphType } from '@/lib/types'

interface ServiceGraphProps {
  graph: ServiceGraphType
  fullWidth?: boolean
}

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  user: { x: 300, y: 25 },
  frontend: { x: 300, y: 90 },
  checkout: { x: 300, y: 170 },
  cart: { x: 100, y: 260 },
  discount_calculation: { x: 300, y: 260 },
  payment: { x: 500, y: 260 },
  inventory: { x: 100, y: 350 },
  shipping: { x: 500, y: 350 },
  postgres_main: { x: 100, y: 440 },
  postgres_promo: { x: 300, y: 440 },
}

export default function ServiceGraph({ graph, fullWidth = false }: ServiceGraphProps) {
  const getNodeColor = (node: { type: string; healthy: boolean }) => {
    if (!node.healthy) return '#f85149'
    if (node.type === 'database') return '#a371f7'
    if (node.type === 'external') return '#7d8590'
    return '#3fb950'
  }

  const getNodeBg = (node: { type: string; healthy: boolean }) => {
    if (!node.healthy) return 'rgba(248, 81, 73, 0.12)'
    if (node.type === 'database') return 'rgba(163, 113, 247, 0.12)'
    return 'rgba(63, 185, 80, 0.08)'
  }

  // Build edge latency labels
  const edgeLabels = graph.edges.map((edge) => {
    const src = NODE_POSITIONS[edge.source]
    const tgt = NODE_POSITIONS[edge.target]
    if (!src || !tgt) return null
    const mx = (src.x + tgt.x) / 2
    const my = (src.y + 15 + tgt.y - 5) / 2
    return { mx, my, latency: edge.latency }
  })

  const viewHeight = fullWidth ? 480 : 480

  return (
    <div className={`bg-surface border border-borderSubtle rounded-lg p-4 animate-fade-in ${fullWidth ? '' : ''}`}>
      <h3 className="text-sm font-semibold text-textPrimary mb-3">Service Dependency Graph</h3>

      <svg viewBox={`0 0 600 ${viewHeight}`} className="w-full" style={{ maxHeight: fullWidth ? 600 : 460 }}>
        {/* Edges */}
        {graph.edges.map((edge, idx) => {
          const src = NODE_POSITIONS[edge.source]
          const tgt = NODE_POSITIONS[edge.target]
          if (!src || !tgt) return null

          const isHighLatency = edge.latency === 'high'

          return (
            <line
              key={idx}
              x1={src.x}
              y1={src.y + 18}
              x2={tgt.x}
              y2={tgt.y - 8}
              stroke={isHighLatency ? '#f85149' : '#30363d'}
              strokeWidth={isHighLatency ? 2 : 1.5}
              strokeDasharray={isHighLatency ? '6,4' : undefined}
              className={isHighLatency ? 'animate-dash' : ''}
            />
          )
        })}

        {/* Edge latency labels */}
        {edgeLabels.map((label, idx) => {
          if (!label || label.latency !== 'high') return null
          return (
            <text
              key={`label-${idx}`}
              x={label.mx + 8}
              y={label.my}
              fill="#f85149"
              fontSize="8"
              fontFamily="monospace"
              fontWeight="600"
            >
              high
            </text>
          )
        })}

        {/* Nodes */}
        {graph.nodes.map((node) => {
          const pos = NODE_POSITIONS[node.id]
          if (!pos) return null

          const color = getNodeColor(node)
          const bg = getNodeBg(node)
          const w = node.type === 'database' ? 130 : 110
          const h = 34

          return (
            <g key={node.id}>
              <rect
                x={pos.x - w / 2}
                y={pos.y - h / 2}
                width={w}
                height={h}
                rx={8}
                fill={bg}
                stroke={color}
                strokeWidth={node.healthy ? 1 : 1.5}
              />
              {/* Health dot */}
              <circle
                cx={pos.x - w / 2 + 10}
                cy={pos.y}
                r={3}
                fill={node.healthy ? '#3fb950' : '#f85149'}
              />
              <text
                x={pos.x + 4}
                y={pos.y + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={color}
                fontSize="10"
                fontWeight="600"
                fontFamily="monospace"
              >
                {node.label}
              </text>
            </g>
          )
        })}

        {/* Legend */}
        <g transform={`translate(430, ${viewHeight - 50})`}>
          <rect x={0} y={0} width={10} height={10} fill="rgba(63,185,80,0.08)" stroke="#3fb950" strokeWidth={1} rx={3} />
          <text x={14} y={8} fill="#7d8590" fontSize="9">Healthy</text>
          <rect x={0} y={16} width={10} height={10} fill="rgba(248,81,73,0.12)" stroke="#f85149" strokeWidth={1} rx={3} />
          <text x={14} y={24} fill="#7d8590" fontSize="9">Degraded</text>
          <g transform="translate(80, 0)">
            <line x1={0} y1={5} x2={20} y2={5} stroke="#f85149" strokeWidth={2} strokeDasharray="4,2" />
            <text x={24} y={8} fill="#7d8590" fontSize="9">High latency</text>
          </g>
          <g transform="translate(80, 16)">
            <rect x={0} y={0} width={10} height={10} fill="rgba(163,113,247,0.12)" stroke="#a371f7" strokeWidth={1} rx={3} />
            <text x={14} y={8} fill="#7d8590" fontSize="9">Database</text>
          </g>
        </g>
      </svg>
    </div>
  )
}
