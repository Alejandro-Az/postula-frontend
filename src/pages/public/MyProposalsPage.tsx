// src/pages/public/MyProposalsPage.tsx

import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, CalendarClock, CheckCircle, ChevronDown, Clock, XCircle } from 'lucide-react'
import { toast } from 'sonner'

import { getCvRequests, respondCvRequest } from '@/lib/api/cvRequestsApi'
import { getInterviewProposals, respondInterviewProposal, setCandidateInterviewOutcome } from '@/lib/api/interviewProposalsApi'
import type { CandidateCvRequest, InterviewProposal } from '@/lib/api/types'

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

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

function pct(score: number): string {
  return `${Math.round(score * 100)}%`
}

// ── Tab button ────────────────────────────────────────────────────────────────

interface TabButtonProps {
  label: string
  count: number
  active: boolean
  onClick: () => void
}

const TabButton: React.FC<TabButtonProps> = ({ label, count, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="relative flex items-center gap-2 px-4 py-3 text-sm font-semibold transition-colors"
    style={{
      color: active ? 'var(--postula-blue)' : 'var(--postula-muted)',
      borderBottom: active ? '2px solid var(--postula-blue)' : '2px solid transparent',
    }}
  >
    {label}
    {count > 0 && (
      <span
        className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
        style={{ backgroundColor: active ? 'var(--postula-blue)' : 'var(--postula-muted)' }}
      >
        {count}
      </span>
    )}
  </button>
)

// ── Confirm modal ─────────────────────────────────────────────────────────────

interface ConfirmModalProps {
  title: string
  body: React.ReactNode
  confirmLabel: string
  confirmStyle?: 'danger' | 'primary'
  isLoading: boolean
  onConfirm: () => void
  onClose: () => void
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  body,
  confirmLabel,
  confirmStyle = 'primary',
  isLoading,
  onConfirm,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
  >
    <div className="absolute inset-0 bg-black/50" onClick={onClose} />
    <div
      className="relative w-full max-w-md rounded-2xl p-6 shadow-xl"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
    >
      <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
        {title}
      </h2>
      <div className="mt-3 text-sm" style={{ color: 'var(--postula-muted)' }}>
        {body}
      </div>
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
          onClick={onConfirm}
          disabled={isLoading}
          className="rounded-xl px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-60"
          style={{
            backgroundColor: confirmStyle === 'danger' ? 'var(--postula-error)' : 'var(--postula-blue)',
          }}
        >
          {isLoading ? 'Procesando…' : confirmLabel}
        </button>
      </div>
    </div>
  </div>
)

// ── CV Request card ───────────────────────────────────────────────────────────

interface CvRequestCardProps {
  request: CandidateCvRequest
  onResponded: (id: string, status: 'accepted' | 'rejected') => void
}

const CvRequestCard: React.FC<CvRequestCardProps> = ({ request, onResponded }) => {
  const navigate = useNavigate()
  const [modal, setModal] = useState<'accept' | 'reject' | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleViewJob = () => {
    void navigate(`/mis-propuestas/vacantes/${request.job.id}`, {
      state: {
        company: request.company,
        jobPreview: request.job,
      },
    })
  }

  const handleRespond = async (status: 'accepted' | 'rejected') => {
    setIsLoading(true)
    const result = await respondCvRequest(request.public_id, status)
    setIsLoading(false)
    setModal(null)

    if (result.ok) {
      onResponded(request.public_id, status)
      toast.success(
        status === 'accepted'
          ? 'CV compartido con la empresa.'
          : 'Solicitud rechazada.',
      )
    } else if (result.error.code === 'ALREADY_RESPONDED') {
      toast.info('Ya respondiste a esta solicitud.')
      onResponded(request.public_id, request.status === 'pending' ? 'rejected' : request.status as 'accepted' | 'rejected')
    } else {
      toast.error(result.error.message || 'Error al procesar la solicitud.')
    }
  }

  const isPending = request.status === 'pending'
  const isAccepted = request.status === 'accepted'
  const isRejected = request.status === 'rejected'

  return (
    <>
      <div
        className="rounded-2xl p-5 transition-opacity"
        style={{
          backgroundColor: 'var(--postula-bg-card)',
          border: '1px solid var(--postula-border)',
          opacity: isRejected ? 0.6 : 1,
        }}
      >
        {/* Header: company logo + info */}
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl overflow-hidden"
            style={{ backgroundColor: 'var(--postula-blue-soft)' }}
          >
            {request.company.logo_url ? (
              <img
                src={request.company.logo_url}
                alt={request.company.name}
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2 className="h-5 w-5" style={{ color: 'var(--postula-blue)' }} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold" style={{ color: 'var(--postula-text)' }}>
              {request.company.name}
            </p>
            {request.company.industry && (
              <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>
                {request.company.industry}
              </p>
            )}
          </div>
          <span
            className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
          >
            {pct(request.compatibility_score)} match
          </span>
        </div>

        {/* Job info */}
        <div className="mt-3">
          <p className="text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
            {request.job.title}
          </p>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--postula-muted)' }}>
            {request.job.modality}
            {request.job.location ? ` · ${request.job.location}` : ''}
            {' · '}
            {formatDate(request.created_at)}
          </p>
        </div>

        {/* Status / Actions */}
        <div className="mt-4">
          {isPending && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => void handleViewJob()}
                disabled={isLoading}
                className="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50"
                style={{ backgroundColor: 'var(--postula-border)', color: 'var(--postula-text)' }}
              >
                Ver vacante
              </button>
              <button
                onClick={() => setModal('reject')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors hover:bg-red-50"
                style={{ color: '#991B1B' }}
              >
                Rechazar
              </button>
              <button
                onClick={() => setModal('accept')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium text-white transition-colors"
                style={{ backgroundColor: 'var(--postula-jade)' }}
              >
                Aceptar y compartir mi CV
              </button>
            </div>
          )}

          {isAccepted && (
            <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--postula-jade)' }}>
              <CheckCircle className="h-4 w-4 shrink-0" />
              CV compartido — esperando respuesta de la empresa
            </div>
          )}

          {isRejected && (
            <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
              <XCircle className="h-4 w-4 shrink-0" />
              Solicitud rechazada
            </div>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {modal === 'reject' && (
        <ConfirmModal
          title="Rechazar solicitud de CV"
          body="¿Rechazar esta solicitud? La empresa será notificada."
          confirmLabel="Rechazar"
          confirmStyle="danger"
          isLoading={isLoading}
          onConfirm={() => void handleRespond('rejected')}
          onClose={() => setModal(null)}
        />
      )}

      {/* Accept modal */}
      {modal === 'accept' && (
        <ConfirmModal
          title="Compartir tu CV"
          body={
            <>
              ¿Compartir tu CV con{' '}
              <strong style={{ color: 'var(--postula-text)' }}>{request.company.name}</strong>?{' '}
              Solo podrán ver tu CV — tus datos de contacto permanecen privados hasta que aceptes
              una entrevista.
            </>
          }
          confirmLabel="Sí, compartir mi CV"
          isLoading={isLoading}
          onConfirm={() => void handleRespond('accepted')}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}

// ── Interview Proposal card ───────────────────────────────────────────────────

interface InterviewProposalCardProps {
  proposal: InterviewProposal
  onResponded: (id: string, status: 'accepted' | 'rejected') => void
  onOutcomeSet: (id: string, proposal: InterviewProposal) => void
}

const InterviewProposalCard: React.FC<InterviewProposalCardProps> = ({
  proposal,
  onResponded,
  onOutcomeSet,
}) => {
  const [modal, setModal] = useState<'accept' | 'reject' | 'complete' | 'no-show' | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedSlots, setSelectedSlots] = useState<string[]>([])
  const [customSlots, setCustomSlots] = useState<string[]>([''])
  // Slots section collapsed by default
  const [slotsOpen, setSlotsOpen] = useState(false)

  const handleRespond = async (status: 'accepted' | 'rejected') => {
    setIsLoading(true)
    const slots =
      status === 'accepted'
        ? [
            ...selectedSlots,
            ...customSlots.filter(Boolean).map((s) => new Date(s).toISOString()),
          ]
        : undefined

    const result = await respondInterviewProposal(proposal.public_id, status, slots?.length ? slots : undefined)
    setIsLoading(false)
    setModal(null)

    if (result.ok) {
      onResponded(proposal.public_id, status)
      toast.success(
        status === 'accepted'
          ? 'Disponibilidad enviada a la empresa.'
          : 'Propuesta rechazada.',
      )
    } else if (result.error.code === 'ALREADY_RESPONDED') {
      toast.info('Ya respondiste a esta propuesta.')
      onResponded(proposal.public_id, 'rejected')
    } else {
      toast.error(result.error.message || 'Error al procesar la propuesta.')
    }
  }

  const handleSetOutcome = async (outcome: 'completed' | 'company_no_show') => {
    setIsLoading(true)
    const result = await setCandidateInterviewOutcome(proposal.public_id, outcome)
    setIsLoading(false)
    setModal(null)

    if (result.ok) {
      onOutcomeSet(proposal.public_id, result.data)
      toast.success(
        outcome === 'completed'
          ? 'Entrevista marcada como completada.'
          : 'Reporte de inasistencia enviado.'
      )
    } else {
      toast.error(result.error.message || 'Error al guardar el resultado.')
    }
  }

  const toggleSlot = (slot: string) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
    )
  }

  const isPending = proposal.status === 'pending'
  const isAccepted = proposal.status === 'accepted' || proposal.status === 'confirmed'
  const isRejected = proposal.status === 'rejected'
  const isCompleted = !!proposal.candidate_outcome || !!proposal.company_outcome
  const isConfirmed = !!proposal.confirmed_slot

  const companyName = proposal.company?.name ?? 'la empresa'

  return (
    <>
      <div
        className="rounded-2xl p-5 transition-opacity"
        style={{
          backgroundColor: 'var(--postula-bg-card)',
          border: '1px solid var(--postula-border)',
          opacity: isRejected ? 0.6 : 1,
        }}
      >
        {/* Header */}
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl overflow-hidden"
            style={{ backgroundColor: 'var(--postula-blue-soft)' }}
          >
            {proposal.company?.logo_url ? (
              <img
                src={proposal.company.logo_url}
                alt={companyName}
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2 className="h-5 w-5" style={{ color: 'var(--postula-blue)' }} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold" style={{ color: 'var(--postula-text)' }}>
              {companyName}
            </p>
            {proposal.company?.industry && (
              <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>
                {proposal.company.industry}
              </p>
            )}
          </div>
          <CalendarClock className="h-5 w-5 shrink-0" style={{ color: 'var(--postula-blue)' }} />
        </div>

        {proposal.job && (
          <p className="mt-3 text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
            {proposal.job.title}
          </p>
        )}

        {/* ── Slots section ── */}
        {isConfirmed ? (
          /* When confirmed: show only the confirmed-slot badge */
          <div
            className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium"
            style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}
          >
            <CheckCircle className="h-4 w-4 shrink-0" />
            Entrevista confirmada: {formatDateTime(proposal.confirmed_slot!)}
          </div>
        ) : (
          /* When not confirmed: collapsible proposed slots */
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setSlotsOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors"
              style={{
                backgroundColor: 'var(--postula-bg)',
                border: '1px solid var(--postula-border)',
                color: 'var(--postula-muted)',
              }}
            >
              <span className="uppercase tracking-wide">
                Horarios propuestos ({proposal.proposed_slots.length})
              </span>
              <ChevronDown
                size={14}
                className="transition-transform duration-200"
                style={{ transform: slotsOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>

            {slotsOpen && (
              <div className="mt-2 space-y-1.5">
                {proposal.proposed_slots.slice(0, 3).map((slot) => (
                  <div
                    key={slot}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm"
                    style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--postula-blue)' }} />
                    <span style={{ color: 'var(--postula-text)' }}>{formatDateTime(slot)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Actions (always visible) ── */}
        <div className="mt-4">
          {isPending && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setModal('reject')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors hover:bg-red-50"
                style={{ color: '#991B1B' }}
              >
                Rechazar entrevista
              </button>
              <button
                onClick={() => setModal('accept')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium text-white transition-colors"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                Aceptar y enviar disponibilidad
              </button>
            </div>
          )}

          {isAccepted && !isConfirmed && !isCompleted && (
            <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--postula-jade)' }}>
              <CheckCircle className="h-4 w-4 shrink-0" />
              Disponibilidad enviada — esperando confirmación de la empresa
            </div>
          )}

          {isRejected && (
            <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
              <XCircle className="h-4 w-4 shrink-0" />
              Propuesta rechazada
            </div>
          )}

          {isConfirmed && !isCompleted && (
            <div
              className="mt-4 flex flex-wrap gap-2 pt-4"
              style={{ borderTop: '1px solid var(--postula-border)' }}
            >
              <button
                onClick={() => setModal('complete')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium text-white transition-colors"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                Entrevista completada
              </button>
              <button
                onClick={() => setModal('no-show')}
                className="rounded-xl px-3 py-1.5 text-sm font-medium transition-colors hover:bg-black/5"
                style={{ color: 'var(--postula-text)', border: '1px solid var(--postula-border)' }}
              >
                Reportar inasistencia
              </button>
            </div>
          )}

          {isCompleted && (
            <div
              className="mt-4 flex flex-col gap-1 border-t pt-4 text-sm"
              style={{ borderColor: 'var(--postula-border)' }}
            >
              <span className="font-medium" style={{ color: 'var(--postula-text)' }}>
                Entrevista finalizada.
              </span>
              <span style={{ color: 'var(--postula-muted)' }}>
                {proposal.candidate_outcome === 'completed' || proposal.company_outcome === 'completed'
                  ? 'Entrevista marcada como completada.'
                  : proposal.candidate_outcome === 'company_no_show'
                  ? 'Reportaste que la empresa no asistió.'
                  : proposal.company_outcome === 'candidate_absent'
                  ? 'La empresa reportó tu inasistencia.'
                  : 'Resultado registrado.'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {modal === 'reject' && (
        <ConfirmModal
          title="Rechazar propuesta de entrevista"
          body="¿Rechazar esta propuesta? La empresa será notificada."
          confirmLabel="Rechazar"
          confirmStyle="danger"
          isLoading={isLoading}
          onConfirm={() => void handleRespond('rejected')}
          onClose={() => setModal(null)}
        />
      )}

      {/* Accept modal — inline slot selection */}
      {modal === 'accept' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="absolute inset-0 bg-black/50" onClick={() => setModal(null)} />
          <div
            className="relative w-full max-w-md rounded-2xl p-6 shadow-xl"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          >
            <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
              Confirmar disponibilidad
            </h2>
            <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
              Selecciona los horarios que te funcionan para la entrevista con{' '}
              <strong style={{ color: 'var(--postula-text)' }}>{companyName}</strong>.
            </p>

            {/* Slot checkboxes */}
            <div className="mt-4 space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                Horarios propuestos
              </p>
              {proposal.proposed_slots.slice(0, 3).map((slot) => (
                <label
                  key={slot}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 transition-colors"
                  style={{
                    backgroundColor: selectedSlots.includes(slot)
                      ? 'var(--postula-blue-soft)'
                      : 'var(--postula-bg)',
                    border: `1px solid ${selectedSlots.includes(slot) ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedSlots.includes(slot)}
                    onChange={() => toggleSlot(slot)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <span className="text-sm" style={{ color: 'var(--postula-text)' }}>
                    {formatDateTime(slot)}
                  </span>
                </label>
              ))}
            </div>

            {/* Custom date slots */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
                  Horarios alternativos (opcional)
                </span>
                {customSlots.length < 3 && (
                  <button
                    type="button"
                    onClick={() => setCustomSlots((p) => [...p, ''])}
                    className="text-xs font-medium"
                    style={{ color: 'var(--postula-blue)' }}
                  >
                    + Agregar
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {customSlots.map((val, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="datetime-local"
                      value={val}
                      onChange={(e) => {
                        const next = [...customSlots]
                        next[i] = e.target.value
                        setCustomSlots(next)
                      }}
                      className="public-input flex-1 text-sm"
                    />
                    {customSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCustomSlots((p) => p.filter((_, j) => j !== i))}
                        className="text-xs"
                        style={{ color: 'var(--postula-muted)' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setModal(null)}
                disabled={isLoading}
                className="rounded-xl px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5"
                style={{ color: 'var(--postula-muted)' }}
              >
                Cancelar
              </button>
              <button
                onClick={() => void handleRespond('accepted')}
                disabled={isLoading || (selectedSlots.length === 0 && !customSlots.some(Boolean))}
                className="rounded-xl px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                {isLoading ? 'Enviando…' : 'Enviar disponibilidad'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Outcome modals */}
      {modal === 'complete' && (
        <ConfirmModal
          title="Marcar entrevista completada"
          body="¿Confirmas que ya tuviste la entrevista con esta empresa?"
          confirmLabel="Sí, completada"
          isLoading={isLoading}
          onConfirm={() => void handleSetOutcome('completed')}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'no-show' && (
        <ConfirmModal
          title="Reportar inasistencia"
          body="¿Confirmas que la empresa no se presentó a la entrevista? Esto generará un reporte interno."
          confirmLabel="Reportar inasistencia"
          confirmStyle="danger"
          isLoading={isLoading}
          onConfirm={() => void handleSetOutcome('company_no_show')}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

const CardSkeleton: React.FC = () => (
  <div
    className="animate-pulse rounded-2xl p-5"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
  >
    <div className="flex items-start gap-3">
      <div className="h-10 w-10 rounded-xl" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-1/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="h-3 w-1/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      </div>
    </div>
    <div className="mt-3 space-y-2">
      <div className="h-3 w-2/5 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="h-3 w-1/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
    </div>
  </div>
)

// ── Page ──────────────────────────────────────────────────────────────────────

type Tab = 'cv' | 'interviews'

const MyProposalsPage: React.FC = () => {
  const [cvRequests, setCvRequests] = useState<CandidateCvRequest[]>([])
  const [proposals, setProposals] = useState<InterviewProposal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('cv')
  const [cvPage, setCvPage] = useState(0)

  useEffect(() => {
    Promise.all([getCvRequests(), getInterviewProposals()]).then(([cvResult, propResult]) => {
      if (cvResult.ok) setCvRequests(cvResult.data.filter(r => r.status !== 'rejected'))
      if (propResult.ok) setProposals(propResult.data.filter(p => p.status !== 'rejected'))
      setIsLoading(false)
    })
  }, [])

  const handleCvResponded = (id: string, status: 'accepted' | 'rejected') => {
    setCvRequests((prev) =>
      prev.map((r) => (r.public_id === id ? { ...r, status } : r)),
    )
  }

  const handleProposalResponded = (id: string, status: 'accepted' | 'rejected') => {
    setProposals((prev) =>
      prev.map((p) => (p.public_id === id ? { ...p, status } : p)),
    )
  }

  const handleOutcomeSet = (id: string, updatedProposal: InterviewProposal) => {
    setProposals((prev) =>
      prev.map((p) => (p.public_id === id ? updatedProposal : p)),
    )
  }

  const pendingCvRequests = cvRequests.filter((r) => r.status === 'pending')
  const acceptedCvRequests = cvRequests.filter((r) => r.status === 'accepted')
  const pendingProposals = proposals.filter((p) => p.status === 'pending')
  const acceptedProposals = proposals.filter((p) => p.status === 'accepted' || p.status === 'confirmed')

  // CV pagination: pending first, then accepted; 3 per page
  const CV_PAGE_SIZE = 3
  const allCvRequests = [...pendingCvRequests, ...acceptedCvRequests]
  const totalCvPages = Math.ceil(allCvRequests.length / CV_PAGE_SIZE)
  const pagedCvRequests = allCvRequests.slice(cvPage * CV_PAGE_SIZE, (cvPage + 1) * CV_PAGE_SIZE)

  const cvCount = pendingCvRequests.length
  const interviewCount = pendingProposals.length

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab)
    if (tab === 'cv') setCvPage(0)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
          Mis propuestas
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--postula-muted)' }}>
          {isLoading
            ? 'Cargando…'
            : cvCount + interviewCount > 0
              ? `Tienes ${cvCount + interviewCount} solicitud${cvCount + interviewCount > 1 ? 'es' : ''} pendiente${cvCount + interviewCount > 1 ? 's' : ''}`
              : 'No tienes solicitudes pendientes por ahora'}
        </p>
      </div>

      {/* ── Tabs ── */}
      <div
        className="mb-6 flex border-b"
        style={{ borderColor: 'var(--postula-border)' }}
      >
        <TabButton
          label="Solicitudes de CV"
          count={cvCount}
          active={activeTab === 'cv'}
          onClick={() => handleTabChange('cv')}
        />
        <TabButton
          label="Propuestas de entrevista"
          count={interviewCount}
          active={activeTab === 'interviews'}
          onClick={() => handleTabChange('interviews')}
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <>
          {/* ── Tab: CV Requests ── */}
          {activeTab === 'cv' && (
            <section aria-label="Solicitudes de CV">
              {allCvRequests.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                  No tienes solicitudes de CV por ahora.
                </p>
              ) : (
                <>
                  <div className="space-y-4">
                    {pagedCvRequests.map((r) => (
                      <CvRequestCard key={r.public_id} request={r} onResponded={handleCvResponded} />
                    ))}
                  </div>

                  {/* Pagination */}
                  {totalCvPages > 1 && (
                    <div className="mt-6 flex items-center justify-between">
                      <button
                        onClick={() => setCvPage((p) => Math.max(0, p - 1))}
                        disabled={cvPage === 0}
                        className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40"
                        style={{
                          border: '1px solid var(--postula-border)',
                          color: 'var(--postula-text)',
                          backgroundColor: 'var(--postula-bg-card)',
                        }}
                      >
                        ← Anterior
                      </button>

                      <span className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                        Página {cvPage + 1} de {totalCvPages}
                      </span>

                      <button
                        onClick={() => setCvPage((p) => Math.min(totalCvPages - 1, p + 1))}
                        disabled={cvPage === totalCvPages - 1}
                        className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors disabled:opacity-40"
                        style={{
                          border: '1px solid var(--postula-border)',
                          color: 'var(--postula-text)',
                          backgroundColor: 'var(--postula-bg-card)',
                        }}
                      >
                        Siguiente →
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* ── Tab: Interview Proposals ── */}
          {activeTab === 'interviews' && (
            <section aria-label="Propuestas de entrevista">
              {pendingProposals.length === 0 && acceptedProposals.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                  No tienes propuestas de entrevista por ahora.
                </p>
              ) : (
                <div className="space-y-4">
                  {pendingProposals.map((p) => (
                    <InterviewProposalCard
                      key={p.public_id}
                      proposal={p}
                      onResponded={handleProposalResponded}
                      onOutcomeSet={handleOutcomeSet}
                    />
                  ))}
                  {acceptedProposals.map((p) => (
                    <InterviewProposalCard
                      key={p.public_id}
                      proposal={p}
                      onResponded={handleProposalResponded}
                      onOutcomeSet={handleOutcomeSet}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}

export default MyProposalsPage
