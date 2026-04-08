// src/pages/public/SavedJobsPage.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { toast } from 'sonner'

import { deleteSavedJob, getSavedJobs, updateSavedJob } from '@/lib/api/savedJobsApi'
import type { SavedJob, SavedJobStatus } from '@/lib/api/types'
import MatchScore from '@/components/jobs/MatchScore'
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue'
import { formatCompanyName } from '@/lib/utils'

// ── Column config ─────────────────────────────────────────────────────────────

const COLUMNS: SavedJobStatus[] = ['saved', 'applied', 'interviewing', 'accepted', 'rejected']

const COLUMN_STYLE: Record<SavedJobStatus, { headerBg: string; headerColor: string; colBg: string }> = {
  saved: {
    headerBg: 'var(--postula-status-saved-header-bg)',
    headerColor: 'var(--postula-status-saved-header-text)',
    colBg: 'var(--postula-status-saved-column-bg)',
  },
  applied: {
    headerBg: 'var(--postula-status-applied-header-bg)',
    headerColor: 'var(--postula-status-applied-header-text)',
    colBg: 'var(--postula-status-applied-column-bg)',
  },
  interviewing: {
    headerBg: 'var(--postula-status-interviewing-header-bg)',
    headerColor: 'var(--postula-status-interviewing-header-text)',
    colBg: 'var(--postula-status-interviewing-column-bg)',
  },
  accepted: {
    headerBg: 'var(--postula-status-accepted-header-bg)',
    headerColor: 'var(--postula-status-accepted-header-text)',
    colBg: 'var(--postula-status-accepted-column-bg)',
  },
  rejected: {
    headerBg: 'var(--postula-status-rejected-header-bg)',
    headerColor: 'var(--postula-status-rejected-header-text)',
    colBg: 'var(--postula-status-rejected-column-bg)',
  },
}

// ── Skeletons ─────────────────────────────────────────────────────────────────

const CardSkeleton: React.FC = () => (
  <div
    className="animate-pulse rounded-2xl p-4"
    aria-hidden="true"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
  >
    <div className="mb-3 h-4 w-3/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
    <div className="h-3 w-1/2 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
  </div>
)

// ── Job card ──────────────────────────────────────────────────────────────────

interface KanbanCardProps {
  savedJob: SavedJob
  status: SavedJobStatus
  isDragging: boolean
  isUpdating: boolean
  onDragStart: (id: string) => void
  onDelete: (id: string) => void
  deletingId: string | null
  t: (key: string) => string
}

const KanbanCard: React.FC<KanbanCardProps> = ({
  savedJob,
  status,
  isDragging,
  isUpdating,
  onDragStart,
  onDelete,
  deletingId,
  t,
}) => {
  const colStyle = COLUMN_STYLE[status]
  const { job } = savedJob
  return (
    <article
      draggable={!isUpdating}
      onDragStart={() => onDragStart(savedJob.id)}
      className="flex min-w-0 flex-col rounded-2xl shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg overflow-hidden"
      style={{
        backgroundColor: 'var(--postula-bg-card)',
        border: '1px solid var(--postula-border)',
        borderLeft: `3px solid ${colStyle.headerBg}`,
        opacity: isDragging ? 0.4 : isUpdating ? 0.7 : 1,
        cursor: isUpdating ? 'not-allowed' : 'grab',
        userSelect: 'none',
      }}
    >
      <div className="p-4">
        {/* Title */}
        <Link
          to={`/vacantes/${savedJob.id}`}
          className="line-clamp-2 text-sm font-bold leading-snug transition-colors hover:text-[var(--postula-blue)]"
          style={{ color: 'var(--postula-text)' }}
          onClick={(e) => e.stopPropagation()}
        >
          {job.title}
        </Link>

        {/* Company */}
        <p className="mt-1.5 truncate text-xs font-semibold" style={{ color: 'var(--postula-text)' }}>
          {formatCompanyName(job.company_name)}
        </p>

        {/* Location + remote chips */}
        {(job.location || job.is_remote) && (
          <div className="mt-2 flex flex-wrap gap-1">
            {job.location && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{ backgroundColor: 'var(--postula-border)', color: 'var(--postula-muted)' }}
              >
                {job.location}
              </span>
            )}
            {job.is_remote && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}
              >
                Remoto
              </span>
            )}
            {job.seniority_level && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-medium capitalize"
                style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
              >
                {job.seniority_level}
              </span>
            )}
          </div>
        )}

        {/* Salary range */}
        {job.salary_range && (
          <p className="mt-2 text-[10px] font-medium" style={{ color: 'var(--postula-jade)' }}>
            {job.salary_range}
          </p>
        )}

        {/* Match score */}
        {job.match_score !== null && job.match_score !== undefined && (
          <div className="mt-2">
            <MatchScore score={job.match_score} showBar={true} />
          </div>
        )}

        {/* Actions */}
        <div className="mt-3 flex min-w-0 items-center gap-2">
          {/* CV package icon button */}
          <Link
            to={`/vacantes/${savedJob.id}`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-opacity hover:opacity-75"
            style={{ border: '1px solid var(--postula-border)' }}
            title={savedJob.cv_generated_at ? 'Paquete generado' : 'Generar paquete de aplicación'}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={savedJob.cv_generated_at ? '/logo-icon.png' : '/logoGris.png'}
              alt=""
              aria-hidden
              className="h-4 w-4 object-contain"
            />
          </Link>

          <Link
            to={`/vacantes/${savedJob.id}`}
            className="min-w-0 flex-1 rounded-lg py-1.5 text-center text-xs font-medium transition-colors"
            style={{
              border: '1px solid var(--postula-border)',
              color: 'var(--postula-blue)',
              backgroundColor: 'transparent',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {t('postula.savedJobs.viewDetail')}
          </Link>
          <button
            type="button"
            disabled={deletingId === savedJob.id}
            onClick={(e) => { e.stopPropagation(); void onDelete(savedJob.id) }}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
            style={{
              border: '1px solid var(--postula-error-border)',
              color: 'var(--postula-error-text)',
              backgroundColor: 'transparent',
              opacity: deletingId === savedJob.id ? 0.4 : 1,
              cursor: deletingId === savedJob.id ? 'not-allowed' : 'pointer',
            }}
            aria-label={`${t('postula.savedJobs.delete')} ${job.title}`}
          >
            ×
          </button>
        </div>
      </div>
    </article>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

const SavedJobsPage: React.FC = () => {
  const { t } = useTranslation('common')

  const [jobs, setJobs] = useState<SavedJob[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [fetchTick, setFetchTick] = useState(0)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<SavedJobStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'recent' | 'match' | 'status'>('recent')
  const debouncedQuery = useDebouncedValue(searchQuery, 300)

  const filteredAndSortedJobs = useMemo(() => {
    let result = [...jobs]

    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase()
      result = result.filter(
        (j) =>
          j.job.title.toLowerCase().includes(q) ||
          j.job.company_name.toLowerCase().includes(q),
      )
    }

    if (statusFilter !== 'all') {
      result = result.filter((j) => j.status === statusFilter)
    }

    if (sortBy === 'match') {
      result.sort((a, b) => (b.job.match_score ?? -1) - (a.job.match_score ?? -1))
    } else if (sortBy === 'status') {
      result.sort((a, b) => COLUMNS.indexOf(a.status) - COLUMNS.indexOf(b.status))
    } else {
      result.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
    }

    return result
  }, [jobs, debouncedQuery, statusFilter, sortBy])

  const isFilterActive = debouncedQuery.trim() !== '' || statusFilter !== 'all'
  const isFilterEmpty = isFilterActive && filteredAndSortedJobs.length === 0

  // Drag state
  const draggedIdRef = useRef<string | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<SavedJobStatus | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    void getSavedJobs({ page: 1, per_page: 100 }).then((result) => {
      if (cancelled) return
      setIsLoading(false)
      if (result.ok) {
        setJobs(result.data.data)
        setLoadError(null)
      } else {
        setLoadError(result.error.message)
      }
    })
    return () => { cancelled = true }
  }, [fetchTick])

  // ── Drag handlers ──

  const handleDragStart = (id: string) => {
    draggedIdRef.current = id
    setDraggedId(id)
  }

  const handleDragOver = (e: React.DragEvent, status: SavedJobStatus) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverStatus(status)
  }

  const handleDragLeave = () => {
    setDragOverStatus(null)
  }

  const handleDrop = async (targetStatus: SavedJobStatus) => {
    const id = draggedIdRef.current
    setDragOverStatus(null)
    setDraggedId(null)
    draggedIdRef.current = null

    if (!id) return
    const job = jobs.find((j) => j.id === id)
    if (!job || job.status === targetStatus) return

    // Optimistic update
    setJobs((prev) => prev.map((j) => j.id === id ? { ...j, status: targetStatus } : j))
    setUpdatingId(id)

    const result = await updateSavedJob(id, { status: targetStatus })
    setUpdatingId(null)

    if (!result.ok) {
      // Revert on failure
      setJobs((prev) => prev.map((j) => j.id === id ? job : j))
      toast.error(result.error.message || 'No se pudo mover la vacante')
    }
  }

  const handleDragEnd = () => {
    draggedIdRef.current = null
    setDraggedId(null)
    setDragOverStatus(null)
  }

  // ── Delete ──

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    const result = await deleteSavedJob(id)
    setDeletingId(null)
    if (result.ok) {
      setJobs((prev) => prev.filter((j) => j.id !== id))
    } else {
      toast.error('No se pudo eliminar la vacante')
    }
  }

  const total = jobs.length

  return (
    <div className="min-w-0 px-4 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
          {t('postula.savedJobs.title')}
        </h1>
        {!isLoading && (
          <p className="mt-1 text-sm" style={{ color: 'var(--postula-muted)' }}>
            {t('postula.savedJobs.totalCount', { count: total })}
          </p>
        )}
      </div>

      {/* Filter bar */}
      {!isLoading && !loadError && jobs.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative min-w-0 flex-1" style={{ minWidth: '160px', maxWidth: '320px' }}>
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--postula-muted)' }}
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título o empresa"
              className="public-input"
              style={{ paddingLeft: '2.25rem' }}
              aria-label="Buscar vacantes guardadas"
            />
          </div>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as SavedJobStatus | 'all')}
            className="public-input"
            style={{ width: 'auto' }}
            aria-label="Filtrar por estado"
          >
            <option value="all">Todos los estados</option>
            {COLUMNS.map((s) => (
              <option key={s} value={s}>{t(`postula.status.${s}`)}</option>
            ))}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'match' | 'status')}
            className="public-input"
            style={{ width: 'auto' }}
            aria-label="Ordenar por"
          >
            <option value="recent">Más recientes</option>
            <option value="match">Mayor compatibilidad</option>
            <option value="status">Estado</option>
          </select>

          {/* Clear filters */}
          {isFilterActive && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setStatusFilter('all'); setSortBy('recent') }}
              className="rounded-lg px-3 py-2 text-xs font-medium transition-colors"
              style={{
                backgroundColor: 'var(--postula-bg-card)',
                color: 'var(--postula-blue)',
                border: '1px solid var(--postula-blue)',
              }}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      )}

      {/* Error */}
      {loadError && (
        <div
          role="alert"
          className="mb-6 rounded-xl p-4"
          style={{
            backgroundColor: 'var(--postula-error-bg)',
            border: '1px solid var(--postula-error-border)',
            color: 'var(--postula-error-text)',
          }}
        >
          <p className="text-sm font-medium">{t('postula.savedJobs.loadError')}</p>
          <button type="button" onClick={() => setFetchTick((n) => n + 1)} className="mt-2 text-sm underline">
            {t('common.retry')}
          </button>
        </div>
      )}

      {/* Kanban board */}
      <div
        className="w-full min-w-0 overflow-x-auto pb-6"
        style={{ cursor: draggedId ? 'grabbing' : undefined }}
      >
        <div
          className="flex min-w-full gap-4"
          style={{ minWidth: `${COLUMNS.length * 180}px`, width: '100%' }}
          onDragEnd={handleDragEnd}
        >
          {COLUMNS.map((status) => {
            const group = filteredAndSortedJobs.filter((j) => j.status === status)
            const style = COLUMN_STYLE[status]
            const isDropTarget = dragOverStatus === status
            return (
              <div
                key={status}
                className="flex min-w-[160px] flex-1 flex-col rounded-2xl transition-all duration-150"
                style={{
                  border: isDropTarget
                    ? '2px dashed var(--postula-blue)'
                    : '2px solid transparent',
                  backgroundColor: isDropTarget ? 'var(--postula-blue-soft)' : style.colBg,
                }}
                onDragOver={(e) => handleDragOver(e, status)}
                onDragLeave={handleDragLeave}
                onDrop={() => void handleDrop(status)}
              >
                {/* Column header */}
                <div
                  className="flex items-center justify-between rounded-t-xl px-3 py-2.5"
                  style={{ backgroundColor: style.headerBg }}
                >
                  <span className="text-xs font-semibold" style={{ color: style.headerColor }}>
                    {t(`postula.status.${status}`)}
                  </span>
                  <span
                    className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                    style={{ backgroundColor: style.headerColor + '25', color: style.headerColor }}
                  >
                    {group.length}
                  </span>
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-2 overflow-y-auto rounded-b-xl p-2" style={{ minHeight: '120px', maxHeight: '700px' }}>
                  {isLoading
                    ? [0, 1].map((i) => <CardSkeleton key={i} />)
                    : group.map((savedJob) => (
                        <KanbanCard
                          key={savedJob.id}
                          savedJob={savedJob}
                          status={status}
                          isDragging={draggedId === savedJob.id}
                          isUpdating={updatingId === savedJob.id}
                          onDragStart={handleDragStart}
                          onDelete={handleDelete}
                          deletingId={deletingId}
                          t={t}
                        />
                      ))}

                  {/* Drop hint when column is empty and dragging */}
                  {!isLoading && group.length === 0 && draggedId && (
                    <div
                      className="flex h-20 items-center justify-center rounded-xl text-xs"
                      style={{ color: 'var(--postula-muted)', border: '1px dashed var(--postula-border)' }}
                    >
                      Soltar aquí
                    </div>
                  )}

                  {/* Empty column (no dragging) */}
                  {!isLoading && group.length === 0 && !draggedId && (
                    <p className="py-6 text-center text-xs" style={{ color: 'var(--postula-border)' }}>
                      —
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Empty state — jobs exist but none match filters */}
      {!isLoading && !loadError && isFilterEmpty && (
        <div className="py-12 text-center">
          <p className="text-base font-medium" style={{ color: 'var(--postula-text)' }}>
            No encontramos vacantes guardadas con esos filtros
          </p>
          <button
            type="button"
            onClick={() => { setSearchQuery(''); setStatusFilter('all'); setSortBy('recent') }}
            className="mt-4 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {/* Empty state — no jobs at all */}
      {!isLoading && !loadError && total === 0 && (
        <div className="py-16 text-center">
          <p className="text-base font-medium" style={{ color: 'var(--postula-text)' }}>
            {t('postula.savedJobs.empty')}
          </p>
          <p className="mt-2 mb-6 text-sm" style={{ color: 'var(--postula-muted)' }}>
            {t('postula.savedJobs.emptyHint')}
          </p>
          <Link
            to="/buscar"
            className="public-btn-primary"
            style={{ display: 'inline-flex', width: 'auto', paddingLeft: '1.5rem', paddingRight: '1.5rem' }}
          >
            {t('postula.savedJobs.searchCta')}
          </Link>
        </div>
      )}
    </div>
  )
}

export default SavedJobsPage
