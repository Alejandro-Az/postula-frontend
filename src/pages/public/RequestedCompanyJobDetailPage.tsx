import React, { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { BriefcaseBusiness, Building2, MapPin, Sparkles } from 'lucide-react'

import InlineAlert from '@/components/feedback/InlineAlert'
import { getCandidateCompanyJobDetail } from '@/lib/api/candidateCompanyJobsApi'
import type { CandidateCompanyJobDetail, CandidateCvRequest } from '@/lib/api/types'
import { formatCompanyName } from '@/lib/utils'

interface RequestedJobLocationState {
  company?: CandidateCvRequest['company']
  jobPreview?: CandidateCvRequest['job']
}

function formatSalaryRange(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null

  const formatter = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  })

  if (min !== null && max !== null) {
    return `${formatter.format(min)} - ${formatter.format(max)}`
  }

  if (min !== null) return `Desde ${formatter.format(min)}`
  return `Hasta ${formatter.format(max ?? 0)}`
}

function formatCompatibility(value: number | null | undefined): string | null {
  if (value == null || isNaN(Number(value))) return null
  return `${Math.round(Number(value) * 100)}% compatibilidad mínima requerida`
}

function normalizeModality(value: string | null | undefined): string | null {
  if (!value) return null
  return value.charAt(0).toUpperCase() + value.slice(1)
}

const RequestedJobDetailSkeleton: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
    <div
      className="animate-pulse rounded-3xl p-6"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
    >
      <div className="h-4 w-32 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="mt-6 flex items-start gap-4">
        <div className="h-14 w-14 rounded-2xl" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="flex-1 space-y-3">
          <div className="h-4 w-36 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
          <div className="h-7 w-2/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
          <div className="h-4 w-1/2 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        </div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <div className="h-28 rounded-2xl" style={{ backgroundColor: 'var(--postula-border)' }} />
          <div className="h-40 rounded-2xl" style={{ backgroundColor: 'var(--postula-border)' }} />
        </div>
        <div className="h-64 rounded-2xl" style={{ backgroundColor: 'var(--postula-border)' }} />
      </div>
    </div>
  </div>
)

const RequestedCompanyJobDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const state = (location.state as RequestedJobLocationState | null) ?? null

  const [jobDetail, setJobDetail] = useState<CandidateCompanyJobDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setIsLoading(false)
      setError('No se pudo identificar la vacante solicitada.')
      return
    }

    let cancelled = false

    void getCandidateCompanyJobDetail(id).then((result) => {
      if (cancelled) return

      setIsLoading(false)

      if (result.ok) {
        setJobDetail(result.data)
        setError(null)
        return
      }

      setError(result.error.message || 'No se pudo cargar la vacante solicitada.')
    })

    return () => {
      cancelled = true
    }
  }, [id])

  const companyName = useMemo(() => formatCompanyName(
    jobDetail?.company?.name ?? state?.company?.name,
  ), [jobDetail?.company?.name, state?.company?.name])

  const companyLogo = jobDetail?.company?.logo_url ?? state?.company?.logo_url ?? null
  const companyIndustry = jobDetail?.company?.industry ?? state?.company?.industry ?? null
  const salaryRange = jobDetail ? formatSalaryRange(jobDetail.salary_min, jobDetail.salary_max) : null
  const compatibility = jobDetail ? formatCompatibility(jobDetail.min_compatibility) : null
  const modality = normalizeModality(jobDetail?.modality ?? state?.jobPreview?.modality)
  const locationLabel = jobDetail?.location ?? state?.jobPreview?.location ?? null
  const hardSkills = jobDetail?.required_hard_skills ?? []
  const softSkills = jobDetail?.required_soft_skills ?? []
  const applyUrl = jobDetail?.apply_url ?? null
  const structured = jobDetail?.description_structured ?? null

  if (isLoading) {
    return <RequestedJobDetailSkeleton />
  }

  if (error || !jobDetail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link to="/mis-propuestas" className="text-sm font-medium" style={{ color: 'var(--postula-blue)' }}>
          ← Volver a mis propuestas
        </Link>
        <div className="mt-4">
          <InlineAlert
            variant="error"
            title="No pudimos abrir esta vacante"
            message={error ?? 'La vacante ya no esta disponible para este candidato.'}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link to="/mis-propuestas" className="text-sm font-medium" style={{ color: 'var(--postula-blue)' }}>
        ← Volver a mis propuestas
      </Link>

      <div
        className="mt-4 rounded-3xl p-6 sm:p-8"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-xs font-semibold"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
          >
            Solicitud de CV
          </span>
          {jobDetail.is_featured && (
            <span
              className="rounded-full px-3 py-1 text-xs font-semibold"
              style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}
            >
              Vacante destacada
            </span>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <div>
            <div className="flex items-start gap-4">
              {companyLogo ? (
                <img
                  src={companyLogo}
                  alt={companyName}
                  className="h-14 w-14 rounded-2xl object-contain"
                  style={{ border: '1px solid var(--postula-border)' }}
                />
              ) : (
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
                  aria-hidden
                >
                  <Building2 className="h-6 w-6" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                  {companyName}
                </p>
                <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl" style={{ color: 'var(--postula-text)' }}>
                  {jobDetail.title}
                </h1>
                {companyIndustry && (
                  <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                    {companyIndustry}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {modality && (
                <div
                  className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)', border: '1px solid var(--postula-border)' }}
                >
                  <BriefcaseBusiness className="h-4 w-4" />
                  <span>{modality}</span>
                </div>
              )}
              {locationLabel && (
                <div
                  className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)', border: '1px solid var(--postula-border)' }}
                >
                  <MapPin className="h-4 w-4" />
                  <span>{locationLabel}</span>
                </div>
              )}
              {salaryRange && (
                <div
                  className="rounded-2xl px-3 py-2 text-sm font-semibold"
                  style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}
                >
                  {salaryRange}
                </div>
              )}
              {compatibility && (
                <div
                  className="rounded-2xl px-3 py-2 text-sm font-semibold"
                  style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
                >
                  {compatibility}
                </div>
              )}
            </div>

            <section className="mt-8 rounded-2xl p-5" style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
              <h2 className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                Acerca de esta vacante
              </h2>
              <p className="mt-3 text-sm leading-7 whitespace-pre-line" style={{ color: 'var(--postula-text)' }}>
                {structured?.descripcion_puesto ?? jobDetail.description}
              </p>
            </section>

            {structured && (
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {[
                  { title: 'Responsabilidades', items: structured.responsabilidades },
                  { title: 'Requisitos', items: structured.requisitos },
                  { title: 'Beneficios', items: structured.beneficios },
                ].map((section) => (
                  <section
                    key={section.title}
                    className="rounded-2xl p-5"
                    style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}
                  >
                    <h2 className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
                      {section.title}
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                      {section.items.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span style={{ color: 'var(--postula-blue)' }}>•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>

          <aside
            className="rounded-2xl p-5"
            style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" style={{ color: 'var(--postula-blue)' }} />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
                Lo que busca la empresa
              </h2>
            </div>

            <div className="mt-4 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                  Hard skills
                </p>
                {hardSkills.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {hardSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full px-3 py-1 text-xs font-medium"
                        style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                    No se especificaron habilidades tecnicas.
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                  Soft skills
                </p>
                {softSkills.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {softSkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full px-3 py-1 text-xs font-medium"
                        style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                    No se especificaron habilidades blandas.
                  </p>
                )}
              </div>
            </div>

            {applyUrl && (
              <a
                href={applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                Ir a la vacante original
              </a>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

export default RequestedCompanyJobDetailPage