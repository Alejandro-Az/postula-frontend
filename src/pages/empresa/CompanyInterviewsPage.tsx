import React, { useEffect, useState, useMemo } from 'react'
import { CalendarCheck, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { showApiError } from '@/lib/utils/apiErrors'

import { confirmInterviewSlot, getCompanyInterviewProposals, setCompanyInterviewOutcome } from '@/lib/api/companyRequestsApi'
import type { CompanyInterviewProposal, CompanyInterviewProposalStatus } from '@/lib/api/types'

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-MX', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getProposalLabel(proposal: CompanyInterviewProposal): string {
  if (proposal.candidate_name) {
    return `Entrevista de ${proposal.candidate_name}`
  }
  return `Propuesta #${proposal.public_id.slice(-6).toUpperCase()}`
}

interface ConfirmSlotModalProps {
  proposal: CompanyInterviewProposal
  onConfirmed: (confirmedSlot: string) => void
  onClose: () => void
}

const ConfirmSlotModal: React.FC<ConfirmSlotModalProps> = ({ proposal, onConfirmed, onClose }) => {
  const [selected, setSelected] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const slots = proposal.candidate_slots ?? []

  const handleConfirm = async () => {
    if (!selected) {
      toast.error('Selecciona un horario.')
      return
    }

    setIsLoading(true)
    const result = await confirmInterviewSlot(proposal.public_id, selected)
    setIsLoading(false)

    if (!result.ok) {
      showApiError(result.error, 'Error al confirmar el horario.')
      return
    }

    onConfirmed(selected)
    onClose()
    toast.success('Horario confirmado. Los datos de contacto fueron enviados a tu email.')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative w-full max-w-md rounded-2xl p-6 shadow-xl"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
          Confirmar horario de entrevista
        </h2>
        <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
          Selecciona el horario definitivo. Los datos de contacto fueron enviados a tu email.
        </p>

        {slots.length === 0 ? (
          <p className="mt-4 text-sm" style={{ color: 'var(--postula-muted)' }}>
            El candidato aun no compartio horarios disponibles.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {slots.map((slot) => (
              <label
                key={slot}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors"
                style={{
                  backgroundColor: selected === slot ? 'var(--postula-blue-soft)' : 'var(--postula-bg)',
                  border: `1px solid ${selected === slot ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                }}
              >
                <input
                  type="radio"
                  name="slot"
                  value={slot}
                  checked={selected === slot}
                  onChange={() => setSelected(slot)}
                  className="accent-blue-600"
                />
                <span className="text-sm" style={{ color: 'var(--postula-text)' }}>
                  {formatDateTime(slot)}
                </span>
              </label>
            ))}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5"
            style={{ color: 'var(--postula-muted)' }}
          >
            Cancelar
          </button>
          <button
            onClick={() => void handleConfirm()}
            disabled={isLoading || !selected}
            className="rounded-xl px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            {isLoading ? 'Confirmando...' : 'Confirmar horario'}
          </button>
        </div>
      </div>
    </div>
  )
}

interface ProposalCardProps {
  proposal: CompanyInterviewProposal
  onUpdate: (id: string, patch: Partial<CompanyInterviewProposal>) => void
}

const ProposalCard: React.FC<ProposalCardProps> = ({ proposal, onUpdate }) => {
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [outcomeModal, setOutcomeModal] = useState<'complete' | 'no-show' | null>(null)
  const [localConfirmedSlot, setLocalConfirmedSlot] = useState<string | null>(proposal.confirmed_slot)
  const [isLoadingOutcome, setIsLoadingOutcome] = useState(false)

  const isDimmed = proposal.status === 'rejected'
  const isCompleted = !!proposal.company_outcome || !!proposal.candidate_outcome

  const handleConfirmed = (slot: string) => {
    setLocalConfirmedSlot(slot)
    onUpdate(proposal.public_id, { confirmed_slot: slot, status: 'confirmed' })
  }

  const handleSetOutcome = async (outcome: 'completed' | 'candidate_absent') => {
    setIsLoadingOutcome(true)
    const result = await setCompanyInterviewOutcome(proposal.public_id, outcome)
    setIsLoadingOutcome(false)
    setOutcomeModal(null)

    if (result.ok) {
      onUpdate(proposal.public_id, {
        company_outcome: outcome,
        company_outcome_at: new Date().toISOString()
      })
      toast.success(
        outcome === 'completed'
          ? 'Entrevista marcada como completada.'
          : 'Reporte de inasistencia enviado.'
      )
    } else {
      showApiError(result.error, 'Error al guardar el resultado.')
    }
  }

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
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-semibold" style={{ color: 'var(--postula-text)' }}>
              {getProposalLabel(proposal)}
            </p>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--postula-muted)' }}>
              {proposal.job?.title ?? 'Vacante'} · Enviada: {formatDate(proposal.created_at)}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
            Horarios propuestos
          </p>
          <div className="space-y-1">
            {proposal.proposed_slots.slice(0, 3).map((slot) => (
              <p key={slot} className="text-sm" style={{ color: 'var(--postula-text)' }}>
                · {formatDateTime(slot)}
              </p>
            ))}
          </div>
        </div>

        <div className="mt-4 text-sm">
          {proposal.status === 'pending' && (
            <p style={{ color: 'var(--postula-muted)' }}>Esperando respuesta del candidato</p>
          )}

          {proposal.status === 'rejected' && (
            <p style={{ color: 'var(--postula-muted)' }}>El candidato ha decidido no continuar.</p>
          )}

          {(proposal.status === 'accepted' || proposal.status === 'confirmed') && !localConfirmedSlot && (
            <>
              {proposal.candidate_slots && proposal.candidate_slots.length > 0 && (
                <div className="mb-4">
                  <p className="mb-1.5 text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                    Horarios disponibles del candidato
                  </p>
                  <div className="space-y-1">
                    {proposal.candidate_slots.map((slot) => (
                      <p key={slot} className="text-sm" style={{ color: 'var(--postula-text)' }}>
                        · {formatDateTime(slot)}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              <p className="mb-4 text-xs" style={{ color: 'var(--postula-muted)' }}>
                Los datos de contacto fueron enviados a tu email.
              </p>

              <button
                onClick={() => setShowConfirmModal(true)}
                className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium text-white transition-colors"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                <CalendarCheck className="h-4 w-4" />
                Confirmar horario
              </button>
            </>
          )}

          {(proposal.status === 'accepted' || proposal.status === 'confirmed') && localConfirmedSlot && (
            <div
              className="mt-4 rounded-2xl p-4"
              style={{ backgroundColor: 'var(--postula-jade-soft)', border: '1px solid var(--postula-jade)' }}
            >
              <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--postula-jade-text)' }}>
                <CalendarCheck className="h-4 w-4 shrink-0" />
                Entrevista confirmada: {formatDateTime(localConfirmedSlot)}
              </div>
              <p className="mt-3 text-sm" style={{ color: 'var(--postula-text)' }}>
                Los datos de contacto fueron enviados a tu email.
              </p>
            </div>
          )}

          {localConfirmedSlot && !isCompleted && (
            <div className="mt-4 flex flex-wrap gap-2 pt-4" style={{ borderTop: '1px solid var(--postula-border)' }}>
              <button
                onClick={() => setOutcomeModal('complete')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium text-white transition-colors"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                Entrevista completada
              </button>
              <button
                onClick={() => setOutcomeModal('no-show')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors hover:bg-black/5"
                style={{ color: 'var(--postula-text)', border: '1px solid var(--postula-border)' }}
              >
                Candidato no asistió
              </button>
            </div>
          )}

          {isCompleted && (
            <div className="mt-4 flex flex-col gap-1 text-sm border-t pt-4" style={{ borderColor: 'var(--postula-border)' }}>
              <span className="font-medium text-[var(--postula-text)]">
                Entrevista finalizada.
              </span>
              <span className="text-[var(--postula-muted)]">
                {proposal.company_outcome === 'completed' || proposal.candidate_outcome === 'completed'
                  ? 'Entrevista marcada como completada.'
                  : proposal.company_outcome === 'candidate_absent'
                  ? 'Reportaste que el candidato no asistió.'
                  : proposal.candidate_outcome === 'company_no_show'
                  ? 'El candidato reportó tu inasistencia.'
                  : 'Resultado registrado.'}
              </span>
            </div>
          )}
        </div>
      </div>

      {showConfirmModal && (
        <ConfirmSlotModal
          proposal={proposal}
          onConfirmed={handleConfirmed}
          onClose={() => setShowConfirmModal(false)}
        />
      )}

      {outcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOutcomeModal(null)} />
          <div
            className="relative w-full max-w-md rounded-2xl p-6 shadow-xl"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          >
            <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
              {outcomeModal === 'complete' ? 'Marcar entrevista completada' : 'Reportar inasistencia'}
            </h2>
            <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
              {outcomeModal === 'complete'
                ? '¿Confirmas que ya se llevó a cabo la entrevista con este candidato?'
                : '¿Confirmas que el candidato no se presentó? Esto sumará un strike a su cuenta y tras 3 strikes será suspendido automáticamente.'}
            </p>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setOutcomeModal(null)}
                disabled={isLoadingOutcome}
                className="rounded-xl px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5"
                style={{ color: 'var(--postula-muted)' }}
              >
                Cancelar
              </button>
              <button
                onClick={() => void handleSetOutcome(outcomeModal === 'complete' ? 'completed' : 'candidate_absent')}
                disabled={isLoadingOutcome}
                className="rounded-xl px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50"
                style={{
                  backgroundColor: outcomeModal === 'complete' ? 'var(--postula-blue)' : '#991B1B'
                }}
              >
                {isLoadingOutcome ? 'Enviando...' : outcomeModal === 'complete' ? 'Sí, completada' : 'Reportar inasistencia'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

const CardSkeleton: React.FC = () => (
  <div
    className="animate-pulse rounded-2xl p-5"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
  >
    <div className="space-y-2">
      <div className="h-4 w-1/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-3 w-1/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
    <div className="mt-3 space-y-1">
      <div className="h-3 w-2/5 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-3 w-1/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
  </div>
)

interface CollapsibleJobGroupProps {
  title: string
  proposals: CompanyInterviewProposal[]
  defaultOpen?: boolean
  onUpdate: (id: string, patch: Partial<CompanyInterviewProposal>) => void
}

const CollapsibleJobGroup: React.FC<CollapsibleJobGroupProps> = ({ title, proposals, defaultOpen = false, onUpdate }) => {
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
            {proposals.length}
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
            {proposals.map((proposal) => (
              <ProposalCard key={proposal.public_id} proposal={proposal} onUpdate={onUpdate} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

const CompanyInterviewsPage: React.FC = () => {
  const [proposals, setProposals] = useState<CompanyInterviewProposal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedJob, setSelectedJob] = useState<string | null>(null)
  const [selectedStatus, setSelectedStatus] = useState<CompanyInterviewProposalStatus | null>(null)

  useEffect(() => {
    void getCompanyInterviewProposals().then((result) => {
      if (result.ok) {
        setProposals(result.data)
      }
      setIsLoading(false)
    })
  }, [])

  const handleUpdate = (id: string, patch: Partial<CompanyInterviewProposal>) => {
    setProposals((prev) => prev.map((proposal) => (proposal.public_id === id ? { ...proposal, ...patch } : proposal)))
  }

  const filteredProposals = useMemo(() => {
    return proposals.filter(p => {
      if (selectedJob && p.job?.id !== selectedJob) return false
      if (selectedStatus && p.status !== selectedStatus) return false
      return true
    })
  }, [proposals, selectedJob, selectedStatus])

  const byJob = useMemo(() => {
    const map = new Map<string, { jobTitle: string; proposals: CompanyInterviewProposal[] }>()
    for (const proposal of filteredProposals) {
      const key = proposal.job?.id ?? 'unknown'
      if (!map.has(key)) {
        map.set(key, { jobTitle: proposal.job?.title ?? 'Vacante General', proposals: [] })
      }
      map.get(key)?.proposals.push(proposal)
    }
    return Array.from(map.entries())
  }, [filteredProposals])

  const uniqueJobs = useMemo(() => {
    const jobs = new Map<string, string>()
    proposals.forEach(p => {
      if (p.job) jobs.set(p.job.id, p.job.title)
    })
    return Array.from(jobs.entries())
  }, [proposals])

  const recentActivities = useMemo(() => {
    return [...proposals]
      .map(p => ({
        ...p,
        sortDate: new Date(p.created_at).getTime()
      }))
      .sort((a, b) => b.sortDate - a.sortDate)
      .slice(0, 3)
  }, [proposals])

  return (
    <div className="w-full animate-in fade-in duration-500">
      {/* Full-bleed Header */}
      <div className="w-full bg-slate-900 border-b border-gray-800 px-4 lg:px-10 py-5 lg:py-6 mb-8">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white mb-0 text-left">
            Entrevistas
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
                {Array.from({ length: 3 }).map((_, index) => <CardSkeleton key={index} />)}
              </div>
            ) : proposals.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                No has enviado propuestas de entrevista aun.
              </p>
            ) : filteredProposals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center shadow-sm" style={{ backgroundColor: 'var(--postula-bg-card)' }}>
                <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                  No hay entrevistas que coincidan con los filtros seleccionados.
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
                    proposals={group.proposals}
                    defaultOpen={false}
                    onUpdate={handleUpdate}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Sidebar */}
          {!isLoading && proposals.length > 0 && (
            <aside className="w-full lg:w-[320px] shrink-0 xl:w-[350px] animate-in slide-in-from-right-4 duration-500 lg:sticky lg:top-24 self-start">
              <h2 className="text-xl font-bold tracking-tight mb-4" style={{ color: 'var(--postula-text)' }}>
                Filtrar entrevistas
              </h2>
              <div className="flex flex-col rounded-[28px] p-6 shadow-sm border border-gray-100" style={{ backgroundColor: 'var(--postula-bg-card)' }}>
                
                <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider" style={{ color: 'var(--postula-muted)' }}>Por estado</h3>
                <div className="mb-6 flex flex-col gap-2">
                  {(['pending', 'accepted', 'rejected', 'confirmed'] as CompanyInterviewProposalStatus[]).map(status => {
                    const count = proposals.filter(p => p.status === status).length
                    const label = status === 'pending' ? 'Pendientes' : status === 'accepted' ? 'Aceptadas' : status === 'confirmed' ? 'Confirmadas' : 'Rechazadas'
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
                    const count = proposals.filter(p => p.job?.id === id).length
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
                    recentActivities.map(p => {
                       let text = 'Propuesta enviada'
                       let color = 'var(--postula-blue)'
                       if (p.status === 'accepted') {
                         text = 'El candidato aceptó la entrevista'
                         color = 'var(--postula-jade)'
                       } else if (p.status === 'rejected') {
                         text = 'El candidato rechazó la entrevista'
                         color = '#F87171'
                       } else if (p.status === 'confirmed') {
                         text = 'Entrevista confirmada'
                         color = 'var(--postula-jade)'
                       }
                       return (
                         <div key={`act-${p.public_id}`} className="flex flex-col border-b border-gray-100 pb-3 last:border-0 last:pb-0">
                           <span className="text-sm font-semibold" style={{ color }}>{text}</span>
                           <span className="text-[13px] font-medium mt-0.5 truncate" style={{ color: 'var(--postula-muted)' }}>{p.job?.title ?? 'Vacante'} · {p.candidate_name ?? p.public_id.slice(-6).toUpperCase()}</span>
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

export default CompanyInterviewsPage
