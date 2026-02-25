import { Deployment } from '@/lib/types'

interface DeploymentMarkerProps {
  deployment: Deployment
}

export default function DeploymentMarker({ deployment }: DeploymentMarkerProps) {
  return (
    <div className="bg-surface border border-accent rounded-lg p-3 mb-3 animate-slide-in">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-2 h-2 bg-accent rounded-full" />
        <span className="text-xs font-mono text-accent">{deployment.version}</span>
      </div>

      <div className="text-xs text-textSecondary space-y-1">
        <div>
          <span className="text-textPrimary">Service:</span> {deployment.service}
        </div>
        <div>
          <span className="text-textPrimary">Time:</span>{' '}
          {new Date(deployment.timestamp).toLocaleString()}
        </div>
        <div>
          <span className="text-textPrimary">Author:</span> {deployment.author}
        </div>
        <div>
          <span className="text-textPrimary">Summary:</span> {deployment.summary}
        </div>
      </div>
    </div>
  )
}
