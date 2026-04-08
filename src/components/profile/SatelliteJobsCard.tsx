// src/components/profile/SatelliteJobsCard.tsx

import React, { useState, useEffect } from 'react'
import { Compass, Sparkles, AlertTriangle, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'

import { generateSatelliteJobs } from '@/lib/api/careerApi'
import type { SatelliteJob } from '@/lib/api/types'

interface Props {
  initialJobs: SatelliteJob[] | null
  isStale: boolean
}

const SatelliteJobsCard: React.FC<Props> = ({ initialJobs, isStale }) => {
  const [jobs, setJobs] = useState<SatelliteJob[] | null>(initialJobs)
  const [stale, setStale] = useState(isStale)
  const [isGenerating, setIsGenerating] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  // Sync with async-loaded props (profile/careerCache may arrive after first render)
  useEffect(() => {
    if (initialJobs && initialJobs.length > 0) setJobs(initialJobs)
  }, [initialJobs])

  useEffect(() => {
    setStale(isStale)
  }, [isStale])

  const toggleExpanded = (idx: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })

  const handleGenerate = async () => {
    setConfirmOpen(false)
    setIsGenerating(true)
    const result = await generateSatelliteJobs()
    setIsGenerating(false)
    if (result.ok) {
      setJobs(result.data.satellite_jobs)
      setStale(false)
      setExpanded(new Set())
    } else {
      toast.error(result.error.message)
    }
  }

  return (
    <>
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 space-y-4"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          >
            <h3 className="text-base font-semibold" style={{ color: 'var(--postula-text)' }}>
              {jobs ? 'Generar de nuevo' : 'Generar puestos alternativos'}
            </h3>
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
              {jobs
                ? 'Se generarán 6 nuevas sugerencias basadas en tu CV actualizado.'
                : 'La IA analizará tu CV y perfil para sugerir puestos que podrías considerar.'}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
                style={{ border: '1px solid var(--postula-border)', color: 'var(--postula-text)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                className="flex-1 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-80"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                {jobs ? 'Generar de nuevo' : 'Generar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <div className="flex items-start gap-4">
          <div
            className="shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue)' }}
          >
            <Compass size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
              Puestos que podrías considerar
            </h2>
            <p className="mt-1 text-sm leading-6" style={{ color: 'var(--postula-muted)' }}>
              Roles adyacentes o alternativos que encajan con tus habilidades actuales, según tu CV.
            </p>
          </div>
        </div>

        {stale && (
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2"
            style={{ backgroundColor: 'var(--postula-warn-bg)', border: '1px solid var(--postula-warn-border)' }}
          >
            <AlertTriangle size={14} style={{ color: 'var(--postula-warn-text)' }} />
            <p className="text-xs" style={{ color: 'var(--postula-warn-text)' }}>
              Tu CV ha cambiado. Regenera para obtener sugerencias actualizadas.
            </p>
          </div>
        )}

        {/* Jobs list — collapsible items */}
        {jobs && jobs.length > 0 ? (
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
            {jobs.map((job, idx) => {
              const open = expanded.has(idx)
              return (
                <li key={idx} style={{ border: '1px solid var(--postula-border)', borderRadius: '0.75rem', overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => toggleExpanded(idx)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:opacity-80"
                    style={{ backgroundColor: 'var(--postula-bg)' }}
                  >
                    <span className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
                      {job.title}
                    </span>
                    <ChevronDown
                      size={15}
                      className="shrink-0 transition-transform duration-200"
                      style={{
                        color: 'var(--postula-muted)',
                        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    />
                  </button>
                  {open && (
                    <div
                      className="px-4 pb-3 pt-2 text-xs leading-relaxed"
                      style={{
                        color: 'var(--postula-muted)',
                        borderTop: '1px solid var(--postula-border)',
                        backgroundColor: 'var(--postula-bg)',
                      }}
                    >
                      {job.reasoning}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          !isGenerating && (
            <div
              className="rounded-xl p-4 text-center"
              style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}
            >
              <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                Aún no generaste puestos alternativos. Necesitas tener un CV cargado.
              </p>
            </div>
          )
        )}

        {isGenerating && (
          <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
            <Sparkles size={14} className="animate-pulse" />
            Generando sugerencias...
          </div>
        )}

        {/* Generate button */}
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-80 disabled:opacity-50"
          style={{ backgroundColor: 'var(--postula-blue)' }}
        >
          <Sparkles size={14} />
          {isGenerating ? 'Generando...' : jobs ? 'Regenerar' : 'Generar puestos alternativos'}
        </button>
      </div>
    </>
  )
}

export default SatelliteJobsCard
