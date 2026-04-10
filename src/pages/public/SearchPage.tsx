// src/pages/public/SearchPage.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Briefcase, MapPin, Plus, Search, X } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import JobCard from '@/components/jobs/JobCard'
import type { SearchModality, SearchSource } from '@/lib/api/types'
import { useJobSearch } from '@/lib/hooks/useJobSearch'
import { getSavedJobs, saveJob } from '@/lib/api/savedJobsApi'
import { submitJob } from '@/lib/api/jobsApi'

// ── Skeleton ──────────────────────────────────────────────────────────────────

const JobCardSkeleton: React.FC = () => (
  <div
    className="animate-pulse rounded-2xl p-5"
    aria-hidden="true"
    style={{
      backgroundColor: 'var(--postula-bg-card)',
      border: '1px solid var(--postula-border)',
    }}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="h-11 w-11 rounded-xl" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="space-y-2 pt-1">
          <div className="h-3 w-24 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
          <div className="h-4 w-48 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        </div>
      </div>
      <div className="h-12 w-14 rounded-xl" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
    <div className="mt-4 flex gap-2">
      <div className="h-5 w-20 rounded-full" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-5 w-16 rounded-full" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
    <div className="mt-4 space-y-2">
      <div className="h-3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-3 w-4/5 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
    <div className="mt-5 flex justify-between">
      <div className="h-7 w-20 rounded-lg" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-7 w-28 rounded-lg" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
  </div>
)

// ── Alert ─────────────────────────────────────────────────────────────────────

interface PublicAlertProps {
  variant: 'warning' | 'error'
  title: string
  message: string
}

const PublicAlert: React.FC<PublicAlertProps> = ({ variant, title, message }) => {
  const isWarning = variant === 'warning'
  return (
    <div
      className="flex items-start gap-3 rounded-xl p-4"
      role="alert"
      style={{
        backgroundColor: isWarning ? 'var(--postula-warn-bg)' : 'var(--postula-error-bg)',
        border: `1px solid ${isWarning ? 'var(--postula-warn-border)' : 'var(--postula-error-border)'}`,
        color: isWarning ? 'var(--postula-warn-text)' : 'var(--postula-error-text)',
      }}
    >
      <span className="mt-0.5 shrink-0 text-base leading-none" aria-hidden="true">
        {isWarning ? '⚠' : '✕'}
      </span>
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-0.5 text-sm opacity-90">{message}</p>
      </div>
    </div>
  )
}

// ── Filter pill helper ────────────────────────────────────────────────────────

interface FilterPillProps {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}

const FilterPill: React.FC<FilterPillProps> = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className="rounded-full px-3 py-1 text-xs font-medium transition-all"
    style={{
      backgroundColor: active ? 'var(--postula-blue)' : 'var(--postula-bg-card)',
      color: active ? 'white' : 'var(--postula-muted)',
      border: `1px solid ${active ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
    }}
  >
    {children}
  </button>
)

// ── Submit Job Modal ───────────────────────────────────────────────────────────

interface SubmitJobModalProps {
  onClose: () => void
}

const MODALITY_OPTIONS: { value: 'remote' | 'hybrid' | 'onsite'; label: string }[] = [
  { value: 'remote', label: 'Remoto' },
  { value: 'hybrid', label: 'Híbrido' },
  { value: 'onsite', label: 'Presencial' },
]

const SubmitJobModal: React.FC<SubmitJobModalProps> = ({ onClose }) => {
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [modality, setModality] = useState<'remote' | 'hybrid' | 'onsite'>('onsite')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [salaryMin, setSalaryMin] = useState('')
  const [salaryMax, setSalaryMax] = useState('')

  const isValid = url.trim() && title.trim() && companyName.trim() && location.trim() && description.trim()

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isValid) return

    setIsSubmitting(true)
    setSubmitError(null)

    const payload = {
      url: url.trim(),
      title: title.trim(),
      company_name: companyName.trim(),
      modality,
      location: location.trim(),
      description: description.trim(),
      salary_min: salaryMin ? Number(salaryMin) : null,
      salary_max: salaryMax ? Number(salaryMax) : null,
    }

    const result = await submitJob(payload)
    setIsSubmitting(false)

    if (result.ok) {
      toast.success('¡Vacante agregada! Ya quedó guardada en tu perfil.')
      onClose()
      void navigate('/vacantes/' + result.data.job.id)
    } else {
      const code = result.error.code
      if (code === 'URL_NOT_ALLOWED') {
        setSubmitError('La URL no está permitida (localhost, IP privada o esquema no válido).')
      } else if (code === 'URL_UNREACHABLE') {
        setSubmitError('No se pudo verificar la URL. Revisa que el enlace sea correcto o esté activo.')
      } else if (code === 'GENERATION_FAILED') {
        setSubmitError('No pudimos procesar la descripción con IA. Intenta de nuevo o reescribe la descripción.')
      } else if (code === 'VALIDATION_ERROR') {
        setSubmitError('Revisa que todos los campos estén completos y sean válidos.')
      } else {
        setSubmitError(result.error.message || 'No se pudo agregar la vacante.')
      }
    }
  }

  const inputClass = 'w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-[var(--postula-blue)]'
  const inputStyle = {
    backgroundColor: 'var(--postula-bg)',
    border: '1px solid var(--postula-border)',
    color: 'var(--postula-text)',
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
    >
      <div
        className="w-full max-w-lg rounded-2xl shadow-xl"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b px-6 py-4" style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
          <div>
            <h2 className="text-base font-semibold" style={{ color: 'var(--postula-text)' }}>
              Agregar vacante
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--postula-muted)' }}>
              Te ayudamos a crear tu paquete de postulación y CV personalizado
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="ml-4 rounded-lg p-1 transition-opacity hover:opacity-70"
            style={{ color: 'var(--postula-muted)' }}
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4 p-6">
          {/* Error */}
          {submitError && (
            <div
              role="alert"
              className="rounded-xl p-3 text-sm"
              style={{
                backgroundColor: 'var(--postula-error-bg)',
                border: '1px solid var(--postula-error-border)',
                color: 'var(--postula-error-text)',
              }}
            >
              {submitError}
            </div>
          )}

          {/* URL */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
              Enlace de la vacante *
            </label>
            <input
              type="url"
              aria-label="URL de la vacante"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://linkedin.com/jobs/view/..."
              className={inputClass}
              style={inputStyle}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Title + Company */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
                Nombre del puesto *
              </label>
              <input
                type="text"
                aria-label="Nombre del puesto"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Frontend Developer"
                className={inputClass}
                style={inputStyle}
                disabled={isSubmitting}
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
                Empresa *
              </label>
              <input
                type="text"
                aria-label="Nombre de la empresa"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ej. Grupo Bimbo"
                className={inputClass}
                style={inputStyle}
                disabled={isSubmitting}
                required
              />
            </div>
          </div>

          {/* Modality */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
              Modalidad *
            </label>
            <div className="flex gap-2">
              {MODALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setModality(opt.value)}
                  className="flex-1 rounded-xl py-2 text-xs font-bold transition-all"
                  style={{
                    backgroundColor: modality === opt.value ? 'var(--postula-blue)' : 'var(--postula-bg)',
                    color: modality === opt.value ? 'white' : 'var(--postula-muted)',
                    border: `1px solid ${modality === opt.value ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
              Ubicación *
            </label>
            <input
              type="text"
              aria-label="Ubicación de la vacante"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Ciudad de México, CDMX"
              className={inputClass}
              style={inputStyle}
              disabled={isSubmitting}
              required
            />
          </div>

          {/* Salary range (optional) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
                Salario mínimo <span className="font-normal opacity-60">(opcional)</span>
              </label>
              <input
                type="number"
                aria-label="Salario mínimo"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder="Ej. 25000"
                min={0}
                className={inputClass}
                style={inputStyle}
                disabled={isSubmitting}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
                Salario máximo <span className="font-normal opacity-60">(opcional)</span>
              </label>
              <input
                type="number"
                aria-label="Salario máximo"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder="Ej. 40000"
                min={0}
                className={inputClass}
                style={inputStyle}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
              Descripción de la vacante *
            </label>
            <textarea
              aria-label="Descripción de la vacante"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="Pega o escribe la descripción de la vacante: requisitos, responsabilidades, beneficios..."
              className={`${inputClass} resize-none`}
              style={inputStyle}
              disabled={isSubmitting}
              required
            />
            <p className="mt-1 text-[11px]" style={{ color: 'var(--postula-muted)' }}>
              La IA parafrasea el texto para enriquecer la vacante en el catálogo.
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting || !isValid}
            className="w-full rounded-xl py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:shadow-lg disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            {isSubmitting ? 'Agregando vacante...' : 'Agregar vacante'}
          </button>
        </form>
      </div>
    </div>
  )
}


// ── Constants ─────────────────────────────────────────────────────────────────

const SEARCH_SUGGESTIONS = [
  'Frontend React',
  'Desarrollador PHP Laravel',
  'Marketing Digital',
  'Diseñador UX',
  'Ventas con inglés',
  'Analista de datos',
]

const LIMIT_OPTIONS = [10, 20, 50]
const SKELETON_COUNT = 4
const DEFAULT_PER_PAGE = 20

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function parseModalityParam(value: string | null): SearchModality | undefined {
  if (value === 'remote' || value === 'hybrid' || value === 'onsite') return value
  return undefined
}

function parseSourceParam(value: string | null): SearchSource | undefined {
  if (value === 'computrabajo' || value === 'getonboard' || value === 'company' || value === 'user_submitted') {
    return value
  }
  return undefined
}

function buildSearchSignature(params: {
  q: string
  page: number
  perPage: number
  location: string
  modality?: SearchModality
  source?: SearchSource
}): string {
  return JSON.stringify({
    q: params.q.trim(),
    page: params.page,
    perPage: params.perPage,
    location: params.location.trim(),
    modality: params.modality ?? null,
    source: params.source ?? null,
  })
}

// ── Page ──────────────────────────────────────────────────────────────────────

const SearchPage: React.FC = () => {
  const { t } = useTranslation('common')
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q')?.trim() ?? ''
  const initialLocation = searchParams.get('location')?.trim() ?? ''
  const initialModality = parseModalityParam(searchParams.get('modality'))
  const initialSource = parseSourceParam(searchParams.get('source'))
  const {
    results,
    links,
    meta,
    isLoading,
    error,
    lastQuery,
    isCoolingDown,
    cooldownSeconds,
    search,
  } = useJobSearch()

  const [query, setQuery] = useState(initialQuery)
  const [location, setLocation] = useState(initialLocation)
  const [perPage, setPerPage] = useState(() => {
    const fromUrl = Number(searchParams.get('per_page') ?? searchParams.get('limit'))
    if (LIMIT_OPTIONS.includes(fromUrl)) return fromUrl

    const stored = localStorage.getItem('postula-search-limit')
    const storedValue = stored ? Number(stored) : DEFAULT_PER_PAGE
    return LIMIT_OPTIONS.includes(storedValue) ? storedValue : DEFAULT_PER_PAGE
  })
  const [currentPage, setCurrentPage] = useState(() => parsePositiveInt(searchParams.get('page'), 1))
  const [modality, setModality] = useState<SearchModality | undefined>(initialModality)
  const [source, setSource] = useState<SearchSource | undefined>(initialSource)
  const [appliedQuery, setAppliedQuery] = useState(initialQuery)
  const [appliedLocation, setAppliedLocation] = useState(initialLocation)
  const [appliedModality, setAppliedModality] = useState<SearchModality | undefined>(initialModality)
  const [appliedSource, setAppliedSource] = useState<SearchSource | undefined>(initialSource)

  const [isSubmitOpen, setIsSubmitOpen] = useState(false)
  const lastExecutedSignatureRef = useRef('')

  // jobListingId -> savedJobId  (pre-seeded from backend on mount)
  const [savedMap, setSavedMap] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)

  // Pre-populate savedMap so already-saved jobs appear as saved immediately
  useEffect(() => {
    void getSavedJobs({ per_page: 100 }).then((res) => {
      if (!res.ok) return
      const map: Record<string, string> = {}
      for (const sj of res.data.data) {
        map[sj.job.id] = sj.id
      }
      setSavedMap(map)
    })
  }, [])

  const handlePerPageChange = useCallback((nextPerPage: number) => {
    setPerPage(nextPerPage)
    setCurrentPage(1)
    localStorage.setItem('postula-search-limit', String(nextPerPage))
  }, [])

  const handleSave = useCallback(
    async (jobId: string) => {
      if (savingId !== null) return
      setSavingId(jobId)
      const result = await saveJob({ job_listing_id: jobId })
      setSavingId(null)
      if (result.ok) {
        setSavedMap((prev) => ({ ...prev, [jobId]: result.data.id }))
      } else if (result.error.code === 'ALREADY_SAVED') {
        setSavedMap((prev) => ({ ...prev, [jobId]: '' }))
      }
    },
    [savingId],
  )

  const doSearch = useCallback(
    (
      q: string,
      loc: string,
      page: number,
      nextPerPage: number,
      mod?: SearchModality,
      src?: SearchSource,
    ) => {
      const trimmed = q.trim()
      if (!trimmed || isCoolingDown) return
      void search(trimmed, {
        page,
        per_page: nextPerPage,
        location: loc.trim() || undefined,
        modality: mod,
        source: src,
      })
    },
    [isCoolingDown, search],
  )

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmedQuery = query.trim()
    if (!trimmedQuery || isCoolingDown) return

    const nextPage = 1
    const trimmedLocation = location.trim()
    setAppliedQuery(trimmedQuery)
    setAppliedLocation(trimmedLocation)
    setAppliedModality(modality)
    setAppliedSource(source)
    const signature = buildSearchSignature({
      q: trimmedQuery,
      page: nextPage,
      perPage,
      location: trimmedLocation,
      modality,
      source,
    })

    lastExecutedSignatureRef.current = signature
    setCurrentPage(nextPage)
    doSearch(trimmedQuery, trimmedLocation, nextPage, perPage, modality, source)
  }

  const hasSearched = lastQuery !== ''
  const showEmpty = !isLoading && !error && hasSearched && results.length === 0
  const currentMetaPage = meta?.current_page ?? currentPage
  const currentMetaPerPage = meta?.per_page ?? perPage
  const totalPages = meta?.last_page ?? (results.length > 0 ? 1 : 0)
  const totalResults = meta?.total ?? results.length
  const visibleRangeStart = results.length === 0 ? 0 : (currentMetaPage - 1) * currentMetaPerPage + 1
  const visibleRangeEnd = results.length === 0 ? 0 : visibleRangeStart + results.length - 1
  const hasPreviousPage = Boolean(links?.prev)
  const hasNextPage = Boolean(links?.next)
  const showFallbackBanner = Boolean(meta?.fallback_applied && meta?.exact_total === 0)

  useEffect(() => {
    if (!appliedQuery) return

    const signature = buildSearchSignature({
      q: appliedQuery,
      page: currentPage,
      perPage,
      location: appliedLocation,
      modality: appliedModality,
      source: appliedSource,
    })

    if (signature === lastExecutedSignatureRef.current) return

    lastExecutedSignatureRef.current = signature
    doSearch(appliedQuery, appliedLocation, currentPage, perPage, appliedModality, appliedSource)
  }, [appliedModality, appliedLocation, appliedQuery, appliedSource, currentPage, doSearch, perPage])

  useEffect(() => {
    const nextParams = new URLSearchParams()
    const trimmedQuery = appliedQuery.trim()
    const trimmedLocation = appliedLocation.trim()

    if (trimmedQuery) nextParams.set('q', trimmedQuery)
    if (trimmedLocation) nextParams.set('location', trimmedLocation)
    if (currentPage > 1) nextParams.set('page', String(currentPage))
    if (perPage !== DEFAULT_PER_PAGE) nextParams.set('per_page', String(perPage))
    if (appliedModality !== undefined) nextParams.set('modality', appliedModality)
    if (appliedSource) nextParams.set('source', appliedSource)

    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true })
    }
  }, [appliedModality, appliedLocation, appliedQuery, appliedSource, currentPage, perPage, searchParams, setSearchParams])

  // Active filter chips from applied state
  const activeFilters: string[] = []
  if (meta?.location) activeFilters.push(`📍 ${meta.location}`)
  if (appliedModality === 'remote') activeFilters.push('🏠 Solo remoto')
  if (appliedModality === 'hybrid') activeFilters.push('🔀 Híbrido')
  if (appliedModality === 'onsite') activeFilters.push('🏢 Solo presencial')
  if (meta?.source === 'computrabajo') activeFilters.push('💼 Computrabajo')
  if (meta?.source === 'getonboard') activeFilters.push('💼 GetOnBoard')
  if (meta?.source === 'user_submitted') activeFilters.push('✅ Tengo una vacante')

  // ── Filter pills: remote + source ─────────────────────────────────────────

  const remoteFilters = (
    <div className="flex flex-wrap gap-1.5">
      <FilterPill
        active={modality === undefined}
        onClick={() => {
          setModality(undefined)
          setAppliedModality(undefined)
          setCurrentPage(1)
        }}
      >
        Cualquier modalidad
      </FilterPill>
      <FilterPill
        active={modality === 'remote'}
        onClick={() => {
          const next = modality === 'remote' ? undefined : 'remote' as const
          setModality(next)
          setAppliedModality(next)
          setCurrentPage(1)
        }}
      >
        Solo remoto
      </FilterPill>
      <FilterPill
        active={modality === 'hybrid'}
        onClick={() => {
          const next = modality === 'hybrid' ? undefined : 'hybrid' as const
          setModality(next)
          setAppliedModality(next)
          setCurrentPage(1)
        }}
      >
        Híbrido
      </FilterPill>
      <FilterPill
        active={modality === 'onsite'}
        onClick={() => {
          const next = modality === 'onsite' ? undefined : 'onsite' as const
          setModality(next)
          setAppliedModality(next)
          setCurrentPage(1)
        }}
      >
        Solo presencial
      </FilterPill>
      <span className="mx-1 self-center" style={{ color: 'var(--postula-border)' }}>|</span>
      <FilterPill
        active={source === undefined}
        onClick={() => {
          const nextSource = undefined
          setSource(nextSource)
          setAppliedSource(nextSource)
          setCurrentPage(1)
        }}
      >
        Todas las fuentes
      </FilterPill>
      <FilterPill
        active={source === 'computrabajo'}
        onClick={() => {
          const nextSource = source === 'computrabajo' ? undefined : 'computrabajo'
          setSource(nextSource)
          setAppliedSource(nextSource)
          setCurrentPage(1)
        }}
      >
        Computrabajo
      </FilterPill>
      <FilterPill
        active={source === 'user_submitted'}
        onClick={() => {
          const nextSource = source === 'user_submitted' ? undefined : 'user_submitted'
          setSource(nextSource)
          setAppliedSource(nextSource)
          setCurrentPage(1)
        }}
      >
        Tengo una vacante
      </FilterPill>
      <FilterPill
        active={source === 'company'}
        onClick={() => {
          const nextSource = source === 'company' ? undefined : 'company'
          setSource(nextSource)
          setAppliedSource(nextSource)
          setCurrentPage(1)
        }}
      >
        Empresas
      </FilterPill>
    </div>
  )

  return (
    <>
      {isSubmitOpen && <SubmitJobModal onClose={() => setIsSubmitOpen(false)} />}
      <div style={{ backgroundColor: 'var(--postula-bg)', minHeight: '100%' }}>

        {/* ── Hero — initial state ──────────────────────────────────────────── */}
        {!hasSearched && (
          <div className="flex flex-col items-center px-4 py-6 md:py-10">
            {/* Brand Focal Point: Joberto + Logo */}
            <div className="mb-8 flex flex-col items-center gap-2">
              <img
                src="/joberto-quieto.png"
                alt="Joberto"
                className="h-40 w-auto shrink-0 object-contain drop-shadow-lg transition-transform hover:scale-105"
              />
              <img
                src="/solo-logo.png"
                alt="Job fAInder"
                className="h-20 w-auto object-contain"
                style={{ filter: 'drop-shadow(0 0 12px rgba(26, 174, 122, 0.5))' }}
              />
            </div>

            {/* Unified Search Card */}
            <div className="w-full max-w-5xl">
              <form
                onSubmit={onSubmit}
                className="group relative flex flex-col md:flex-row items-stretch gap-0 overflow-hidden rounded-[24px] p-2 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)] transition-shadow hover:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.15)] md:h-[84px]"
                style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                role="search"
              >
                {/* Keywords section */}
                <div
                  className="flex flex-1 items-center gap-3 rounded-[20px] px-5 py-3 md:py-0 transition-all focus-within:shadow-sm"
                  style={{ border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg)' }}
                >
                  <Search size={20} style={{ color: 'var(--postula-blue)' }} />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('postula.search.title')}
                    className="w-full border-none bg-transparent text-[16px] font-medium outline-none"
                    style={{ color: 'var(--postula-text)' }}
                    aria-label={t('postula.search.title')}
                    disabled={isLoading}
                  />
                </div>

                {/* Location section (thinner) */}
                <div
                  className="flex items-center gap-2 rounded-[20px] px-5 py-3 md:py-0 md:ml-3 transition-all focus-within:shadow-sm md:w-[210px] md:flex-none"
                  style={{ border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg)' }}
                >
                  <MapPin size={18} style={{ color: 'var(--postula-muted)' }} />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ubicación opcional"
                    className="w-full border-none bg-transparent text-[14px] font-medium outline-none"
                    style={{ color: 'var(--postula-text)' }}
                    aria-label="Ubicación"
                    disabled={isLoading}
                  />
                </div>

                {/* Results Limit Dropdown */}
                <div className="flex items-center px-4 py-3 md:py-0">
                  <div className="relative">
                    <select
                      value={perPage}
                      onChange={(e) => {
                        const n = Number(e.target.value)
                        handlePerPageChange(n)
                      }}
                      className="appearance-none rounded-2xl px-4 py-2.5 pr-10 text-[14px] font-bold outline-none transition-colors cursor-pointer"
                      style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)' }}
                      aria-label="Límite de resultados"
                    >
                      {LIMIT_OPTIONS.map((n) => (
                        <option key={n} value={n}>{n} resultados</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg width="10" height="6" fill="none"><path d="m1 1 4 4 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </div>
                  </div>
                </div>

                {/* Primary Search Button */}
                <button
                  type="submit"
                  disabled={isLoading || isCoolingDown || !query.trim()}
                  className="flex items-center justify-center rounded-2xl bg-blue-600 px-10 py-3 text-[16px] font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-700 hover:shadow-blue-500/40 active:scale-95 disabled:opacity-50 md:ml-2"
                  style={{ backgroundColor: 'var(--postula-blue)' }}
                >
                  {isCoolingDown ? `${cooldownSeconds}s` : isLoading ? '...' : t('postula.search.button')}
                </button>
              </form>

              {/* Feature Grid Below Search Bar */}
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Left Column: Suggestions */}
                <div
                  className="md:col-span-2 self-start rounded-[28px] p-8 shadow-sm backdrop-blur-sm"
                  style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                >
                  <h2 className="text-xl font-bold" style={{ color: 'var(--postula-text)' }}>
                    {t('postula.search.suggestionsTitle')}
                  </h2>
                  <p className="mt-2 text-[15px] font-medium" style={{ color: 'var(--postula-muted)' }}>
                    {t('postula.search.suggestionsSubtitle')}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {SEARCH_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          const trimmedLocation = location.trim()
                          setQuery(s)
                          setAppliedQuery(s)
                          setAppliedLocation(trimmedLocation)
                          setAppliedModality(modality)
                          setAppliedSource(source)
                          setCurrentPage(1)
                          lastExecutedSignatureRef.current = buildSearchSignature({
                            q: s,
                            page: 1,
                            perPage,
                            location: trimmedLocation,
                            modality,
                            source,
                          })
                          doSearch(s, trimmedLocation, 1, perPage, modality, source)
                        }}
                        className="rounded-2xl border px-5 py-2.5 text-[14px] font-semibold transition-all active:scale-95"
                        style={{
                          backgroundColor: 'var(--postula-bg)',
                          borderColor: 'var(--postula-border)',
                          color: 'var(--postula-text)'
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Column: CTA + Modality */}
                <div className="flex flex-col gap-6">
                  {/* Have a vacancy card */}
                  <div className="flex flex-col rounded-[28px] p-6 shadow-sm border" style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
                    <div className="flex h-12 w-12 items-center justify-center rounded-[18px] text-2xl shadow-sm" style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade)' }}>
                      <Plus size={24} />
                    </div>
                    <h3 className="mt-4 text-[17px] font-black leading-snug tracking-tight" style={{ color: 'var(--postula-text)' }}>
                      {t('postula.search.haveJobTitle')}
                    </h3>
                    <p className="mt-2 text-[13px] font-medium opacity-80" style={{ color: 'var(--postula-muted)' }}>
                      {t('postula.inicio.externalJobDesc')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsSubmitOpen(true)}
                      className="mt-5 w-full rounded-2xl bg-[var(--postula-blue)] px-4 py-3.5 text-center text-[14px] font-bold text-white shadow-xl shadow-[var(--postula-blue)]/20 transition-all hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-[var(--postula-blue)]/30"
                    >
                      {t('postula.search.haveJobButton')}
                    </button>
                  </div>

                  {/* Modality Filter Card */}
                  <div
                    className="rounded-[28px] p-8 shadow-sm backdrop-blur-sm"
                    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                  >
                    <h3 className="text-lg font-bold" style={{ color: 'var(--postula-text)' }}>
                      {t('postula.search.modalityTitle')}
                    </h3>
                    <div className="mt-5 space-y-3">
                      {(
                        [
                          { value: undefined, label: t('postula.search.modalityAny') },
                          { value: 'remote' as const, label: t('postula.search.modalityRemote') },
                          { value: 'hybrid' as const, label: t('postula.search.modalityHybrid') },
                          { value: 'onsite' as const, label: t('postula.search.modalityPresencial') },
                        ] as { value: SearchModality | undefined; label: string }[]
                      ).map(({ value, label }) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            setModality(value)
                            setAppliedModality(value)
                            setCurrentPage(1)
                          }}
                          style={modality === value
                            ? { background: 'linear-gradient(135deg, var(--postula-blue) 0%, #1A56DB 100%)', color: 'white' }
                            : { backgroundColor: 'var(--postula-bg)', color: 'var(--postula-muted)', border: '1px solid var(--postula-border)' }
                          }
                          className={`flex w-full items-center justify-center rounded-2xl py-3 text-[14px] font-bold transition-all ${modality === value ? 'shadow-md shadow-[var(--postula-blue)]/20' : 'hover:opacity-80'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Post-search: filters + results ───────────────────────────────── */}
        {hasSearched && (
          <div className="mx-auto max-w-4xl px-4 py-6">

            {/* Compact search bar + filters */}
            <form onSubmit={onSubmit} className="mb-2 flex flex-wrap gap-2" role="search">
              {/* Query */}
              <div className="relative min-w-0 flex-1">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--postula-muted)' }}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('postula.search.placeholder')}
                  className="public-input"
                  style={{ paddingLeft: '2.25rem' }}
                  disabled={isLoading}
                />
              </div>

              {/* Location */}
              <div className="relative" style={{ width: '200px' }}>
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--postula-muted)' }}
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ubicación"
                  className="public-input"
                  style={{ paddingLeft: '2.25rem' }}
                  disabled={isLoading}
                />
              </div>

              {/* Limit */}
              <select
                value={perPage}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  handlePerPageChange(n)
                }}
                className="public-input"
                style={{ width: 'auto' }}
                aria-label="Resultados por página"
              >
                {LIMIT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} resultados
                  </option>
                ))}
              </select>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading || isCoolingDown || !query.trim()}
                className="public-btn-primary shrink-0"
                style={{ width: 'auto', paddingLeft: '1.25rem', paddingRight: '1.25rem' }}
              >
                {isCoolingDown ? `${cooldownSeconds}s` : t('postula.search.button')}
              </button>

              {/* "Tengo una vacante" — compact bar */}
              <button
                type="button"
                aria-label="Tengo una vacante"
                onClick={() => setIsSubmitOpen(true)}
                className="flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: 'var(--postula-bg-card)',
                  color: 'var(--postula-muted)',
                  border: '1px solid var(--postula-border)',
                }}
              >
                <Plus size={13} aria-hidden />
                {t('postula.search.haveJobButton')}
              </button>
            </form>

            {/* Remote + source filter pills (compact row) */}
            <div className="mb-5 flex flex-wrap gap-1.5">
              {remoteFilters}
            </div>

            {/* Active filters from meta response */}
            {activeFilters.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="text-xs" style={{ color: 'var(--postula-muted)' }}>
                  Filtrando por:
                </span>
                {activeFilters.map((f) => (
                  <span
                    key={f}
                    className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--postula-blue-soft)',
                      color: 'var(--postula-blue-text)',
                    }}
                  >
                    {f}
                  </span>
                ))}
              </div>
            )}

            {/* Error alerts */}
            {error && (
              <div className="mb-6">
                {error.code === 'SEARCH_UNAVAILABLE' && (
                  <PublicAlert
                    variant="warning"
                    title={t('postula.search.errors.unavailableTitle')}
                    message={t('postula.search.errors.unavailableMessage')}
                  />
                )}
                {error.code === 'RATE_LIMIT_EXCEEDED' && (
                  <PublicAlert
                    variant="warning"
                    title={t('postula.search.errors.rateLimitTitle')}
                    message={t('postula.search.errors.rateLimitMessage', {
                      seconds: error.retryAfter ?? cooldownSeconds,
                    })}
                  />
                )}
                {(error.code === 'VALIDATION_ERROR' || error.code === 'UNKNOWN') && (
                  <PublicAlert
                    variant="error"
                    title={t('postula.search.errors.unknownTitle')}
                    message={error.message ?? t('postula.search.errors.unknownMessage')}
                  />
                )}
              </div>
            )}

            {/* Loading skeletons */}
            {isLoading && results.length === 0 && (
              <div className="space-y-4" aria-live="polite" aria-busy="true">
                {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
                  <JobCardSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Results header + list */}
            {results.length > 0 && (
              <section aria-live="polite">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                    Mostrando{' '}
                    <span style={{ color: 'var(--postula-text)' }}>
                      {visibleRangeStart}-{visibleRangeEnd}
                    </span>{' '}
                    de{' '}
                    <span style={{ color: 'var(--postula-text)' }}>{totalResults}</span>{' '}
                    resultados para{' '}
                    <span
                      className="rounded px-1.5 py-0.5 font-semibold"
                      style={{
                        backgroundColor: 'var(--postula-blue-soft)',
                        color: 'var(--postula-blue-text)',
                      }}
                    >
                      {lastQuery}
                    </span>
                  </p>
                  <Briefcase size={13} style={{ color: 'var(--postula-muted)' }} aria-hidden="true" />
                </div>

                {showFallbackBanner && (
                  <div className="mb-4">
                    <PublicAlert
                      variant="warning"
                      title={t('postula.search.fallbackTitle')}
                      message={t('postula.search.fallbackMessage')}
                    />
                  </div>
                )}

                <div className="space-y-4">
                  {results.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onSave={savedMap[job.id] === undefined ? handleSave : undefined}
                      isSaving={savingId === job.id}
                      savedJobId={savedMap[job.id] ?? null}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
                      Página {currentMetaPage} de {totalPages}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        disabled={!hasPreviousPage || isLoading}
                        className="rounded-xl px-3 py-2 text-sm font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--postula-bg-card)',
                          border: '1px solid var(--postula-border)',
                          color: 'var(--postula-text)',
                        }}
                      >
                        Página anterior
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                        disabled={!hasNextPage || isLoading}
                        className="rounded-xl px-3 py-2 text-sm font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--postula-blue)',
                          color: 'white',
                        }}
                      >
                        Página siguiente
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Empty state */}
            {showEmpty && (
              <div className="py-16 text-center" aria-live="polite">
                <div className="mb-4 text-5xl" aria-hidden="true">
                  🔍
                </div>
                <p className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
                  {t('postula.search.noResults', { query: lastQuery })}
                </p>
                <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                  Prueba con términos más generales o cambia la ubicación
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

export default SearchPage
