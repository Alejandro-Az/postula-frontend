// src/components/jobs/JobCard.tsx

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bookmark, BookmarkCheck, ExternalLink, MapPin, Flag } from 'lucide-react'

import type { JobListing } from '@/lib/api/types'
import { formatCompanyName } from '@/lib/utils'
import { reportJob } from '@/lib/api/jobsApi'

interface JobCardProps {
  job: JobListing
  /** Called when the user clicks "Guardar". Omit once savedJobId is set. */
  onSave?: (id: string) => void
  /** Shows disabled state while saving */
  isSaving?: boolean
  /**
   * ID of the already-saved job record. When set, the save button is replaced
   * with a "Ver guardadas" link. Pass an empty string if the ID is unknown
   * (e.g., after ALREADY_SAVED 409).
   */
  savedJobId?: string | null
}

const SOURCE_LABEL: Record<string, string> = {
  computrabajo: 'Computrabajo',
  getonboard: 'GetOnBoard',
  occ: 'OCC Mundial',
  user_submitted: 'Tengo una vacante',
}

const MODALITY_LABEL: Record<string, string> = {
  remote: 'Remoto',
  hybrid: 'Híbrido',
  onsite: 'Presencial',
}

const JobCard: React.FC<JobCardProps> = ({ job, onSave, isSaving = false, savedJobId }) => {
  const { t } = useTranslation('common')
  const [isReporting, setIsReporting] = useState(false)
  const [hasReported, setHasReported] = useState(false)

  const companyName = formatCompanyName(job.company_name)
  const modalityLabel = job.modality
    ? (MODALITY_LABEL[job.modality] ?? job.modality)
    : job.is_remote
      ? 'Remoto'
      : null

  const handleReport = async () => {
    if (isReporting || hasReported) return
    setIsReporting(true)
    const result = await reportJob(job.id, 'Vacante vencida')
    setIsReporting(false)
    if (result.ok || result.error?.code === 'ALREADY_REPORTED') {
      setHasReported(true)
    }
  }

  return (
    <article
      className="rounded-2xl p-5 transition-all hover:shadow-md relative group"
      style={{
        backgroundColor: 'var(--postula-bg-card)',
        border: '1px solid var(--postula-border)',
      }}
    >
      {/* ── Header: logo + company/title + match/report badges ── */}
      <div className="flex items-start justify-between gap-3 pr-8">
        <div className="flex min-w-0 items-start gap-3">
          {job.company_logo_url ? (
            <img
              src={job.company_logo_url}
              alt={companyName}
              className="h-11 w-11 shrink-0 rounded-xl object-contain object-center bg-white"
              style={{ border: '1px solid var(--postula-border)' }}
            />
          ) : (
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base font-bold"
              style={{
                backgroundColor: 'var(--postula-blue-soft)',
                color: 'var(--postula-blue-text)',
              }}
              aria-hidden="true"
            >
              {companyName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 pr-2">
            <p className="truncate text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
              {companyName}
            </p>
            <h2
              className="mt-0.5 text-base font-semibold leading-snug"
              style={{ color: 'var(--postula-text)' }}
            >
              {job.title}
            </h2>
          </div>
        </div>

        {/* Right side items: report action + match type */}
        <div className="absolute right-4 top-4 flex flex-col items-end gap-2">
          {/* Report button */}
          <button
            type="button"
            onClick={handleReport}
            disabled={isReporting || hasReported}
            className="rounded p-1.5 transition-colors hover:opacity-80"
            title={hasReported ? 'Reportada como vencida' : 'Reportar vacante vencida'}
            style={{ 
              color: hasReported ? 'var(--postula-error-text)' : 'var(--postula-muted)',
              backgroundColor: hasReported ? 'var(--postula-error-bg)' : 'transparent',
              cursor: (isReporting || hasReported) ? 'default' : 'pointer'
            }}
          >
            <Flag size={14} className={isReporting ? 'animate-pulse' : ''} aria-hidden />
          </button>

          {/* match_type badge */}
          {job.match_type === 'related' && (
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium"
              style={{
                backgroundColor: 'var(--postula-bg)',
                border: '1px solid var(--postula-border)',
                color: 'var(--postula-muted)',
              }}
            >
              Resultado relacionado
            </span>
          )}
        </div>
      </div>

      {/* ── Tags: location, remote, seniority, contract, salary ── */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {job.location && (
          <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
            <MapPin size={11} aria-hidden="true" />
            {job.location}
          </span>
        )}
        {modalityLabel && (
          <span
            className="rounded-full px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--postula-jade-soft)',
              color: 'var(--postula-jade-text)',
            }}
          >
            {modalityLabel}
          </span>
        )}
        {job.seniority_level && (
          <span
            className="rounded-full px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--postula-blue-soft)',
              color: 'var(--postula-blue-text)',
            }}
          >
            {job.seniority_level}
          </span>
        )}
        {job.contract_type && (
          <span
            className="rounded-full px-2 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--postula-bg)',
              border: '1px solid var(--postula-border)',
              color: 'var(--postula-muted)',
            }}
          >
            {job.contract_type}
          </span>
        )}
        {job.salary_range && (
          <span
            className="rounded-full px-2 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--postula-jade-soft)',
              color: 'var(--postula-jade-text)',
            }}
          >
            {job.salary_range}
          </span>
        )}
      </div>

      {/* ── Description preview ── */}
      {(job.description_summary ?? job.description_excerpt) && (
        <p
          className="mt-3 line-clamp-2 text-sm leading-relaxed"
          style={{ color: 'var(--postula-muted)' }}
        >
          {job.description_summary ?? job.description_excerpt}
        </p>
      )}

      {/* ── Footer: source + CTA buttons ── */}
      <div className="mt-4 flex items-center justify-between gap-2">
        {/* Source badge */}
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{
            backgroundColor: 'var(--postula-bg)',
            border: '1px solid var(--postula-border)',
            color: 'var(--postula-muted)',
          }}
        >
          {SOURCE_LABEL[job.source] ?? job.source}
        </span>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {savedJobId != null ? (
            <Link
              to="/guardadas"
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
              style={{
                border: '1px solid var(--postula-jade)',
                backgroundColor: 'var(--postula-jade-soft)',
                color: 'var(--postula-jade-text)',
              }}
            >
              <BookmarkCheck size={13} aria-hidden="true" />
              {t('postula.search.viewSaved')}
            </Link>
          ) : (
            <button
              type="button"
              disabled={isSaving || !onSave}
              onClick={() => onSave?.(job.id)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                border: '1px solid var(--postula-border)',
                backgroundColor: 'transparent',
                color: onSave ? 'var(--postula-blue)' : 'var(--postula-muted)',
                cursor: onSave ? 'pointer' : 'default',
                opacity: isSaving ? 0.6 : 1,
              }}
            >
              <Bookmark size={13} aria-hidden="true" />
              {isSaving ? t('postula.search.savingJob') : t('postula.search.saveJob')}
            </button>
          )}

          {(job.job_type === 'company' || job.source === 'company' || !job.apply_url) ? (
            <Link
              to={`/vacantes/${job.id}`}
              state={{ jobPreview: job }}
              className="flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--postula-blue)' }}
            >
              Ver detalles
            </Link>
          ) : (
            <a
              href={job.apply_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--postula-blue)' }}
            >
              Visitar vacante
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

export default JobCard
