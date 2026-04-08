// src/components/profile/PreferredPositionsCard.tsx

import React, { useState, useEffect } from 'react'
import { Target, Sparkles, AlertTriangle, X, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'

import { updateProfile } from '@/lib/api/candidateProfileApi'
import { generateAspirationsAnalysis } from '@/lib/api/careerApi'
import type { AspirationsAnalysis, AreaToGrowSkill, CareerGrowthResource, CareerPosition, StrengthSkill } from '@/lib/api/types'

interface Props {
  initialPositions: string[] | null
  initialAnalysis: AspirationsAnalysis | null
  isStale: boolean
}

type AnalysisTab = 'compat' | 'strengths' | 'grow' | 'resources'

const TAB_LABELS: Record<AnalysisTab, string> = {
  compat: 'Compatibilidad',
  strengths: 'Fortalezas',
  grow: 'Áreas a Reforzar',
  resources: 'Recursos',
}

function buildSearchUrl(type: string, query: string): string {
  const encoded = encodeURIComponent(query)
  if (type === 'video') return `https://www.youtube.com/results?search_query=${encoded}`
  if (type === 'course') return `https://www.coursera.org/search?query=${encoded}`
  return `https://www.google.com/search?q=${encoded}`
}

// ── Analysis modal ─────────────────────────────────────────────────────────────

interface AnalysisModalProps {
  analysis: AspirationsAnalysis
  onClose: () => void
}

const COVERAGE_STYLE: Record<StrengthSkill['coverage'], { label: string; color: string }> = {
  alta:  { label: 'Cobertura alta',  color: 'var(--postula-jade)' },
  media: { label: 'Cobertura media', color: 'var(--postula-warn-text)' },
  baja:  { label: 'Cobertura baja',  color: 'var(--postula-error-text)' },
}

const StrengthCard: React.FC<{ skill: StrengthSkill }> = ({ skill }) => {
  const cov = COVERAGE_STYLE[skill.coverage] ?? COVERAGE_STYLE.media
  return (
    <li className="rounded-xl p-3 space-y-1.5" style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--postula-jade)' }} />
          <p className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>{skill.skill}</p>
        </div>
        <span className="text-xs font-medium rounded-full px-2 py-0.5 shrink-0"
          style={{ backgroundColor: `color-mix(in srgb, ${cov.color} 12%, transparent)`, color: cov.color }}>
          {cov.label}
        </span>
      </div>
      {skill.why && (
        <p className="text-xs leading-relaxed pl-4" style={{ color: 'var(--postula-muted)' }}>{skill.why}</p>
      )}
    </li>
  )
}

const AreaCard: React.FC<{ skill: AreaToGrowSkill }> = ({ skill }) => (
  <li className="rounded-xl p-3 space-y-1.5" style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--postula-warn-text)' }} />
      <p className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>{skill.skill}</p>
    </div>
    {skill.why_it_matters && (
      <p className="text-xs leading-relaxed pl-4" style={{ color: 'var(--postula-muted)' }}>
        <span className="font-medium" style={{ color: 'var(--postula-warn-text)' }}>Por qué importa: </span>
        {skill.why_it_matters}
      </p>
    )}
    {skill.how_to_improve && (
      <p className="text-xs leading-relaxed pl-4" style={{ color: 'var(--postula-muted)' }}>
        <span className="font-medium" style={{ color: 'var(--postula-jade)' }}>Cómo mejorar: </span>
        {skill.how_to_improve}
      </p>
    )}
  </li>
)

const ResourceCard: React.FC<{ res: CareerGrowthResource }> = ({ res }) => {
  const url = buildSearchUrl(res.type, res.search_query)
  const typeLabel: Record<string, string> = {
    video: 'Video (YouTube)',
    course: 'Curso (Coursera)',
    documentation: 'Documentación',
    book: 'Libro',
    practice: 'Práctica',
    podcast: 'Podcast',
  }
  return (
    <li className="rounded-xl p-3" style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" style={{ color: 'var(--postula-text)' }}>{res.name}</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--postula-muted)' }}>{typeLabel[res.type] ?? res.type}</p>
          {res.why && <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--postula-muted)' }}>{res.why}</p>}
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-opacity hover:opacity-80"
          style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}
        >
          Buscar
          <ExternalLink size={10} />
        </a>
      </div>
    </li>
  )
}

const AnalysisModal: React.FC<AnalysisModalProps> = ({ analysis, onClose }) => {
  const [tab, setTab] = useState<AnalysisTab>('compat')
  const [selectedPosition, setSelectedPosition] = useState<CareerPosition | null>(
    analysis.positions[0] ?? null,
  )

  const tabs: AnalysisTab[] = ['compat', 'strengths', 'grow', 'resources']

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
    >
      <div
        className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl overflow-hidden"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--postula-border)' }}>
          <h2 id="analysis-modal-title" className="text-base font-semibold" style={{ color: 'var(--postula-text)' }}>
            Análisis de compatibilidad
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg transition-colors hover:opacity-70"
            aria-label="Cerrar análisis"
            style={{ color: 'var(--postula-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Position selector Sidebar (if multiple) */}
          {analysis.positions.length > 1 && (
            <div className="w-64 shrink-0 overflow-y-auto border-r py-5 px-4 space-y-2" style={{ borderRightColor: 'var(--postula-border)', backgroundColor: 'color-mix(in srgb, var(--postula-bg) 50%, transparent)' }}>
              <p className="px-2 text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--postula-muted)' }}>Puestos analizandos</p>
              {analysis.positions.map((pos) => (
                <button
                  key={pos.title}
                  type="button"
                  onClick={() => { setSelectedPosition(pos); setTab('compat') }}
                  className="w-full text-left rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: selectedPosition?.title === pos.title ? 'var(--postula-bg-card)' : 'transparent',
                    color: selectedPosition?.title === pos.title ? 'var(--postula-jade)' : 'var(--postula-text)',
                    border: selectedPosition?.title === pos.title ? '1px solid var(--postula-jade)' : '1px solid transparent',
                  }}
                >
                  <span className="line-clamp-2">{pos.title}</span>
                </button>
              ))}
            </div>
          )}

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Tabs */}
            <div className="px-6 pt-4 flex gap-4 overflow-x-auto shrink-0" style={{ borderBottom: '1px solid var(--postula-border)' }}>
              {tabs.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className="px-2 py-2.5 text-sm font-medium transition-colors relative whitespace-nowrap"
                  style={{ color: tab === t ? 'var(--postula-jade)' : 'var(--postula-muted)' }}
                >
                  {TAB_LABELS[t]}
                  {tab === t && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full"
                      style={{ backgroundColor: 'var(--postula-jade)' }}
                    />
                  )}
                </button>
              ))}
            </div>

        {/* Tab content */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
          {selectedPosition ? (
            <>
              {/* ── Compatibilidad ── */}
              {tab === 'compat' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="text-4xl font-extrabold" style={{ color: 'var(--postula-jade)' }}>
                      {selectedPosition.compatibility_percentage}%
                    </div>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
                        {selectedPosition.title}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>compatibilidad estimada</p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--postula-text)' }}>
                    {selectedPosition.verdict}
                  </p>
                  {selectedPosition.criteria.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--postula-muted)' }}>
                        Criterios evaluados
                      </p>
                      <ul className="space-y-1.5">
                        {selectedPosition.criteria.map((c, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--postula-text)' }}>
                            <span className="mt-1 h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: 'var(--postula-jade)' }} />
                            {c}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* ── Fortalezas ── */}
              {tab === 'strengths' && (
                <div className="space-y-4">
                  {selectedPosition.strengths.technical_skills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--postula-muted)' }}>Técnicas</p>
                      <ul className="space-y-2">
                        {selectedPosition.strengths.technical_skills.map((s, i) => (
                          <StrengthCard key={i} skill={s} />
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedPosition.strengths.soft_skills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--postula-muted)' }}>Blandas</p>
                      <ul className="space-y-2">
                        {selectedPosition.strengths.soft_skills.map((s, i) => (
                          <StrengthCard key={i} skill={s} />
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedPosition.strengths.technical_skills.length === 0 &&
                    selectedPosition.strengths.soft_skills.length === 0 && (
                      <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>No se identificaron fortalezas específicas.</p>
                  )}
                </div>
              )}

              {/* ── Áreas a Reforzar ── */}
              {tab === 'grow' && (
                <div className="space-y-4">
                  {selectedPosition.areas_to_grow.technical_skills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--postula-muted)' }}>Técnicas</p>
                      <ul className="space-y-2">
                        {selectedPosition.areas_to_grow.technical_skills.map((s, i) => (
                          <AreaCard key={i} skill={s} />
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedPosition.areas_to_grow.soft_skills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--postula-muted)' }}>Blandas</p>
                      <ul className="space-y-2">
                        {selectedPosition.areas_to_grow.soft_skills.map((s, i) => (
                          <AreaCard key={i} skill={s} />
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedPosition.areas_to_grow.technical_skills.length === 0 &&
                    selectedPosition.areas_to_grow.soft_skills.length === 0 && (
                      <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>No se identificaron áreas de mejora específicas. ¡Buen trabajo!</p>
                  )}
                </div>
              )}

              {/* ── Recursos ── */}
              {tab === 'resources' && (
                <div>
                  {selectedPosition.areas_to_grow.resources.length === 0 ? (
                    <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>No hay recursos sugeridos en este momento.</p>
                  ) : (
                    <ul className="space-y-3">
                      {selectedPosition.areas_to_grow.resources.map((res, i) => (
                        <ResourceCard key={i} res={res} />
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>No hay posiciones en el análisis.</p>
          )}
        </div>
      </div>
    </div>
      </div>
    </div>
  )
}

// ── PreferredPositionsCard ─────────────────────────────────────────────────────

const MAX_POSITIONS = 3

const PreferredPositionsCard: React.FC<Props> = ({ initialPositions, initialAnalysis, isStale }) => {
  const [positions, setPositions] = useState<string[]>(
    initialPositions?.filter(Boolean) ?? [''],
  )
  const [isSaving, setIsSaving] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<AspirationsAnalysis | null>(initialAnalysis)
  const [stale, setStale] = useState(isStale)
  const [analysisModalOpen, setAnalysisModalOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  // Sync with async-loaded props (careerCache arrives after first render)
  useEffect(() => {
    if (initialPositions && initialPositions.length > 0) {
      setPositions(initialPositions.filter(Boolean))
    }
  }, [initialPositions])

  useEffect(() => {
    if (initialAnalysis) setAnalysis(initialAnalysis)
  }, [initialAnalysis])

  useEffect(() => {
    setStale(isStale)
  }, [isStale])

  const handlePositionChange = (idx: number, value: string) => {
    setPositions((prev) => prev.map((p, i) => (i === idx ? value : p)))
  }

  const handleAddPosition = () => {
    if (positions.length < MAX_POSITIONS) {
      setPositions((prev) => [...prev, ''])
    }
  }

  const handleRemovePosition = (idx: number) => {
    setPositions((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSave = async () => {
    const cleaned = positions.map((p) => p.trim()).filter(Boolean)
    
    if (cleaned.length === 0) {
      toast.error('Agrega al menos un puesto de interés antes de guardar.')
      return
    }

    setIsSaving(true)
    const result = await updateProfile({ preferred_positions: cleaned })
    setIsSaving(false)
    if (result.ok) {
      setPositions(cleaned)
      toast.success('Puestos preferidos guardados.')
    } else {
      toast.error(result.error.message)
    }
  }

  const handleAnalyze = async () => {
    const cleaned = positions.map((p) => p.trim()).filter(Boolean)
    if (cleaned.length === 0) {
      toast.info('Agrega al menos un puesto preferido antes de analizar.')
      return
    }
    setIsAnalyzing(true)
    // save first, then analyze
    await updateProfile({ preferred_positions: cleaned })
    const result = await generateAspirationsAnalysis()
    setIsAnalyzing(false)
    if (result.ok) {
      setAnalysis(result.data)
      setStale(false)
      setAnalysisModalOpen(true)
    } else {
      toast.error(result.error.message)
    }
  }

  const handleReset = () => {
    setPositions([''])
    setAnalysis(null)
    setStale(false)
    setResetConfirmOpen(false)
    void updateProfile({ preferred_positions: [] })
  }

  const hasFilledPositions = positions.some((p) => p.trim().length > 0)

  return (
    <>
      {analysisModalOpen && analysis && (
        <AnalysisModal analysis={analysis} onClose={() => setAnalysisModalOpen(false)} />
      )}

      {resetConfirmOpen && (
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
              ¿Resetear puestos preferidos?
            </h3>
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
              Se eliminará la lista y el análisis de compatibilidad asociado.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="flex-1 rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
                style={{ border: '1px solid var(--postula-border)', color: 'var(--postula-text)' }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-80"
                style={{ backgroundColor: 'var(--postula-error)' }}
              >
                Resetear
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-4">
            <div
              className="shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade)' }}
            >
              <Target size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
                Puestos preferidos
              </h2>
              <p className="mt-1 text-sm leading-6" style={{ color: 'var(--postula-muted)' }}>
                Define hasta 3 puestos a los que aspiras. Usaremos IA para analizar tu compatibilidad.
              </p>
            </div>
          </div>
          {hasFilledPositions && (
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--postula-error) 10%, transparent)',
                color: 'var(--postula-error)',
                border: '1px solid color-mix(in srgb, var(--postula-error) 25%, transparent)',
              }}
            >
              Resetear
            </button>
          )}
        </div>

        {stale && (
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2"
            style={{ backgroundColor: 'var(--postula-warn-bg)', border: '1px solid var(--postula-warn-border)' }}
          >
            <AlertTriangle size={14} style={{ color: 'var(--postula-warn-text)' }} />
            <p className="text-xs" style={{ color: 'var(--postula-warn-text)' }}>
              Tu CV ha cambiado. Vuelve a analizar para resultados actualizados.
            </p>
          </div>
        )}

        {/* Position slots / Buttons */}
        <div className="space-y-2">
          {analysis ? (
            <div className="flex flex-wrap gap-2">
              {positions.filter(Boolean).map((pos, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnalysisModalOpen(true)}
                  className="rounded-full px-4 py-2 text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: 'var(--postula-bg)',
                    color: 'var(--postula-text)',
                    border: '1px solid var(--postula-jade)'
                  }}
                >
                  {pos}
                </button>
              ))}
            </div>
          ) : (
            <>
              {positions.map((pos, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={pos}
                    onChange={(e) => handlePositionChange(idx, e.target.value)}
                    placeholder={`Puesto ${idx + 1} (ej. Desarrollador Backend)`}
                    className="public-input flex-1"
                    aria-label={`Puesto preferido ${idx + 1}`}
                    maxLength={100}
                  />
                  {positions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePosition(idx)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-opacity hover:opacity-70"
                      style={{
                        border: '1px solid var(--postula-border)',
                        color: 'var(--postula-muted)',
                      }}
                      aria-label={`Eliminar puesto ${idx + 1}`}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
              {positions.length < MAX_POSITIONS && (
                <button
                  type="button"
                  onClick={handleAddPosition}
                  className="text-xs font-medium transition-opacity hover:opacity-70"
                  style={{ color: 'var(--postula-jade)' }}
                >
                  + Agregar puesto
                </button>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2">
          {!analysis ? (
            <>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving || isAnalyzing}
                className="rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
                style={{ border: '1px solid var(--postula-border)', color: 'var(--postula-text)' }}
              >
                {isSaving ? 'Guardando...' : 'Guardar puestos'}
              </button>

              <button
                type="button"
                onClick={() => void handleAnalyze()}
                disabled={isAnalyzing || isSaving || !hasFilledPositions}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-80 disabled:opacity-50"
                style={{ backgroundColor: 'var(--postula-jade)' }}
              >
                <Sparkles size={14} />
                {isAnalyzing ? 'Generando...' : 'Cómo puedo mejorar'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: 'var(--postula-bg)',
                border: '1px solid var(--postula-border)',
                color: 'var(--postula-text)',
              }}
            >
              Quiero cambiar mis puestos preferidos
            </button>
          )}
        </div>
      </div>
    </>
  )
}

export default PreferredPositionsCard
