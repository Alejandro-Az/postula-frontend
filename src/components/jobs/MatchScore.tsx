// src/components/jobs/MatchScore.tsx
// Displays a semantic match score (0–1 float) as a percentage with a colored bar.
// Color thresholds: >0.7 = jade (strong), 0.4–0.7 = blue (moderate), <0.4 = muted (weak).

import React from 'react'
import { useTranslation } from 'react-i18next'

interface MatchScoreProps {
  /** Float between 0 and 1 */
  score: number
  /** Whether to render the progress bar alongside the percentage (default: true) */
  showBar?: boolean
}

function scoreColor(score: number): string {
  if (score > 0.7) return 'var(--postula-jade)'
  if (score > 0.4) return 'var(--postula-blue)'
  return 'var(--postula-muted)'
}

const MatchScore: React.FC<MatchScoreProps> = ({ score, showBar = true }) => {
  const { t } = useTranslation('common')
  const pct = Math.round(Math.min(Math.max(score, 0), 1) * 100)
  const color = scoreColor(score)

  return (
    <div
      className="flex items-center gap-2"
      aria-label={`${pct}% ${t('postula.matchScore.label')}`}
      title={t('postula.matchScore.tooltip')}
    >
      {showBar && (
        <div
          className="h-1.5 w-14 overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--postula-border)' }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full"
            style={{ width: `${pct}%`, backgroundColor: color }}
          />
        </div>
      )}
      <span className="text-xs font-semibold tabular-nums" style={{ color }}>
        {pct}%&nbsp;{t('postula.matchScore.label')}
      </span>
    </div>
  )
}

export default MatchScore
