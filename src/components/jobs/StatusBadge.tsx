// src/components/jobs/StatusBadge.tsx

import React from 'react'
import { useTranslation } from 'react-i18next'

import type { SavedJobStatus } from '@/lib/api/types'

interface StatusBadgeProps {
  status: SavedJobStatus
}

const STATUS_STYLES: Record<SavedJobStatus, { bg: string; text: string }> = {
  saved: {
    bg: 'var(--postula-status-saved-header-bg)',
    text: 'var(--postula-status-saved-header-text)',
  },
  applied: {
    bg: 'var(--postula-status-applied-header-bg)',
    text: 'var(--postula-status-applied-header-text)',
  },
  interviewing: {
    bg: 'var(--postula-status-interviewing-header-bg)',
    text: 'var(--postula-status-interviewing-header-text)',
  },
  accepted: {
    bg: 'var(--postula-status-accepted-header-bg)',
    text: 'var(--postula-status-accepted-header-text)',
  },
  rejected: {
    bg: 'var(--postula-status-rejected-header-bg)',
    text: 'var(--postula-status-rejected-header-text)',
  },
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const { t } = useTranslation('common')
  const styles = STATUS_STYLES[status]

  return (
    <span
      className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: styles.bg,
        color: styles.text,
      }}
    >
      {t(`postula.status.${status}`)}
    </span>
  )
}

export default StatusBadge
