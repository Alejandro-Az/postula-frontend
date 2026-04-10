// src/pages/public/InicioPage.tsx

import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Bookmark, FileText, Briefcase, Search } from 'lucide-react'

import StatusBadge from '@/components/jobs/StatusBadge'
import CountUp from '@/components/ui/CountUp'
import { getDashboard } from '@/lib/api/postulaApi'
import { getSavedJobs } from '@/lib/api/savedJobsApi'
import { getInterviewProposals } from '@/lib/api/interviewProposalsApi'
import useAuthStore from '@/lib/store/authStore'
import type { DashboardData, SavedJob, SavedJobStatus, InterviewProposal } from '@/lib/api/types'
import { formatCompanyName } from '@/lib/utils'
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue'

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-MX', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ── Skeletons ─────────────────────────────────────────────────────────────────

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

const RecentRowSkeleton: React.FC = () => (
  <div
    className="animate-pulse flex items-center justify-between gap-4 rounded-2xl p-5 shadow-sm"
    aria-hidden="true"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
  >
    <div className="flex-1 space-y-3">
      <div className="h-4 w-2/5 rounded-md" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-3 w-1/4 rounded-md" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
    <div className="h-8 w-24 rounded-full" style={{ backgroundColor: 'var(--postula-border)' }} />
  </div>
)

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string
  value: number
  dataLoaded?: boolean
  icon: React.ReactNode
}

const StatCard: React.FC<StatCardProps> = ({ label, value, dataLoaded = true, icon }) => {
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
            color: hovered ? 'white' : 'var(--postula-blue-text)'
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
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

const InicioPage: React.FC = () => {
  const { t } = useTranslation('common')
  const userName = useAuthStore((s) => s.user?.name ?? '')

  const [data, setData] = useState<DashboardData | null>(null)
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([])
  const [upcomingInterviews, setUpcomingInterviews] = useState<InterviewProposal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [savedSearch, setSavedSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const debouncedSavedSearch = useDebouncedValue(savedSearch, 300)
  const debouncedAppliedSearch = useDebouncedValue(appliedSearch, 300)
  const [expandedSummaryStatus, setExpandedSummaryStatus] = React.useState<SavedJobStatus | null>(null)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    Promise.all([
      getDashboard(),
      getSavedJobs({ per_page: 50 }),
      getInterviewProposals({ status: 'confirmed' })
    ]).then(([dashRes, jobsRes, proposalsRes]) => {
      if (cancelled) return
      setIsLoading(false)
      if (dashRes.ok && jobsRes.ok) {
        setData(dashRes.data)
        setSavedJobs(jobsRes.data.data)
      } else {
        setLoadError(dashRes.error?.message || jobsRes.error?.message || 'Error occurred')
      }
      if (proposalsRes.ok) {
        const upcoming = proposalsRes.data
          .filter(p => !p.candidate_outcome && !p.company_outcome && p.confirmed_slot)
          .sort((a,b) => new Date(a.confirmed_slot!).getTime() - new Date(b.confirmed_slot!).getTime())
          .slice(0, 4)
        setUpcomingInterviews(upcoming)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const filteredSaved = React.useMemo(() => {
    let list = savedJobs.filter((j) => j.status === 'saved')
    if (debouncedSavedSearch.trim()) {
      const q = debouncedSavedSearch.toLowerCase()
      list = list.filter((j) =>
        j.job.title.toLowerCase().includes(q) ||
        j.job.company_name.toLowerCase().includes(q) ||
        (j.job.location && j.job.location.toLowerCase().includes(q))
      )
    }
    return list
  }, [savedJobs, debouncedSavedSearch])

  const filteredApplied = React.useMemo(() => {
    let list = savedJobs.filter((j) => j.status === 'applied')
    if (debouncedAppliedSearch.trim()) {
      const q = debouncedAppliedSearch.toLowerCase()
      list = list.filter((j) =>
        j.job.title.toLowerCase().includes(q) ||
        j.job.company_name.toLowerCase().includes(q) ||
        (j.job.location && j.job.location.toLowerCase().includes(q))
      )
    }
    return list
  }, [savedJobs, debouncedAppliedSearch])

  return (
    <div className="w-full px-4 lg:px-10 py-8 md:py-12 animate-in fade-in duration-500">
      
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-10 lg:gap-16">
        
        {/* ── Main Left Area ── */}
        <div className="flex-1 min-w-0 max-w-4xl mx-auto w-full flex flex-col gap-10">
          
          {/* Greeting Speech Bubble */}
          <header className="flex items-end gap-5">
            <img
              src="/joberto-quieto.png"
              alt="Joberto"
              className="h-36 w-auto shrink-0 object-contain drop-shadow-md"
            />
            {/* Speech Bubble */}
            <div
              className="relative max-w-xl rounded-2xl rounded-bl-none px-6 py-5 shadow-sm"
              style={{
                backgroundColor: 'var(--postula-bg-card)',
                border: '1px solid var(--postula-border)',
              }}
            >
              {/* Tail */}
              <span
                className="absolute -left-2 bottom-4 h-0 w-0"
                style={{
                  borderTop: '10px solid transparent',
                  borderBottom: '0px solid transparent',
                  borderRight: '10px solid var(--postula-border)',
                }}
              />
              <span
                className="absolute -left-[7px] bottom-[17px] h-0 w-0"
                style={{
                  borderTop: '9px solid transparent',
                  borderBottom: '0px solid transparent',
                  borderRight: '9px solid var(--postula-bg-card)',
                }}
              />
              
              <div className="space-y-1">
                <h1 className="text-3xl font-black tracking-tight md:text-4xl" style={{ color: 'var(--postula-text)' }}>
                  {userName
                    ? t('postula.inicio.greetingNamed', { name: userName.split(' ')[0] })
                    : t('postula.inicio.greeting')}
                </h1>
                <p className="text-base font-medium md:text-lg" style={{ color: 'var(--postula-muted)' }}>
                  {t('postula.inicio.subtitle')}
                </p>
              </div>
            </div>
          </header>

          {/* Error State */}
          {loadError && (
            <div
              role="alert"
              className="flex items-start gap-4 rounded-2xl p-5 shadow-sm backdrop-blur-sm animate-in slide-in-from-top-2"
              style={{ backgroundColor: 'var(--postula-error-bg)', border: '1px solid var(--postula-error-border)', color: 'var(--postula-error-text)' }}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm font-bold leading-none" aria-hidden="true">
                !
              </span>
              <p className="text-sm font-semibold leading-relaxed">{t('postula.inicio.loadError')}</p>
            </div>
          )}

          {/* Loading Skeletons */}
          {isLoading && (
            <div aria-hidden="true" className="space-y-10">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[1, 2, 3].map((i) => <StatCardSkeleton key={i} />)}
              </div>
              <div className="space-y-4">
                <div className="h-6 w-40 rounded-md" style={{ backgroundColor: 'var(--postula-border)' }} />
                {[1, 2, 3].map((i) => <RecentRowSkeleton key={i} />)}
              </div>
            </div>
          )}

          {/* Loaded Content */}
          {data && (
            <div className="flex flex-col gap-10 animate-in slide-in-from-bottom-4 duration-500">
              
              {/* Onboarding */}
              {!data.profile.has_cv && (
                <div
                  className="flex flex-col items-start gap-5 rounded-3xl p-6 shadow-md transition-all hover:shadow-lg sm:flex-row sm:items-center sm:p-8"
                  style={{ backgroundColor: 'var(--postula-warn-bg)', border: '1px solid var(--postula-warn-border)' }}
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/30 text-3xl shadow-sm" aria-hidden="true">📄</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-lg font-bold tracking-tight" style={{ color: 'var(--postula-warn-text)' }}>
                      {t('postula.inicio.onboardingTitle')}
                    </p>
                    <p className="mt-1 text-sm font-medium opacity-90" style={{ color: 'var(--postula-warn-text)' }}>
                      {t('postula.inicio.onboardingMessage')}
                    </p>
                  </div>
                  <Link
                    to="/mi-perfil"
                    className="mt-2 w-full shrink-0 whitespace-nowrap rounded-xl px-6 py-3 text-center text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md sm:mt-0 sm:w-auto"
                    style={{ backgroundColor: 'var(--postula-warn-text)', color: 'var(--postula-warn-bg)' }}
                  >
                    {t('postula.inicio.onboardingCta')}
                  </Link>
                </div>
              )}

              {/* Stats Section */}
              <section aria-label={t('postula.inicio.statsSection')}>
                <h2 className="mb-4 text-xl font-bold tracking-tight" style={{ color: 'var(--postula-text)' }}>
                  {t('postula.inicio.statsSection')}
                </h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <StatCard
                    label={t('postula.inicio.statTotalSaved')}
                    value={data.saved_jobs.total}
                    dataLoaded
                    icon={<Bookmark size={18} />}
                  />
                  <StatCard
                    label={t('postula.inicio.statCvPackages')}
                    value={data.saved_jobs.with_cv_package}
                    dataLoaded
                    icon={<FileText size={18} />}
                  />
                  <StatCard
                    label={t('postula.inicio.statActiveListings')}
                    value={data.platform.active_job_listings}
                    dataLoaded
                    icon={<Briefcase size={18} />}
                  />
                </div>
              </section>

              {/* 2 Recent/Applied Columns */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Column 1: Guardadas */}
                <div className="flex flex-col gap-4">
                  <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--postula-text)' }}>
                    {t('postula.inicio.recentSection')}
                  </h2>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--postula-muted)' }} />
                    <input
                      type="search"
                      placeholder={t('postula.inicio.searchRecentPlaceholder')}
                      value={savedSearch}
                      onChange={(e) => setSavedSearch(e.target.value)}
                      className="w-full rounded-2xl border py-2.5 pl-9 pr-3 text-sm font-medium outline-none transition-colors focus:border-[var(--postula-jade)]"
                      style={{ backgroundColor: 'var(--postula-bg)', borderColor: 'var(--postula-border)', color: 'var(--postula-text)' }}
                    />
                  </div>
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-2">
                    {filteredSaved.length === 0 ? (
                      <div className="rounded-2xl border border-dashed p-6 text-center shadow-sm" style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
                        <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                          Sin vacantes guardadas.
                        </p>
                      </div>
                    ) : (
                      filteredSaved.map((savedJob) => (
                        <article
                          key={savedJob.id}
                          className="group flex flex-col rounded-2xl p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                          style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                        >
                          <div className="mb-2 flex items-start justify-between gap-2">
                            <StatusBadge status={savedJob.status} />
                          </div>
                          <Link
                            to={`/vacantes/${savedJob.id}`}
                            className="line-clamp-2 text-sm font-bold leading-snug transition-colors group-hover:text-[var(--postula-blue)]"
                            style={{ color: 'var(--postula-text)' }}
                          >
                            {savedJob.job.title}
                          </Link>
                          <p className="mt-auto truncate pt-3 text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
                            <span className="font-semibold" style={{ color: 'var(--postula-text)' }}>
                              {formatCompanyName(savedJob.job.company_name)}
                            </span>
                            {savedJob.job.location && ` · ${savedJob.job.location}`}
                          </p>
                        </article>
                      ))
                    )}
                  </div>
                </div>

                {/* Column 2: Aplicadas */}
                <div className="flex flex-col gap-4">
                  <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--postula-text)' }}>
                    {t('postula.inicio.appliedSection')}
                  </h2>
                  <div className="relative">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--postula-muted)' }} />
                    <input
                      type="search"
                      placeholder={t('postula.inicio.searchRecentPlaceholder')}
                      value={appliedSearch}
                      onChange={(e) => setAppliedSearch(e.target.value)}
                      className="w-full rounded-2xl border py-2.5 pl-9 pr-3 text-sm font-medium outline-none transition-colors focus:border-[var(--postula-blue)]"
                      style={{ backgroundColor: 'var(--postula-bg)', borderColor: 'var(--postula-border)', color: 'var(--postula-text)' }}
                    />
                  </div>
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-2">
                    {filteredApplied.length === 0 ? (
                      <div className="rounded-2xl border border-dashed p-6 text-center shadow-sm" style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
                        <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                          Sin vacantes aplicadas.
                        </p>
                      </div>
                    ) : (
                      filteredApplied.map((savedJob) => (
                        <article
                          key={savedJob.id}
                          className="group flex flex-col rounded-2xl p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                          style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                        >
                          <div className="mb-2 flex items-start justify-between gap-2">
                            <StatusBadge status={savedJob.status} />
                          </div>
                          <Link
                            to={`/vacantes/${savedJob.id}`}
                            className="line-clamp-2 text-sm font-bold leading-snug transition-colors group-hover:text-[var(--postula-blue)]"
                            style={{ color: 'var(--postula-text)' }}
                          >
                            {savedJob.job.title}
                          </Link>
                          <p className="mt-auto truncate pt-3 text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
                            <span className="font-semibold" style={{ color: 'var(--postula-text)' }}>
                              {formatCompanyName(savedJob.job.company_name)}
                            </span>
                            {savedJob.job.location && ` · ${savedJob.job.location}`}
                          </p>
                        </article>
                      ))
                    )}
                  </div>
                </div>

              </div>
              
              {/* Quick Actions */}
              <div className="flex flex-wrap gap-3 pt-4">
                <Link
                  to="/buscar"
                  className="public-btn-primary rounded-xl px-8 py-3.5 text-base font-bold shadow-lg shadow-[var(--postula-blue)]/30 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[var(--postula-blue)]/40"
                  style={{ display: 'inline-flex', width: 'auto' }}
                >
                  {t('postula.inicio.searchAction')}
                </Link>
                <Link
                  to="/guardadas"
                  className="inline-flex rounded-xl px-8 py-3.5 text-base font-bold transition-all hover:-translate-y-0.5 hover:bg-black/5 dark:hover:bg-white/5"
                  style={{ border: '2px solid var(--postula-border)', color: 'var(--postula-text)', backgroundColor: 'transparent' }}
                >
                  {t('postula.inicio.savedAction')}
                </Link>
              </div>

            </div>
          )}
        </div>

        {/* ── Main Right Area (Sidebar) ── */}
        {data && (
          <aside className="w-full lg:w-[320px] shrink-0 xl:w-[350px] animate-in slide-in-from-right-4 duration-500 lg:sticky lg:top-24 self-start max-h-[calc(100vh-100px)] overflow-y-auto hidden-scrollbar">
            <h2 className="text-xl font-bold tracking-tight mb-4" style={{ color: 'var(--postula-text)' }}>
              {t('postula.inicio.summarySection')}
            </h2>
            <div className="flex flex-col rounded-[28px] p-6 shadow-sm border border-gray-100" style={{ backgroundColor: 'var(--postula-bg-card)' }}>
              {(['saved', 'applied', 'interviewing', 'accepted', 'rejected'] as SavedJobStatus[]).map((status) => {
                const count = data.saved_jobs.by_status[status] || 0
                const isExpanded = expandedSummaryStatus === status
                const _jobs = savedJobs.filter(j => j.status === status)

                return (
                  <div key={status} className="border-b last:border-0 py-4 first:pt-2 last:pb-2" style={{ borderColor: 'var(--postula-border)' }}>
                    <button
                      type="button"
                      onClick={() => setExpandedSummaryStatus(isExpanded ? null : status)}
                      className="flex w-full flex-row items-center justify-between text-left transition-opacity hover:opacity-80"
                    >
                      <StatusBadge status={status} />
                      <span
                        className="flex min-w-[32px] items-center justify-center rounded-full px-2 py-1 text-xs font-black"
                        style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)' }}
                      >
                        {count}
                      </span>
                    </button>
                    {isExpanded && _jobs.length > 0 && (
                      <div className="mt-3 flex flex-col gap-2 animate-in slide-in-from-top-1 fade-in duration-200">
                        {_jobs.map((job) => (
                           <Link
                             key={job.id}
                             to={`/vacantes/${job.id}`}
                             className="block rounded-xl border p-3 shadow-sm transition-all text-left hover:shadow-md hover:brightness-110"
                             style={{ backgroundColor: 'var(--postula-bg)', borderColor: 'var(--postula-border)' }}
                           >
                             <div className="text-xs font-bold leading-tight line-clamp-2" style={{ color: 'var(--postula-text)' }}>
                               {job.job.title}
                             </div>
                             <div className="mt-1 text-[10px] font-medium opacity-80" style={{ color: 'var(--postula-muted)' }}>
                               {formatCompanyName(job.job.company_name)}
                             </div>
                           </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* ── Nuevo Bloque: Entrevistas Confirmadas ── */}
            <div className="mt-6 flex flex-col rounded-[28px] p-6 shadow-sm border" style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
              <h3 className="mb-4 text-[17px] font-black leading-snug tracking-tight" style={{ color: 'var(--postula-text)' }}>
                Entrevistas confirmadas
              </h3>
              
              {upcomingInterviews.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {upcomingInterviews.map((interview) => (
                    <Link
                      key={interview.public_id}
                      to="/mis-propuestas"
                      className="group flex flex-col gap-1 rounded-2xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md hover:border-[var(--postula-blue)]"
                      style={{ backgroundColor: 'var(--postula-bg)', borderColor: 'var(--postula-border)' }}
                    >
                      <div className="text-sm font-bold line-clamp-2" style={{ color: 'var(--postula-text)' }}>
                        {interview.job?.title || 'Vacante eliminada'}
                      </div>
                      <div className="text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
                        {formatCompanyName(interview.company?.name || 'Empresa confidencial')}
                      </div>
                      <div
                        className="mt-2 inline-flex items-center gap-1.5 self-start rounded-full px-2.5 py-1 text-xs font-bold"
                        style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue)' }}
                      >
                        <Briefcase size={12} className="shrink-0" />
                        {formatDateTime(interview.confirmed_slot!)}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-full"
                    style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-muted)' }}
                  >
                    <Briefcase size={20} />
                  </div>
                  <p className="mt-3 text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                    No tienes entrevistas confirmadas próximamente.
                  </p>
                </div>
              )}
            </div>
          </aside>
        )}

      </div>
    </div>
  )
}

export default InicioPage