import React, { useEffect, useMemo, useState } from 'react'
import { CalendarPlus, FileText, X, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import ReactMarkdown from 'react-markdown'

import {
  getCompanyCvRequests,
  getCvContent,
  createInterviewProposal,
} from '@/lib/api/companyRequestsApi'
import type { CompanyCvRequest, CompanyCvRequestStatus, CvContent } from '@/lib/api/types'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function pct(score: number): string {
  return `${Math.round(score * 100)}%`
}

function emptySlots(): string[] {
  return ['', '', '']
}

function getRequestLabel(request: CompanyCvRequest): string {
  if (request.candidate_name) {
    return `Solicitud - ${request.candidate_name}`
  }
  return `Solicitud - Candidato Oculto`
}

interface CvModalProps {
  request: CompanyCvRequest
  onProposalSent: () => void
  onClose: () => void
}

const CvModal: React.FC<CvModalProps> = ({ request, onProposalSent, onClose }) => {
  const [cvContent, setCvContent] = useState<CvContent | null>(null)
  const [isLoadingCv, setIsLoadingCv] = useState(true)
  const [cvError, setCvError] = useState(false)
  const [view, setView] = useState<'cv' | 'propose'>('cv')
  const [slots, setSlots] = useState<string[]>(emptySlots)
  const [isSendingProposal, setIsSendingProposal] = useState(false)

  useEffect(() => {
    let cancelled = false

    void getCvContent(request.public_id).then((result) => {
      if (cancelled) return

      if (result.ok) {
        setCvContent(result.data)
      } else {
        setCvError(true)
      }
      setIsLoadingCv(false)
    })

    return () => {
      cancelled = true
    }
  }, [request.public_id])

  const handleSendProposal = async () => {
    const validSlots = slots.filter(Boolean)
    if (validSlots.length === 0) {
      toast.error('Agrega al menos un horario.')
      return
    }

    setIsSendingProposal(true)
    const result = await createInterviewProposal({
      cv_access_request_id: request.public_id,
      proposed_slots: validSlots,
    })
    setIsSendingProposal(false)

    if (!result.ok) {
      let errorMsg = result.error.message || 'Error al enviar la propuesta.'
      if (errorMsg.includes('already exists')) {
        errorMsg = 'Ya existe una propuesta de entrevista para esta solicitud.'
      }
      toast.error(errorMsg)
      return
    }

    toast.success('Propuesta de entrevista enviada.')
    onProposalSent()
    onClose()
  }

  const setSlot = (index: number, value: string) => {
    setSlots((prev) => prev.map((slot, slotIndex) => (slotIndex === index ? value : slot)))
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 md:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="CV del candidato"
    >
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      <div
        className="relative flex w-full max-w-5xl flex-col rounded-2xl shadow-2xl max-h-full md:max-h-[90vh]"
        style={{
          backgroundColor: 'var(--postula-bg-card)',
          border: '1px solid var(--postula-border)',
        }}
      >
        <div
          className="flex shrink-0 items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--postula-border)' }}
        >
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--postula-text)' }}>
              {cvContent?.candidate_name || getRequestLabel(request)}
            </h2>
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
              {request.job.title} · {pct(request.compatibility_score)} compatibilidad
            </p>
            {cvContent?.candidate_email && (
              <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>
                {cvContent.candidate_email}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" style={{ color: 'var(--postula-muted)' }} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <div className="min-w-0 flex-1 overflow-y-auto p-6 hidden-scrollbar">
            {isLoadingCv ? (
              <div className="animate-pulse space-y-3">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className={`h-3 rounded ${index % 3 === 2 ? 'w-2/3' : 'w-full'}`}
                    style={{ backgroundColor: 'var(--postula-border)' }}
                  />
                ))}
              </div>
            ) : cvError ? (
              <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                No se pudo cargar el CV. Intenta de nuevo.
              </p>
            ) : (
              <div
                className="overflow-auto rounded-2xl p-5 text-sm prose prose-sm max-w-none"
                style={{
                  backgroundColor: 'var(--postula-bg)',
                  border: '1px solid var(--postula-border)',
                  color: 'var(--postula-text)',
                  '--tw-prose-body': 'var(--postula-text)',
                  '--tw-prose-headings': 'var(--postula-text)',
                  '--tw-prose-links': 'var(--postula-blue)',
                  '--tw-prose-bold': 'var(--postula-text)',
                  '--tw-prose-quotes': 'var(--postula-text)',
                  '--tw-prose-bullets': 'var(--postula-muted)',
                  '--tw-prose-hr': 'var(--postula-border)'
                } as React.CSSProperties}
              >
                <ReactMarkdown>{cvContent?.cv_text ?? ''}</ReactMarkdown>
              </div>
            )}
          </div>

          <div
            className="shrink-0 space-y-4 p-6 md:w-72 overflow-y-auto hidden-scrollbar"
            style={{ borderLeft: '1px solid var(--postula-border)' }}
          >
            {view === 'cv' && (
              <>
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                  Acciones
                </p>

                <button
                  onClick={() => setView('propose')}
                  disabled={request.has_proposal}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-colors ${request.has_proposal ? 'cursor-not-allowed opacity-50' : ''}`}
                  style={{ backgroundColor: 'var(--postula-blue)' }}
                >
                  <CalendarPlus className="h-4 w-4" />
                  {request.has_proposal ? 'Propuesta enviada' : 'Proponer entrevista'}
                </button>
              </>
            )}

            {view === 'propose' && (
              <>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setView('cv')}
                    className="text-xs font-medium"
                    style={{ color: 'var(--postula-blue)' }}
                  >
                    ← Volver
                  </button>
                  <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                    Proponer horarios
                  </p>
                </div>

                <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>
                  Propon hasta 3 horarios para la entrevista. El candidato elegira el que mejor le funcione.
                </p>

                <div className="space-y-2">
                  {slots.map((slot, index) => (
                    <div key={index}>
                      <label className="mb-1 block text-xs" style={{ color: 'var(--postula-muted)' }}>
                        Horario {index + 1}{index === 0 ? ' *' : ' (opcional)'}
                      </label>
                      <input
                        type="datetime-local"
                        value={slot}
                        onChange={(event) => setSlot(index, event.target.value)}
                        className="public-input text-sm"
                        aria-label={`Horario ${index + 1}`}
                      />
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => void handleSendProposal()}
                  disabled={isSendingProposal || slots.every((slot) => !slot)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:opacity-50"
                  style={{ backgroundColor: 'var(--postula-blue)' }}
                >
                  {isSendingProposal ? 'Enviando...' : 'Enviar propuesta'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

interface RequestCardProps {
  request: CompanyCvRequest
}

const RequestCard: React.FC<RequestCardProps> = ({ request }) => {
  const [showCvModal, setShowCvModal] = useState(false)
  const [hasProposal, setHasProposal] = useState(request.has_proposal ?? false)

  const isDimmed = request.status === 'rejected'

  return (
    <>
      <div
        className="rounded-2xl p-5 transition-opacity"
        style={{
          backgroundColor: 'var(--postula-bg-card)',
          border: '1px solid var(--postula-border)',
          opacity: isDimmed ? 0.55 : 1,
        }}
      >
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <span className="font-semibold" style={{ color: 'var(--postula-text)' }}>
              {getRequestLabel(request)}
            </span>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--postula-muted)' }}>
              {request.job.title} · {formatDate(request.created_at)}
            </p>
          </div>
          <span
            className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold shadow-sm"
            style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-muted)', border: '1px solid var(--postula-border)' }}
          >
            ID: {request.public_id.slice(-6).toUpperCase()}
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 text-sm">
          <div>
            {request.status === 'pending' && (
              <p style={{ color: 'var(--postula-muted)' }}>Esperando respuesta del candidato</p>
            )}

            {request.status === 'rejected' && (
              <p style={{ color: 'var(--postula-muted)' }}>El candidato ha decidido no continuar.</p>
            )}

            {request.status === 'accepted' && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowCvModal(true)}
                  className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium text-white transition-colors"
                  style={{ backgroundColor: 'var(--postula-blue)' }}
                  data-testid="ver-cv-btn"
                >
                  <FileText className="h-4 w-4" />
                  Ver CV completo
                </button>
                {hasProposal && (
                  <p className="text-xs font-medium" style={{ color: 'var(--postula-jade)' }}>
                    Propuesta de entrevista enviada.
                  </p>
                )}
              </div>
            )}
          </div>
          <span
            className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
          >
            {pct(request.compatibility_score)} match
          </span>
        </div>
      </div>

      {showCvModal && (
        <CvModal
          request={request}
          onProposalSent={() => setHasProposal(true)}
          onClose={() => setShowCvModal(false)}
        />
      )}
    </>
  )
}

const CardSkeleton: React.FC = () => (
  <div
    className="animate-pulse rounded-2xl p-5"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
  >
    <div className="flex items-start gap-3">
      <div className="flex-1 space-y-2">
        <div className="h-4 w-1/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="h-3 w-1/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      </div>
      <div className="h-5 w-16 rounded-full" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
  </div>
)

interface CollapsibleJobGroupProps {
  title: string
  requests: CompanyCvRequest[]
  defaultOpen?: boolean
}

const CollapsibleJobGroup: React.FC<CollapsibleJobGroupProps> = ({ title, requests, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <section className="rounded-2xl border bg-white shadow-sm overflow-hidden" style={{ borderColor: 'var(--postula-border)' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between px-6 py-4 transition-colors hover:bg-gray-50/50 cursor-pointer"
        style={{ backgroundColor: 'var(--postula-bg-card)' }}
      >
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--postula-text)' }}>
            {title}
          </h2>
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
          >
            {requests.length}
          </span>
        </div>
        <ChevronDown
          className={`h-5 w-5 transition-transform duration-300`}
          style={{ color: 'var(--postula-muted)', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      {isOpen && (
        <div className="border-t p-6" style={{ borderColor: 'var(--postula-border)', backgroundColor: 'var(--postula-bg)' }}>
          <div className="max-h-[500px] overflow-y-auto hidden-scrollbar pr-2 space-y-4">
            {requests.map((request) => (
              <RequestCard key={request.public_id} request={request} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

const CompanyCvRequestsPage: React.FC = () => {
  const [requests, setRequests] = useState<CompanyCvRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedJob, setSelectedJob] = useState<string | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<CompanyCvRequestStatus | null>(null)

  useEffect(() => {
    void getCompanyCvRequests().then((result) => {
      if (result.ok) {
        setRequests(result.data.filter((r) => r.status !== 'rejected'))
      }
      setIsLoading(false)
    })
  }, [])

  const filteredRequests = useMemo(() => {
    return requests.filter(req => {
      if (selectedJob && req.job.id !== selectedJob) return false
      if (selectedStatus && req.status !== selectedStatus) return false
      return true
    })
  }, [requests, selectedJob, selectedStatus])

  const byJob = useMemo(() => {
    const map = new Map<string, { jobTitle: string; requests: CompanyCvRequest[] }>()
    for (const request of filteredRequests) {
      const key = request.job.id
      if (!map.has(key)) {
        map.set(key, { jobTitle: request.job.title, requests: [] })
      }
      map.get(key)?.requests.push(request)
    }
    return Array.from(map.entries())
  }, [filteredRequests])

  const recentActivities = useMemo(() => {
    return [...requests]
      .map(r => ({
        ...r,
        sortDate: r.candidate_response_at ? new Date(r.candidate_response_at).getTime() : new Date(r.created_at).getTime()
      }))
      .sort((a, b) => b.sortDate - a.sortDate)
      .slice(0, 5)
  }, [requests])

  const uniqueJobs = useMemo(() => {
    const jobs = new Map<string, string>()
    requests.forEach(r => jobs.set(r.job.id, r.job.title))
    return Array.from(jobs.entries())
  }, [requests])

  return (
    <div className="w-full animate-in fade-in duration-500">
      
      {/* Full-bleed Header */}
      <div className="w-full bg-slate-900 border-b border-gray-800 px-4 lg:px-10 py-5 lg:py-6 mb-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white mb-0 text-left">
            Solicitudes de CV
          </h1>
        </div>
      </div>

      {/* Content Area */}
      <div className="mx-auto max-w-7xl px-4 lg:px-10 pb-12">
        <div className="flex flex-col lg:flex-row lg:items-start justify-center gap-10 lg:gap-16">
          
          {/* Main Area */}
          <div className="flex-1 min-w-0 max-w-4xl w-full mx-auto flex flex-col gap-8 max-h-[calc(100vh-220px)] overflow-y-auto hidden-scrollbar pr-2 pb-8">
            {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, index) => <CardSkeleton key={index} />)}
            </div>
          ) : requests.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
              Aun no has enviado solicitudes de CV. Ve a{' '}
              <a href="/empresa/vacantes" style={{ color: 'var(--postula-blue)' }}>
                Mis vacantes
              </a>{' '}
              para ver candidatos.
            </p>
          ) : filteredRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center shadow-sm" style={{ backgroundColor: 'var(--postula-bg-card)' }}>
              <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                No hay solicitudes que coincidan con los filtros seleccionados.
              </p>
              <button
                onClick={() => {
                  setSelectedJob(null)
                  setSelectedStatus(null)
                }}
                className="mt-4 text-sm font-bold"
                style={{ color: 'var(--postula-blue)' }}
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {byJob.map(([jobId, group]) => (
                <CollapsibleJobGroup
                  key={jobId}
                  title={group.jobTitle}
                  requests={group.requests}
                  defaultOpen={false}
                />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        {!isLoading && requests.length > 0 && (
          <aside className="w-full lg:w-[320px] shrink-0 xl:w-[350px] animate-in slide-in-from-right-4 duration-500 lg:sticky lg:top-24 self-start">
            <h2 className="text-xl font-bold tracking-tight mb-4" style={{ color: 'var(--postula-text)' }}>
              Filtrar solicitudes
            </h2>
            <div className="flex flex-col rounded-[28px] p-6 shadow-sm border border-gray-100" style={{ backgroundColor: 'var(--postula-bg-card)' }}>
              
              <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider" style={{ color: 'var(--postula-muted)' }}>Por estado</h3>
              <div className="mb-6 flex flex-col gap-2">
                {(['pending', 'accepted', 'rejected'] as CompanyCvRequestStatus[]).map(status => {
                  const count = requests.filter(r => r.status === status).length
                  const label = status === 'pending' ? 'Pendientes' : status === 'accepted' ? 'Aceptadas' : 'Rechazadas'
                  const isSelected = selectedStatus === status
                  return (
                    <button
                      key={status}
                      onClick={() => setSelectedStatus(isSelected ? null : status)}
                    className="flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors hover:brightness-110"
                    style={{ backgroundColor: isSelected ? 'var(--postula-blue-soft)' : 'var(--postula-bg)', color: isSelected ? 'var(--postula-blue)' : 'var(--postula-text)', border: isSelected ? '1px solid var(--postula-blue)' : '1px solid var(--postula-border)' }}
                  >
                    <span className="truncate mr-2">{label}</span>
                    <span className="shrink-0 rounded-full px-2 py-0.5 text-xs shadow-sm font-bold" style={{ backgroundColor: 'var(--postula-bg-card)', color: 'var(--postula-text)' }}>{count}</span>
                    </button>
                  )
                })}
              </div>

              <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider" style={{ color: 'var(--postula-muted)' }}>Por vacante</h3>
              <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto hidden-scrollbar">
                {uniqueJobs.map(([id, title]) => {
                  const count = requests.filter(r => r.job.id === id).length
                  const isSelected = selectedJob === id
                  return (
                    <button
                      key={id}
                      onClick={() => setSelectedJob(isSelected ? null : id)}
                      className="flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-colors text-left hover:brightness-110"
                      style={{ backgroundColor: isSelected ? 'var(--postula-blue-soft)' : 'var(--postula-bg)', color: isSelected ? 'var(--postula-blue)' : 'var(--postula-text)', border: isSelected ? '1px solid var(--postula-blue)' : '1px solid var(--postula-border)' }}
                    >
                      <span className="truncate mr-2">{title}</span>
                      <span className="shrink-0 rounded-full px-2 py-0.5 text-xs shadow-sm font-bold" style={{ backgroundColor: 'var(--postula-bg-card)', color: 'var(--postula-text)' }}>{count}</span>
                    </button>
                  )
                })}
              </div>

            </div>

            <h2 className="text-xl font-bold tracking-tight mb-4 mt-8" style={{ color: 'var(--postula-text)' }}>
              Actividad reciente
            </h2>
            <div className="flex flex-col rounded-[28px] p-6 shadow-sm border border-gray-100" style={{ backgroundColor: 'var(--postula-bg-card)' }}>
              <div className="flex flex-col gap-4">
                {recentActivities.length === 0 ? (
                  <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>No hay actividad reciente.</p>
                ) : (
                  recentActivities.slice(0, 3).map(r => {
                     let text = 'Solicitud de CV enviada'
                     let color = 'var(--postula-blue)'
                     if (r.status === 'accepted') {
                       text = 'Un candidato aceptó compartir su CV'
                       color = 'var(--postula-jade)'
                     } else if (r.status === 'rejected') {
                       text = 'Un candidato rechazó la oferta'
                       color = '#F87171' // Using plain generic color for red
                     }
                     return (
                       <div key={`act-${r.public_id}`} className="flex flex-col border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                         <span className="text-sm font-semibold" style={{ color }}>{text}</span>
                         <span className="text-[13px] font-medium mt-0.5 truncate" style={{ color: 'var(--postula-muted)' }}>{r.job.title}</span>
                       </div>
                     )
                  })
                )}
              </div>
            </div>

          </aside>
        )}
      </div>
    </div>
    </div>
  )
}

export default CompanyCvRequestsPage

