import { Conclusion } from '@/lib/types'

interface ConclusionCardProps {
  conclusion: Conclusion
}

export default function ConclusionCard({ conclusion }: ConclusionCardProps) {
  return (
    <div className="mb-4 animate-slide-in">
      <div className="bg-surface border-2 border-success rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-3 h-3 bg-success rounded-full" />
          <h3 className="text-lg font-semibold text-success">Root Cause Identified</h3>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-textPrimary mb-2">Root Cause:</h4>
            <p className="text-sm text-textSecondary">{conclusion.root_cause}</p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-textPrimary mb-2">Evidence:</h4>
            <ul className="list-disc list-inside space-y-1">
              {conclusion.evidence.map((evidence, idx) => (
                <li key={idx} className="text-sm text-textSecondary">
                  {evidence}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-textPrimary mb-2">Immediate Fix:</h4>
            <p className="text-sm text-textSecondary bg-warning bg-opacity-10 border border-warning rounded p-3">
              {conclusion.immediate_fix}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-textPrimary mb-2">Recommendations:</h4>
            <ul className="list-disc list-inside space-y-1">
              {conclusion.recommendations.map((rec, idx) => (
                <li key={idx} className="text-sm text-textSecondary">
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
