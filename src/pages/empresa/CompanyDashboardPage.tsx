// src/pages/empresa/CompanyDashboardPage.tsx

import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Calendar, Plus, User } from 'lucide-react'

import { getCompanyDashboard } from '@/lib/api/companyDashboardApi'
import { getCompanyInterviewProposals } from '@/lib/api/companyRequestsApi'
import type { CompanyDashboardData, CompanyInterviewProposal } from '@/lib/api/types'
import useAuthStore from '@/lib/store/authStore'
import CountUp from '@/components/ui/CountUp'

// ── Stat card (same style as InicioPage) ──────────────────────────────────────

interface StatCardProps {
  label: string
  value: number
  dataLoaded?: boolean
  icon: React.ReactNode
  subLabel?: string
}

const StatCardSkeleton: React.FC = () => (
  <div
    className="animate-pulse rounded-3xl p-6 shadow-sm"
    aria-hidden="true"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
  >
    <div className="mb-4 h-3.5 w-1/2 rounded-md" style={{ backgroundColor: 'var(--postula-border)' }} />
    <div className="h-10 w-1/3 rounded-lg" style={{ backgroundColor: 'var(--postula-border)' }} />
  </div>
)

const StatCard: React.FC<StatCardProps> = ({ label, value, dataLoaded = true, icon, subLabel }) => {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      className="group relative overflow-hidden rounded-3xl p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
      style={{
        background: hovered
          ? 'linear-gradient(135deg, var(--postula-blue) 0%, #1A56DB 100%)'
          : 'var(--postula-bg-card)',
        border: `1px solid ${hovered ? 'transparent' : 'var(--postula-border)'}`,
        cursor: 'default',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Background Icon Watermark */}
      <div
        className="absolute -right-4 -top-4 opacity-5 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12"
        style={{ color: hovered ? 'white' : 'var(--postula-text)' }}
      >
        <div style={{ transform: 'scale(4)' }}>{icon}</div>
      </div>

      <div className="relative z-10 flex items-center justify-between">
        <p
          className="text-xs font-bold uppercase tracking-wider opacity-90 transition-colors duration-300"
          style={{ color: hovered ? 'rgba(255,255,255,0.75)' : 'var(--postula-muted)' }}
        >
          {label}
        </p>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-300"
          style={{
            backgroundColor: hovered ? 'rgba(255,255,255,0.2)' : 'var(--postula-blue-soft)',
            color: hovered ? 'white' : 'var(--postula-blue-text)',
          }}
        >
          {icon}
        </div>
      </div>

      <p
        className="relative z-10 mt-4 text-4xl font-black tracking-tight transition-all duration-300 md:text-5xl"
        style={{ color: hovered ? 'white' : 'var(--postula-text)' }}
      >
        <CountUp to={value} startWhen={dataLoaded} duration={1.5} />
      </p>

      {subLabel && (
        <p
          className="relative z-10 mt-1 text-xs font-medium transition-colors duration-300"
          style={{ color: hovered ? 'rgba(255,255,255,0.65)' : 'var(--postula-muted)' }}
        >
          {subLabel}
        </p>
      )}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

const CompanyDashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const [data, setData] = useState<CompanyDashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [upcomingInterviews, setUpcomingInterviews] = useState<CompanyInterviewProposal[]>([])

  useEffect(() => {
    getCompanyDashboard().then((res) => {
      if (res.ok && res.data) setData(res.data)
      setIsLoading(false)
    })
    getCompanyInterviewProposals({ status: 'confirmed' }).then((res) => {
      if (!res.ok) return
      const now = new Date()
      const upcoming = (res.data ?? [])
        .filter((p) => p.confirmed_slot && new Date(p.confirmed_slot) >= now)
        .sort((a, b) => new Date(a.confirmed_slot!).getTime() - new Date(b.confirmed_slot!).getTime())
        .slice(0, 3)
      setUpcomingInterviews(upcoming)
    })
  }, [])

  const companyName = user?.name ?? 'Empresa'
  const dataLoaded = !isLoading

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* ── Top Header ── */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-end gap-4">
          <img
            src="/joberto-quieto.png"
            alt="Joberto"
            className="h-36 w-auto shrink-0 object-contain drop-shadow-md"
          />
          <div className="space-y-1 pb-1">
            <h1 className="text-3xl font-black tracking-tight md:text-4xl" style={{ color: 'var(--postula-text)' }}>
              Dashboard
            </h1>
            <p className="text-base font-medium md:text-lg" style={{ color: 'var(--postula-muted)' }}>
              Resumen de tu actividad de reclutamiento — {companyName}
            </p>
          </div>
        </div>

        <Link
          to="/empresa/vacantes/nueva"
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--postula-jade)' }}
        >
          <Plus className="h-4 w-4" />
          Publicar vacante
        </Link>
      </div>

      {/* ── KPIs ── */}
      <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {isLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              label="Postulaciones totales"
              value={data?.total_applications ?? 0}
              dataLoaded={dataLoaded}
              icon={<User size={16} />}
            />
            <StatCard
              label="Vacantes activas"
              value={data?.jobs_active ?? 0}
              dataLoaded={dataLoaded}
              icon={<Briefcase size={16} />}
              subLabel={
                data?.jobs_paused && data.jobs_paused > 0
                  ? `${data.jobs_paused} pausada(s)`
                  : undefined
              }
            />
            <StatCard
              label="Entrevistas esta semana"
              value={data?.interviews_this_week ?? 0}
              dataLoaded={dataLoaded}
              icon={<Calendar size={16} />}
            />
          </>
        )}
      </div>

      {/* ── Main Layout: Jobs + free column ── */}
      {!isLoading && (
        <>
          <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Vacantes Activas */}
            <div
              className="rounded-2xl border p-6 shadow-sm"
              style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-base font-bold" style={{ color: 'var(--postula-text)' }}>
                  Vacantes activas
                </h2>
                <Link
                  to="/empresa/vacantes"
                  className="text-sm font-bold transition-opacity hover:opacity-80"
                  style={{ color: 'var(--postula-jade)' }}
                >
                  Ver todas
                </Link>
              </div>

              <div className="space-y-4">
                {data?.recent_active_jobs.length === 0 ? (
                  <p className="py-4 text-sm" style={{ color: 'var(--postula-muted)' }}>
                    No tienes vacantes activas en este momento.
                  </p>
                ) : (
                  data?.recent_active_jobs.slice(0, 3).map((job) => (
                    <div
                      key={job.id}
                      className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                      style={{ borderColor: 'var(--postula-border)' }}
                    >
                      <div>
                        <h3 className="font-semibold" style={{ color: 'var(--postula-text)' }}>
                          {job.title}
                        </h3>
                        <p
                          className="mt-0.5 flex items-center gap-1 text-xs"
                          style={{ color: 'var(--postula-muted)' }}
                        >
                          {job.modality.charAt(0).toUpperCase() + job.modality.slice(1)}
                        </p>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-center">
                          <p className="text-lg font-bold" style={{ color: 'var(--postula-text)' }}>
                            {job.application_count}
                          </p>
                          <p className="text-[10px] uppercase" style={{ color: 'var(--postula-muted)' }}>
                            postulaciones
                          </p>
                        </div>
                        <Link
                          to={`/empresa/vacantes/${job.id}/candidatos`}
                          className="rounded-lg px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
                          style={{ backgroundColor: 'var(--postula-dark)' }}
                        >
                          Ver candidatos
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Entrevistas próximas */}
            <div
              className="rounded-2xl border p-6 shadow-sm"
              style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-base font-bold" style={{ color: 'var(--postula-text)' }}>Entrevistas próximas</h2>
                <Link
                  to="/empresa/entrevistas"
                  className="text-sm font-bold transition-opacity hover:opacity-80"
                  style={{ color: 'var(--postula-blue)' }}
                >
                  Ver todas
                </Link>
              </div>

              {upcomingInterviews.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Calendar size={28} className="mb-3" style={{ color: 'var(--postula-border)' }} />
                  <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>No hay entrevistas confirmadas próximas.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingInterviews.map((interview) => {
                    const dt = interview.confirmed_slot ? new Date(interview.confirmed_slot) : null
                    const dateStr = dt
                      ? dt.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' })
                      : '—'
                    const timeStr = dt
                      ? dt.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
                      : ''
                    return (
                      <div
                        key={interview.public_id}
                        className="flex items-start gap-4 rounded-xl p-3 transition-colors"
                        style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}
                      >
                        {/* Date badge */}
                        <div
                          className="flex shrink-0 flex-col items-center justify-center rounded-lg px-3 py-2 text-center"
                          style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)', minWidth: '52px' }}
                        >
                          <span className="text-[10px] font-bold uppercase leading-none">
                            {dt ? dt.toLocaleDateString('es-MX', { month: 'short' }) : '—'}
                          </span>
                          <span className="mt-0.5 text-lg font-black leading-none">
                            {dt ? dt.getDate() : '—'}
                          </span>
                        </div>

                        {/* Info */}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
                            {interview.candidate_name ?? 'Candidato'}
                          </p>
                          {interview.job && (
                            <p className="truncate text-xs" style={{ color: 'var(--postula-muted)' }}>
                              {interview.job.title}
                            </p>
                          )}
                          <p className="mt-1 text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
                            {dateStr}{timeStr ? ` · ${timeStr}` : ''}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Fuentes de candidatos ── */}
          <div
            className="rounded-2xl border p-6 shadow-sm"
            style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
          >
            <h2 className="mb-6 text-base font-bold" style={{ color: 'var(--postula-text)' }}>
              Fuentes de candidatos
            </h2>

            <div className="space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between text-sm font-medium">
                  <span style={{ color: 'var(--postula-muted)' }}>Búsqueda IA</span>
                  <span className="font-bold" style={{ color: 'var(--postula-text)' }}>
                    {data?.ai_applications_pct ?? 0}%
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--postula-border)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${data?.ai_applications_pct ?? 0}%`,
                      backgroundColor: 'var(--postula-jade)',
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-sm font-medium">
                  <span style={{ color: 'var(--postula-muted)' }}>Postulación directa</span>
                  <span className="font-bold" style={{ color: 'var(--postula-text)' }}>
                    {data?.direct_applications_pct ?? 0}%
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--postula-border)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${data?.direct_applications_pct ?? 0}%`,
                      backgroundColor: 'var(--postula-jade)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default CompanyDashboardPage
