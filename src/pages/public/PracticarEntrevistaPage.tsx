// src/pages/public/PracticarEntrevistaPage.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Award,
  ChevronRight,
  Globe,
  Languages,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  Send,
  Square,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'

import {
  createInterviewSimulation,
  getInterviewSimulation,
  listInterviewSimulations,
  submitSimulationAnswer,
  transcribeSimulationAnswer,
} from '@/lib/api/interviewSimulationsApi'
import { useJoberto } from '@/context/JobertoContext'
import type {
  InterviewSimulation,
  InterviewSimulationLanguageMode,
} from '@/lib/api/types'

// ── Helpers ───────────────────────────────────────────────────────────────────

const MODE_META: Record<
  InterviewSimulationLanguageMode,
  { label: string; sublabel: string; icon: React.ReactNode; questions: string }
> = {
  es: {
    label: 'Español',
    sublabel: 'Entrevista completa en español',
    icon: <MessageSquare size={28} />,
    questions: '15 preguntas',
  },
  en: {
    label: 'English',
    sublabel: 'Full interview in English',
    icon: <Globe size={28} />,
    questions: '15 questions',
  },
  mixed: {
    label: 'Mixta',
    sublabel: '8 en español · 7 en inglés',
    icon: <Languages size={28} />,
    questions: '15 preguntas',
  },
}

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--postula-jade)'
  if (score >= 60) return '#F59E0B'
  return 'var(--postula-error)'
}

function scoreLabel(score: number): string {
  if (score >= 80) return 'Excelente'
  if (score >= 60) return 'Bien'
  if (score >= 40) return 'Regular'
  return 'A mejorar'
}

// ── Sub-components ────────────────────────────────────────────────────────────

// Circular score ring
const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
  const r = 34
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ
  const color = scoreColor(score)
  return (
    <div className="relative flex items-center justify-center" style={{ width: 88, height: 88 }}>
      <svg width="88" height="88" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="44" cy="44" r={r} fill="none" strokeWidth="6" stroke="var(--postula-border)" />
        <circle
          cx="44" cy="44" r={r} fill="none" strokeWidth="6"
          stroke={color}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-xl font-black" style={{ color }}>{score}</span>
        <span className="text-[9px] font-bold uppercase" style={{ color: 'var(--postula-muted)' }}>/ 100</span>
      </div>
    </div>
  )
}

// Confirm dialog for replace
const ReplaceConfirmModal: React.FC<{
  mode: InterviewSimulationLanguageMode
  onConfirm: () => void
  onCancel: () => void
  isLoading: boolean
}> = ({ mode, onConfirm, onCancel, isLoading }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/50" onClick={onCancel} />
    <div
      className="relative w-full max-w-md rounded-2xl p-6 shadow-xl"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
    >
      <h2 className="text-lg font-bold" style={{ color: 'var(--postula-text)' }}>
        ¿Repetir entrevista?
      </h2>
      <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
        Se borrarán tus respuestas y diagnóstico anterior de la entrevista en{' '}
        <strong style={{ color: 'var(--postula-text)' }}>{MODE_META[mode].label}</strong> y se
        reemplazarán por el nuevo intento.
      </p>
      <div className="mt-5 flex justify-end gap-3">
        <button
          onClick={onCancel}
          disabled={isLoading}
          className="rounded-xl px-4 py-2 text-sm font-medium transition-colors hover:bg-black/5"
          style={{ color: 'var(--postula-muted)' }}
        >
          Cancelar
        </button>
        <button
          onClick={onConfirm}
          disabled={isLoading}
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition-colors disabled:opacity-60"
          style={{ backgroundColor: 'var(--postula-blue)' }}
        >
          {isLoading && <Loader2 size={14} className="animate-spin" />}
          Sí, repetir
        </button>
      </div>
    </div>
  </div>
)

// ── Diagnosis view ────────────────────────────────────────────────────────────

const DiagnosisView: React.FC<{
  sim: InterviewSimulation
  onRepeat: () => void
}> = ({ sim, onRepeat }) => {
  const score = sim.overall_score ?? 0

  return (
    <div className="space-y-6">
      {/* Score banner */}
      <div
        className="flex flex-col items-center gap-4 rounded-3xl p-8 sm:flex-row sm:gap-8"
        style={{
          background: 'linear-gradient(135deg, var(--postula-blue) 0%, #1A56DB 100%)',
        }}
      >
        <ScoreRing score={score} />
        <div className="text-center sm:text-left">
          <p className="text-xs font-bold uppercase tracking-widest text-white/70">Puntaje final</p>
          <p className="mt-1 text-3xl font-black text-white">{scoreLabel(score)}</p>
          {sim.feedback_summary && (
            <p className="mt-2 max-w-sm text-sm text-white/80 leading-relaxed">
              {sim.feedback_summary}
            </p>
          )}
        </div>
      </div>

      {/* Category scores */}
      {sim.category_scores && Object.keys(sim.category_scores).length > 0 && (
        <div
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
        >
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
            Categorías
          </h3>
          <div className="space-y-3">
            {Object.entries(sim.category_scores).map(([cat, val]) => {
              const v = val ?? 0
              return (
                <div key={cat}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium capitalize" style={{ color: 'var(--postula-text)' }}>
                      {cat.replace(/_/g, ' ')}
                    </span>
                    <span className="font-bold" style={{ color: scoreColor(v) }}>{v}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--postula-border)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${v}%`, backgroundColor: scoreColor(v) }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Strengths + Areas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sim.strengths.length > 0 && (
          <div
            className="rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
          >
            <h3
              className="mb-3 flex items-center gap-2 text-sm font-bold"
              style={{ color: 'var(--postula-jade)' }}
            >
              <Award size={16} /> Fortalezas
            </h3>
            <ul className="space-y-1.5">
              {sim.strengths.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--postula-text)' }}>
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: 'var(--postula-jade)' }} />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}

        {sim.improvement_areas.length > 0 && (
          <div
            className="rounded-2xl border p-5"
            style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
          >
            <h3
              className="mb-3 flex items-center gap-2 text-sm font-bold"
              style={{ color: '#F59E0B' }}
            >
              <TrendingUp size={16} /> Áreas de mejora
            </h3>
            <ul className="space-y-1.5">
              {sim.improvement_areas.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--postula-text)' }}>
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: '#F59E0B' }} />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Answer rewrites */}
      {sim.answer_rewrites.length > 0 && (
        <div
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
        >
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
            Cómo mejorar tus respuestas
          </h3>
          <div className="space-y-5">
            {sim.answer_rewrites.map((rw, i) => {
              const question = rw['question'] as string | undefined
              const original = rw['original'] as string | undefined
              const improved = rw['improved'] as string | undefined
              const tip = rw['tip'] as string | undefined
              return (
                <div key={i} className="border-l-2 pl-4" style={{ borderColor: 'var(--postula-blue)' }}>
                  {question && (
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                      P{i + 1}: {question}
                    </p>
                  )}
                  {original && (
                    <div className="mb-2 rounded-lg p-3 text-sm" style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-muted)' }}>
                      <span className="font-semibold">Tu respuesta: </span>{original}
                    </div>
                  )}
                  {improved && (
                    <div className="rounded-lg p-3 text-sm" style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}>
                      <span className="font-semibold">Versión mejorada: </span>{improved}
                    </div>
                  )}
                  {tip && (
                    <p className="mt-2 text-xs italic" style={{ color: 'var(--postula-muted)' }}>{tip}</p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Language feedback */}
      {sim.language_feedback.length > 0 && (
        <div
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
        >
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
            Feedback de inglés
          </h3>
          <div className="space-y-3">
            {sim.language_feedback.map((lf, i) => {
              const note = (lf['note'] ?? lf['feedback'] ?? JSON.stringify(lf)) as string
              return (
                <p key={i} className="text-sm" style={{ color: 'var(--postula-text)' }}>
                  {note}
                </p>
              )
            })}
          </div>
        </div>
      )}

      {/* Next steps */}
      {sim.next_practice_steps.length > 0 && (
        <div
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
        >
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
            Próximos pasos de práctica
          </h3>
          <ol className="space-y-2">
            {sim.next_practice_steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-sm" style={{ color: 'var(--postula-text)' }}>
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white"
                  style={{ backgroundColor: 'var(--postula-blue)' }}
                >
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Repeat button */}
      <div className="flex justify-center pb-4">
        <button
          onClick={onRepeat}
          className="flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition-opacity hover:opacity-80"
          style={{ border: '2px solid var(--postula-border)', color: 'var(--postula-text)' }}
        >
          <RefreshCw size={15} />
          Repetir entrevista
        </button>
      </div>
    </div>
  )
}

// ── Audio recording hook ──────────────────────────────────────────────────────

type RecordingState = 'idle' | 'recording' | 'transcribing'

function useAudioRecorder(onTranscript: (text: string) => void, simId: string) {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle')
  const [micError, setMicError] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const start = useCallback(async () => {
    setMicError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const mr = new MediaRecorder(stream)
      mediaRecorderRef.current = mr

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        streamRef.current = null

        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        const type = blob.type || 'audio/webm'
        const file = new File([blob], 'answer.webm', { type })

        if (file.size > 10 * 1024 * 1024) {
          setMicError('El audio es demasiado largo. Graba una respuesta más corta.')
          setRecordingState('idle')
          return
        }

        setRecordingState('transcribing')
        transcribeSimulationAnswer(simId, file).then((result) => {
          setRecordingState('idle')
          if (result.ok) {
            onTranscript(result.data.transcript)
          } else if (result.error?.code === 'TRANSCRIPTION_FAILED') {
            setMicError('No pudimos transcribir el audio. Intenta grabarlo otra vez o escribe tu respuesta.')
          } else {
            setMicError(result.error?.message ?? 'Error al transcribir el audio.')
          }
        })
      }

      mr.start()
      setRecordingState('recording')
    } catch (err) {
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
      setMicError(
        isDenied
          ? 'Permiso de micrófono denegado. Activa el micrófono en la configuración del navegador o escribe tu respuesta.'
          : 'No se pudo acceder al micrófono. Escribe tu respuesta.',
      )
      setRecordingState('idle')
    }
  }, [simId, onTranscript])

  const stop = useCallback(() => {
    mediaRecorderRef.current?.stop()
  }, [])

  return { recordingState, micError, clearMicError: () => setMicError(null), start, stop }
}

// ── Interview session view ────────────────────────────────────────────────────

const InterviewSession: React.FC<{
  sim: InterviewSimulation
  onUpdate: (updated: InterviewSimulation) => void
  onBack: () => void
}> = ({ sim, onUpdate, onBack }) => {
  const [answer, setAnswer] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [retryGenFailed, setRetryGenFailed] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { showLoader, hideLoader } = useJoberto()

  const handleTranscript = useCallback((text: string) => {
    setAnswer((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text))
    setTimeout(() => textareaRef.current?.focus(), 50)
  }, [])

  const { recordingState, micError, clearMicError, start, stop } =
    useAudioRecorder(handleTranscript, sim.id)
    
  const isTranscribing = recordingState === 'transcribing'
  const isRecording = recordingState === 'recording'
  
  useEffect(() => {
    if (isTranscribing) {
      showLoader('Transcribiendo audio...')
    } else if (isSending) {
      showLoader('Evaluando respuesta...')
    } else {
      hideLoader()
    }
  }, [isTranscribing, isSending, showLoader, hideLoader])

  const q = sim.current_question
  const progress = sim.total_questions > 0
    ? Math.round((sim.current_question_index / sim.total_questions) * 100)
    : 0

  const handleSubmit = async () => {
    if (!answer.trim()) return
    setIsSending(true)
    setRetryGenFailed(false)
    const result = await submitSimulationAnswer(sim.id, answer.trim())
    setIsSending(false)

    if (result.ok) {
      setAnswer('')
      onUpdate(result.data)
      textareaRef.current?.focus()
    } else if (result.error?.code === 'GENERATION_FAILED') {
      setRetryGenFailed(true)
      toast.error('El diagnóstico IA falló. Puedes reintentar.')
    } else if (result.error?.code === 'INTERVIEW_SIMULATION_COMPLETED') {
      const fresh = await getInterviewSimulation(sim.id)
      if (fresh.ok) onUpdate(fresh.data)
    } else {
      toast.error(result.error?.message ?? 'Error al enviar la respuesta.')
    }
  }

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      void handleSubmit()
    }
  }

  const micBusy = isRecording || isTranscribing

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Back + header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          disabled={micBusy || isSending}
          className="text-sm font-medium transition-opacity hover:opacity-70 disabled:opacity-40"
          style={{ color: 'var(--postula-muted)' }}
        >
          ← Volver
        </button>
        <span style={{ color: 'var(--postula-border)' }}>·</span>
        <span className="text-sm font-bold" style={{ color: 'var(--postula-text)' }}>
          Entrevista {MODE_META[sim.language_mode].label}
        </span>
      </div>

      {/* Progress */}
      <div>
        <div className="mb-1 flex justify-between text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
          <span>Pregunta {sim.current_question_index + 1} de {sim.total_questions}</span>
          <span>{progress}% completado</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--postula-border)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progress}%`, backgroundColor: 'var(--postula-blue)' }}
          />
        </div>
      </div>

      {/* Question card */}
      {q && (
        <div
          className="rounded-2xl border p-6"
          style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
        >
          {q.question_language === 'en' && (
            <span
              className="mb-3 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
              style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
            >
              English question
            </span>
          )}
          <p className="text-lg font-semibold leading-relaxed" style={{ color: 'var(--postula-text)' }}>
            {q.question_text}
          </p>
        </div>
      )}

      {/* Answer area */}
      <div>
        {/* Transcribing overlay status */}
        {isTranscribing && (
          <div
            className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
          >
            <Loader2 size={14} className="animate-spin" />
            Transcribiendo audio…
          </div>
        )}

        {/* Recording indicator */}
        {isRecording && (
          <div
            className="mb-2 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium"
            style={{ backgroundColor: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }}
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
            Grabando… Presiona el botón rojo para detener.
          </div>
        )}

        <div className="relative">
          <textarea
            ref={textareaRef}
            rows={6}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={handleKey}
            disabled={isSending || micBusy}
            placeholder={
              isTranscribing
                ? 'Transcribiendo audio…'
                : isRecording
                ? 'Grabando tu respuesta…'
                : 'Escribe tu respuesta o usa el micrófono… (Ctrl+Enter para enviar)'
            }
            className="public-input w-full resize-none pr-14 text-sm"
            autoFocus
          />

          {/* Mic button — floating inside textarea */}
          <button
            type="button"
            title={isRecording ? 'Detener grabación' : 'Grabar respuesta con voz'}
            disabled={isSending || isTranscribing}
            onClick={() => (isRecording ? stop() : void start())}
            className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-xl transition-colors disabled:opacity-40"
            style={{
              backgroundColor: isRecording
                ? '#EF4444'
                : 'var(--postula-blue-soft)',
              color: isRecording ? '#fff' : 'var(--postula-blue-text)',
            }}
          >
            {isRecording ? <Square size={15} fill="currentColor" /> : <Mic size={15} />}
          </button>
        </div>

        {/* Mic error alert */}
        {micError && (
          <div
            className="mt-2 flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm"
            role="alert"
            style={{ backgroundColor: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }}
          >
            <div className="flex items-start gap-2">
              <MicOff size={14} className="mt-0.5 shrink-0" />
              <span>{micError}</span>
            </div>
            <button
              onClick={clearMicError}
              className="ml-2 shrink-0 text-xs font-bold opacity-60 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between">
          <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>
            Responde con detalle — se evaluará contenido, claridad y estructura.
          </p>
          <button
            onClick={() => void handleSubmit()}
            disabled={isSending || micBusy || !answer.trim()}
            className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-opacity disabled:opacity-50"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            {isSending ? (
              <><Loader2 size={14} className="animate-spin" /> Enviando…</>
            ) : (
              <><Send size={14} /> Enviar respuesta</>
            )}
          </button>
        </div>

        {retryGenFailed && (
          <div
            className="mt-4 flex items-center justify-between rounded-xl px-4 py-3 text-sm"
            role="alert"
            style={{ backgroundColor: '#FEF2F2', color: '#991B1B', border: '1px solid #FECACA' }}
          >
            <span>El diagnóstico falló. Puedes reintentar.</span>
            <button
              onClick={() => void handleSubmit()}
              disabled={isSending}
              className="ml-4 text-xs font-bold underline disabled:opacity-50"
            >
              Reintentar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Selector card ─────────────────────────────────────────────────────────────

const ModeCard: React.FC<{
  mode: InterviewSimulationLanguageMode
  sim: InterviewSimulation | undefined
  onStart: (mode: InterviewSimulationLanguageMode) => void
  onContinue: (sim: InterviewSimulation) => void
}> = ({ mode, sim, onStart, onContinue }) => {
  const meta = MODE_META[mode]
  const isCompleted = sim?.status === 'completed'
  const isInProgress = sim?.status === 'in_progress'
  const score = sim?.overall_score ?? null

  const progress = sim
    ? Math.round((sim.current_question_index / (sim.total_questions || 15)) * 100)
    : 0

  return (
    <div
      className="flex flex-col rounded-3xl border p-6 transition-shadow hover:shadow-md"
      style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}
    >
      {/* Icon + labels */}
      <div className="mb-4 flex items-start justify-between">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
        >
          {meta.icon}
        </div>
        {isCompleted && score !== null && (
          <div
            className="rounded-xl px-3 py-1 text-sm font-black"
            style={{ backgroundColor: scoreColor(score) + '22', color: scoreColor(score) }}
          >
            {score} / 100
          </div>
        )}
        {isInProgress && (
          <span
            className="rounded-xl px-3 py-1 text-xs font-bold uppercase tracking-wide"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
          >
            En curso
          </span>
        )}
      </div>

      <h3 className="text-xl font-black" style={{ color: 'var(--postula-text)' }}>
        {meta.label}
      </h3>
      <p className="mt-0.5 text-sm" style={{ color: 'var(--postula-muted)' }}>
        {meta.sublabel}
      </p>
      <p className="mt-1 text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
        {meta.questions}
      </p>

      {/* Progress bar if in progress */}
      {isInProgress && (
        <div className="mt-4">
          <div className="mb-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
            Pregunta {sim!.current_question_index + 1} / {sim!.total_questions}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--postula-border)' }}>
            <div
              className="h-full rounded-full"
              style={{ width: `${progress}%`, backgroundColor: 'var(--postula-blue)' }}
            />
          </div>
        </div>
      )}

      {/* Score label if completed */}
      {isCompleted && (
        <p className="mt-4 text-xs font-medium" style={{ color: scoreColor(score ?? 0) }}>
          {scoreLabel(score ?? 0)}
        </p>
      )}

      <div className="mt-auto pt-6 flex flex-wrap gap-2">
        {!sim && (
          <button
            onClick={() => onStart(mode)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            <Play size={14} /> Iniciar entrevista
          </button>
        )}
        {isInProgress && (
          <button
            onClick={() => onContinue(sim!)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            <ChevronRight size={14} /> Continuar
          </button>
        )}
        {isCompleted && (
          <>
            <button
              onClick={() => onContinue(sim!)}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-opacity hover:opacity-80"
              style={{ border: '1px solid var(--postula-border)', color: 'var(--postula-text)' }}
            >
              Ver diagnóstico
            </button>
            <button
              onClick={() => onStart(mode)}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-bold transition-opacity hover:opacity-80"
              style={{ color: 'var(--postula-muted)' }}
              title="Repetir"
            >
              <RefreshCw size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

type View =
  | { kind: 'selector' }
  | { kind: 'session'; sim: InterviewSimulation }
  | { kind: 'diagnosis'; sim: InterviewSimulation }

const PracticarEntrevistaPage: React.FC = () => {
  const [simulations, setSimulations] = useState<InterviewSimulation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [view, setView] = useState<View>({ kind: 'selector' })
  const [confirmReplace, setConfirmReplace] = useState<InterviewSimulationLanguageMode | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  // Load existing simulations on mount
  useEffect(() => {
    listInterviewSimulations().then((res) => {
      if (res.ok) setSimulations(res.data ?? [])
      setIsLoading(false)
    })
  }, [])

  const simByMode = (mode: InterviewSimulationLanguageMode) =>
    simulations.find((s) => s.language_mode === mode)

  const upsertSim = (updated: InterviewSimulation) =>
    setSimulations((prev) => {
      const idx = prev.findIndex((s) => s.id === updated.id)
      if (idx === -1) return [...prev, updated]
      const next = [...prev]
      next[idx] = updated
      return next
    })

  const doCreate = async (mode: InterviewSimulationLanguageMode, replace: boolean) => {
    setIsCreating(true)
    const result = await createInterviewSimulation({ language_mode: mode, replace })
    setIsCreating(false)

    if (result.ok) {
      upsertSim(result.data)
      setView({ kind: 'session', sim: result.data })
      setConfirmReplace(null)
    } else if (result.error?.code === 'INTERVIEW_SIMULATION_EXISTS') {
      setConfirmReplace(mode)
    } else {
      toast.error(result.error?.message ?? 'Error al crear la entrevista.')
    }
  }

  const handleStart = (mode: InterviewSimulationLanguageMode) => {
    void doCreate(mode, false)
  }

  const handleContinue = (sim: InterviewSimulation) => {
    if (sim.status === 'completed') {
      setView({ kind: 'diagnosis', sim })
    } else {
      setView({ kind: 'session', sim })
    }
  }

  const handleSessionUpdate = (updated: InterviewSimulation) => {
    upsertSim(updated)
    if (updated.status === 'completed') {
      setView({ kind: 'diagnosis', sim: updated })
    } else {
      setView({ kind: 'session', sim: updated })
    }
  }

  const handleRepeat = () => {
    if (view.kind !== 'diagnosis') return
    setView({ kind: 'selector' })
  }

  if (view.kind === 'session') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <InterviewSession
          sim={view.sim}
          onUpdate={handleSessionUpdate}
          onBack={() => setView({ kind: 'selector' })}
        />
      </div>
    )
  }

  if (view.kind === 'diagnosis') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={() => setView({ kind: 'selector' })}
            className="text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: 'var(--postula-muted)' }}
          >
            ← Volver
          </button>
          <span style={{ color: 'var(--postula-border)' }}>·</span>
          <span className="text-sm font-bold" style={{ color: 'var(--postula-text)' }}>
            Diagnóstico — {MODE_META[view.sim.language_mode].label}
          </span>
        </div>
        <DiagnosisView sim={view.sim} onRepeat={handleRepeat} />
      </div>
    )
  }

  // Selector view
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
          Practicar entrevista
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--postula-muted)' }}>
          15 preguntas generadas por IA · Diagnóstico personalizado al finalizar
        </p>
      </div>

      {/* Beta badge */}
      <div
        className="mb-6 flex items-center gap-2 rounded-xl px-4 py-3 text-sm"
        style={{
          backgroundColor: 'var(--postula-blue-soft)',
          color: 'var(--postula-blue-text)',
          border: '1px solid var(--postula-blue-soft)',
        }}
      >
        <span className="font-bold">Beta privada</span>
        <span style={{ color: 'var(--postula-muted)' }}>·</span>
        <span>Acceso gratuito durante el periodo de prueba.</span>
      </div>

      {/* Mode cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {(['es', 'en', 'mixed'] as const).map((m) => (
            <div
              key={m}
              className="animate-pulse rounded-3xl p-6"
              style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)', minHeight: 220 }}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {(['es', 'en', 'mixed'] as const).map((mode) => (
            <ModeCard
              key={mode}
              mode={mode}
              sim={simByMode(mode)}
              onStart={handleStart}
              onContinue={handleContinue}
            />
          ))}
        </div>
      )}

      {/* Replace confirm modal */}
      {confirmReplace && (
        <ReplaceConfirmModal
          mode={confirmReplace}
          isLoading={isCreating}
          onConfirm={() => void doCreate(confirmReplace, true)}
          onCancel={() => setConfirmReplace(null)}
        />
      )}
    </div>
  )
}

export default PracticarEntrevistaPage
