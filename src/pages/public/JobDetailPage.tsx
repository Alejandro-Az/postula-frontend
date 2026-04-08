// src/pages/public/JobDetailPage.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  BookOpen,
  Check,
  Code,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Mail,
  MapPin,
  Mic,
  PlayCircle,
  Target,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import CvGenerationScreen from '@/components/jobs/CvGenerationScreen'
import MatchScore from '@/components/jobs/MatchScore'
import { getJobDetail, recordJobView, applyToJob } from '@/lib/api/jobsApi'
import { downloadCvDocx, getSavedJob, updateSavedJob } from '@/lib/api/savedJobsApi'
import { useCvGeneration } from '@/lib/hooks/useCvGeneration'
import type { CvGenerationStatus } from '@/lib/hooks/useCvGeneration'
import type {
  CvPackage,
  JobDetail,
  JobStructuredDescription,
  ResourceType,
  SavedJob,
  SavedJobStatus,
  StudyPlan,
  WhyApplyAnalysis,
} from '@/lib/api/types'
import { formatCompanyName } from '@/lib/utils'

// ── Tab configuration ─────────────────────────────────────────────────────────

type TabKey = keyof CvPackage

interface TabMeta {
  icon: React.ElementType
  i18nKey: string
  hex: string
}

const TAB_META: Record<TabKey, TabMeta> = {
  adapted_cv:          { icon: FileText,   i18nKey: 'postula.cvPackage.tabs.adapted_cv',          hex: '#1A56DB' },
  cover_letter:        { icon: Mail,       i18nKey: 'postula.cvPackage.tabs.cover_letter',        hex: '#7C3AED' },
  why_apply:           { icon: Target,     i18nKey: 'postula.cvPackage.tabs.why_apply',           hex: '#0E9F6E' },
  interview_questions: { icon: HelpCircle, i18nKey: 'postula.cvPackage.tabs.interview_questions', hex: '#D97706' },
  study_plan:          { icon: BookOpen,   i18nKey: 'postula.cvPackage.tabs.study_plan',          hex: '#0891B2' },
}

const ALL_TABS: TabKey[] = [
  'adapted_cv',
  'cover_letter',
  'why_apply',
  'interview_questions',
  'study_plan',
]

// ── Study resource type config ────────────────────────────────────────────────

const RESOURCE_META: Record<ResourceType, { icon: React.ElementType; hex: string; label: string }> = {
  documentation: { icon: FileText,       hex: '#1A56DB', label: 'Documentación' },
  book:          { icon: BookOpen,       hex: '#D97706', label: 'Libro' },
  course:        { icon: GraduationCap,  hex: '#7C3AED', label: 'Curso' },
  video:         { icon: PlayCircle,     hex: '#DC2626', label: 'Video' },
  practice:      { icon: Code,           hex: '#0E9F6E', label: 'Práctica' },
  podcast:       { icon: Mic,            hex: '#EA580C', label: 'Podcast' },
}

// ── Match percentage: color + label ──────────────────────────────────────────

function matchColor(pct: number): string {
  if (pct >= 85) return '#059669'
  if (pct >= 65) return '#D97706'
  if (pct >= 40) return '#EA580C'
  return '#DC2626'
}

function matchLabel(pct: number): string {
  if (pct >= 85) return 'Excelente compatibilidad'
  if (pct >= 65) return 'Buena compatibilidad'
  if (pct >= 40) return 'Compatibilidad moderada'
  return 'Baja compatibilidad'
}

// ── PDF download ──────────────────────────────────────────────────────────────

function downloadPdf(title: string, htmlContent: string) {
  const win = window.open('', '_blank', 'width=900,height=800')
  if (!win) {
    toast.error('Habilita los popups del navegador para descargar el PDF.')
    return
  }
  win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body{font-family:Georgia,serif;max-width:700px;margin:0 auto;padding:32px;font-size:14px;line-height:1.7;color:#111}
    h1{font-size:20px;margin-bottom:8px}
    h2{font-size:15px;font-weight:700;margin-top:24px;margin-bottom:8px;border-bottom:1px solid #ddd;padding-bottom:4px}
    h3{font-size:13px;color:#555;margin-top:16px;margin-bottom:6px}
    ul{margin:8px 0;padding-left:20px}li{margin:4px 0}
    p{margin:8px 0}hr{border:none;border-top:1px solid #ddd;margin:16px 0}
    @media print{body{padding:0}}
  </style>
</head>
<body>${htmlContent}<script>window.onload=function(){window.print()}<\/script>
</body></html>`)
  win.document.close()
}

function textToPdfHtml(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      if (line.startsWith('# ')) return `<h1>${line.slice(2)}</h1>`
      if (line.startsWith('## ')) return `<h2>${line.slice(3)}</h2>`
      if (line.startsWith('### ')) return `<h3>${line.slice(4)}</h3>`
      if (/^[-*•]\s/.test(line)) return `<li>${line.replace(/^[-*•]\s/, '')}</li>`
      if (/^\d+\.\s/.test(line)) return `<li>${line.replace(/^\d+\.\s+/, '')}</li>`
      if (line.trim() === '') return '<br>'
      return `<p>${line}</p>`
    })
    .join('\n')
}

function whyApplyToPdfHtml(data: WhyApplyAnalysis): string {
  const list = (items: string[]) => items.map((i) => `<li>${i}</li>`).join('')
  return `
    <h2>¿Por qué quiero trabajar aquí?</h2><p>${data.why_apply_paragraph}</p>
    <h2>Evaluación general (${data.match_percentage}%)</h2><p>${data.verdict}</p>
    <h2>Puntos fuertes</h2><ul>${list(data.strong_points)}</ul>
    <h2>Áreas a desarrollar</h2><ul>${list(data.areas_to_improve)}</ul>
    <h2>Razones a favor</h2><ul>${list(data.reasons_in_favor)}</ul>
    <h2>Puntos a investigar</h2><ul>${list(data.points_to_investigate)}</ul>
    <h2>Consejos para esta vacante</h2><ul>${list(data.key_tips.for_this_vacancy)}</ul>
    <h2>Consejos para búsquedas futuras</h2><ul>${list(data.key_tips.for_future_search)}</ul>
  `
}

function studyPlanToPdfHtml(data: StudyPlan): string {
  return data.topics
    .slice()
    .sort((a, b) => a.priority - b.priority)
    .map((t) => {
      const res = t.resources.map((r) => `<li>${r.name} (${r.type})</li>`).join('')
      return `<h2>${t.priority}. ${t.name}</h2><p>${t.relevance}</p><ul>${res}</ul>`
    })
    .join('')
}

// ── Status options ────────────────────────────────────────────────────────────

const STATUS_OPTIONS: Array<{ value: SavedJobStatus; labelKey: string }> = [
  { value: 'saved',        labelKey: 'postula.status.saved' },
  { value: 'applied',      labelKey: 'postula.status.applied' },
  { value: 'interviewing', labelKey: 'postula.status.interviewing' },
  { value: 'accepted',     labelKey: 'postula.status.accepted' },
  { value: 'rejected',     labelKey: 'postula.status.rejected' },
]

// ── Alert ─────────────────────────────────────────────────────────────────────

interface AlertProps {
  variant: 'warning' | 'error'
  title: string
  message?: string
  children?: React.ReactNode
}

const Alert: React.FC<AlertProps> = ({ variant, title, message, children }) => {
  const bg     = variant === 'warning' ? 'var(--postula-warn-bg)'     : 'var(--postula-error-bg)'
  const border = variant === 'warning' ? 'var(--postula-warn-border)' : 'var(--postula-error-border)'
  const color  = variant === 'warning' ? 'var(--postula-warn-text)'   : 'var(--postula-error-text)'

  return (
    <div role="alert" className="rounded-xl p-4"
      style={{ backgroundColor: bg, border: `1px solid ${border}`, color }}>
      <p className="text-sm font-medium">{title}</p>
      {message && <p className="mt-1 text-sm opacity-90">{message}</p>}
      {children}
    </div>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

const DetailSkeleton: React.FC = () => (
  <div className="animate-pulse rounded-xl p-6 space-y-4" aria-hidden="true"
    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}>
    <div className="flex items-center gap-4">
      <div className="h-14 w-14 rounded-xl" style={{ backgroundColor: 'var(--postula-border)' }} />
      <div className="flex-1 space-y-2">
        <div className="h-3 w-1/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="h-5 w-2/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      </div>
    </div>
    <div className="space-y-2">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      ))}
    </div>
  </div>
)

// ── Top navbar ────────────────────────────────────────────────────────────────

interface TopNavbarProps {
  activeTab: TabKey
  hasCvPackage: boolean
  showCvScreen: boolean
  onTabChange: (tab: TabKey) => void
  onBack: () => void
  t: (key: string) => string
}

const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab, hasCvPackage, showCvScreen, onTabChange, onBack, t,
}) => (
  <div
    className="sticky top-0 z-10 flex items-center gap-x-1 px-4 py-1.5"
    style={{ backgroundColor: 'var(--postula-bg-card)', borderBottom: '1px solid var(--postula-border)' }}
  >
    <button
      type="button"
      onClick={onBack}
      className="flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm mr-2 transition-colors hover:opacity-75"
      style={{ color: 'var(--postula-muted)' }}
    >
      <ArrowLeft size={15} aria-hidden />
      Volver a la búsqueda
    </button>

    <div className="h-5 w-px shrink-0 mx-1" style={{ backgroundColor: 'var(--postula-border)' }} />

    <div className="flex items-center gap-0.5 overflow-x-auto" role="tablist"
      aria-label={t('postula.jobDetail.cvSection')}>
      {ALL_TABS.map((key) => {
        const m = TAB_META[key]
        const Icon = m.icon
        const active = hasCvPackage && activeTab === key && !showCvScreen
        const enabled = hasCvPackage && !showCvScreen

        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={!enabled}
            onClick={() => onTabChange(key)}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-all"
            style={{
              backgroundColor: active ? `${m.hex}18` : 'transparent',
              color: active ? m.hex : 'var(--postula-muted)',
              borderBottom: active ? `2px solid ${m.hex}` : '2px solid transparent',
              opacity: enabled ? 1 : 0.45,
              cursor: enabled ? 'pointer' : 'default',
            }}
          >
            <Icon size={13} aria-hidden />
            {t(m.i18nKey)}
          </button>
        )
      })}
    </div>
  </div>
)

// ── WhyApply structured view ──────────────────────────────────────────────────

const Section: React.FC<{ title: string; accent?: string; children: React.ReactNode }> = ({
  title, accent, children,
}) => (
  <div className="mb-5">
    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider"
      style={{ color: accent ?? 'var(--postula-muted)' }}>
      {title}
    </h3>
    {children}
  </div>
)

const BulletList: React.FC<{ items: string[] | null | undefined; dotColor: string }> = ({ items, dotColor }) => (
  <ul className="space-y-1.5">
    {(items ?? []).map((item, i) => (
      <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed"
        style={{ color: 'var(--postula-text)' }}>
        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} aria-hidden />
        <span>{item}</span>
      </li>
    ))}
  </ul>
)

const WhyApplyContent: React.FC<{ data: WhyApplyAnalysis }> = ({ data }) => {
  if (!data.why_apply_paragraph && !data.verdict && !(data.match_percentage)) {
    return (
      <p className="py-6 text-center text-sm italic" style={{ color: 'var(--postula-muted)' }}>
        El análisis de compatibilidad no está disponible para esta vacante.
      </p>
    )
  }

  const pct = data.match_percentage
  const color = matchColor(pct)
  const label = matchLabel(pct)

  return (
    <div className="space-y-1">
      {/* Match percentage badge */}
      <div className="mb-5 flex items-center gap-3 rounded-xl p-4"
        style={{ backgroundColor: `${color}12`, border: `1px solid ${color}30` }}>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-extrabold text-white"
          style={{ backgroundColor: color }}>
          {pct}%
        </div>
        <div>
          <p className="text-sm font-bold" style={{ color }}>{label}</p>
          <p className="text-xs mt-0.5" style={{ color: 'var(--postula-muted)' }}>{data.verdict}</p>
        </div>
      </div>

      {/* Why apply paragraph */}
      <Section title="¿Por qué quiero trabajar aquí?">
        <p className="text-sm leading-relaxed" style={{ color: 'var(--postula-text)' }}>
          {data.why_apply_paragraph}
        </p>
      </Section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Section title="Puntos fuertes" accent="#059669">
          <BulletList items={data.strong_points} dotColor="#059669" />
        </Section>
        <Section title="Áreas a desarrollar" accent="#D97706">
          <BulletList items={data.areas_to_improve} dotColor="#D97706" />
        </Section>
        <Section title="Razones a favor" accent="#1A56DB">
          <BulletList items={data.reasons_in_favor} dotColor="#1A56DB" />
        </Section>
        <Section title="Puntos a investigar" accent="var(--postula-muted)">
          <BulletList items={data.points_to_investigate} dotColor="var(--postula-muted)" />
        </Section>
      </div>

      {data.key_tips && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Section title="Consejos para esta vacante" accent="#0891B2">
            <BulletList items={data.key_tips.for_this_vacancy} dotColor="#0891B2" />
          </Section>
          <Section title="Consejos para búsquedas futuras" accent="#7C3AED">
            <BulletList items={data.key_tips.for_future_search} dotColor="#7C3AED" />
          </Section>
        </div>
      )}
    </div>
  )
}

// ── StudyPlan structured view ─────────────────────────────────────────────────

const StudyPlanContent: React.FC<{ data: StudyPlan }> = ({ data }) => {
  const sorted = Array.isArray(data.topics)
    ? [...data.topics].sort((a, b) => a.priority - b.priority)
    : []

  if (sorted.length === 0) {
    return (
      <p className="py-6 text-center text-sm italic" style={{ color: 'var(--postula-muted)' }}>
        Complementa tu aprendizaje explorando la descripción de la vacante y las tecnologías mencionadas.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {sorted.map((topic) => (
        <div key={topic.name} className="rounded-xl p-4"
          style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
          {/* Topic header */}
          <div className="mb-2 flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: '#0891B2' }}>
              {topic.priority}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold" style={{ color: 'var(--postula-text)' }}>{topic.name}</p>
              <p className="mt-0.5 text-xs leading-snug" style={{ color: 'var(--postula-muted)' }}>
                {topic.relevance}
              </p>
            </div>
          </div>

          {/* Resources */}
          {topic.resources.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {topic.resources.map((res) => {
                const rm = RESOURCE_META[res.type] ?? RESOURCE_META.documentation
                const Icon = rm.icon
                return (
                  <a
                    key={res.name}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ backgroundColor: `${rm.hex}15`, color: rm.hex, border: `1px solid ${rm.hex}30` }}
                    title={`${rm.label}: ${res.name}`}
                  >
                    <Icon size={11} aria-hidden />
                    {res.name}
                    <ExternalLink size={9} aria-hidden />
                  </a>
                )
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ── Match-with-profile card ────────────────────────────────────────────────────

interface MatchWithProfileCardProps {
  matchWithProfile: number | null
}

const MatchWithProfileCard: React.FC<MatchWithProfileCardProps> = ({ matchWithProfile }) => {
  if (matchWithProfile === null) {
    return (
      <div
        className="mb-4 flex items-center justify-between rounded-xl p-4"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
          Genera tu CV para ver tu compatibilidad con esta vacante
        </p>
        <Link
          to="/mi-perfil"
          className="ml-3 shrink-0 text-xs font-semibold"
          style={{ color: 'var(--postula-blue)' }}
        >
          Crear CV →
        </Link>
      </div>
    )
  }

  const pct = Math.round(matchWithProfile * 100)
  const barColor =
    pct >= 70 ? 'var(--postula-jade)' : pct >= 40 ? 'var(--postula-blue)' : 'var(--postula-muted)'

  return (
    <div
      className="mb-4 rounded-xl p-4"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
          Tu CV coincide{' '}
          <span style={{ color: barColor }}>{pct}%</span>
          {' '}con esta vacante
        </p>
        <span className="text-xs font-bold" style={{ color: barColor }}>{pct}%</span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full"
        style={{ backgroundColor: 'var(--postula-border)' }}
        aria-label={`Compatibilidad: ${pct}%`}
      >
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  )
}

// ── Job description section ────────────────────────────────────────────────────

interface JobDescriptionSectionProps {
  structured: JobStructuredDescription | null
  description: string | null
}

const JobDescriptionSection: React.FC<JobDescriptionSectionProps> = ({ structured, description }) => {
  if (!structured && !description) return null

  const cardStyle = {
    backgroundColor: 'var(--postula-bg-card)',
    border: '1px solid var(--postula-border)',
  }
  const headingStyle = { color: 'var(--postula-text)' }
  const itemStyle = { color: 'var(--postula-muted)' }

  if (!structured) {
    return (
      <div className="mt-4 rounded-xl p-5" style={cardStyle}>
        <h2 className="mb-3 text-sm font-bold" style={headingStyle}>
          Descripción de la vacante
        </h2>
        <div className="cv-markdown text-sm">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{description!}</ReactMarkdown>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-4 space-y-4">
      {/* Descripción del puesto */}
      {structured.descripcion_puesto && (
        <div className="rounded-xl p-5" style={cardStyle}>
          <h2 className="mb-2 text-sm font-bold" style={headingStyle}>
            Descripción del puesto
          </h2>
          <p className="text-sm leading-relaxed" style={itemStyle}>
            {structured.descripcion_puesto}
          </p>
        </div>
      )}

      {/* Requisitos */}
      {structured.requisitos.length > 0 && (
        <div className="rounded-xl p-5" style={cardStyle}>
          <h2 className="mb-3 text-sm font-bold" style={headingStyle}>
            Requisitos
          </h2>
          <ul className="space-y-1.5">
            {structured.requisitos.map((req, i) => (
              <li key={i} className="flex items-start gap-2 text-sm" style={itemStyle}>
                <span className="mt-0.5 shrink-0" style={{ color: 'var(--postula-blue)' }}>•</span>
                {req}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Responsabilidades */}
      {structured.responsabilidades.length > 0 && (
        <div className="rounded-xl p-5" style={cardStyle}>
          <h2 className="mb-3 text-sm font-bold" style={headingStyle}>
            Responsabilidades
          </h2>
          <ul className="space-y-1.5">
            {structured.responsabilidades.map((resp, i) => (
              <li key={i} className="flex items-start gap-2 text-sm" style={itemStyle}>
                <span className="mt-0.5 shrink-0" style={{ color: 'var(--postula-blue)' }}>•</span>
                {resp}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Beneficios */}
      {structured.beneficios.length > 0 && (
        <div className="rounded-xl p-5" style={cardStyle}>
          <h2 className="mb-3 text-sm font-bold" style={headingStyle}>
            Beneficios
          </h2>
          <ul className="space-y-1.5">
            {structured.beneficios.map((ben, i) => (
              <li key={i} className="flex items-start gap-2 text-sm" style={itemStyle}>
                <Check size={13} className="mt-0.5 shrink-0" style={{ color: 'var(--postula-jade)' }} aria-hidden />
                {ben}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// ── CV content panel ──────────────────────────────────────────────────────────

/** Strip outer code fences (```[lang]\n...\n```) that some LLMs wrap their output in. */
function stripCodeFence(text: string): string {
  return text.replace(/^```[\w]*\n?([\s\S]*?)```\s*$/, '$1').trim()
}

interface CvContentPanelProps {
  cvPackage: CvPackage
  activeTab: TabKey
  jobTitle: string
  savedJobId: string
  t: (key: string) => string
}

const CvContentPanel: React.FC<CvContentPanelProps> = ({ cvPackage, activeTab, jobTitle, savedJobId, t }) => {
  const [copied, setCopied] = useState(false)
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false)
  const meta = TAB_META[activeTab]
  const Icon = meta.icon
  const hex = meta.hex

  const isStructured = activeTab === 'why_apply' || activeTab === 'study_plan'

  const getTextRepresentation = (): string => {
    if (activeTab === 'why_apply') {
      const d = cvPackage.why_apply
      return [
        `COMPATIBILIDAD: ${d.match_percentage}% — ${matchLabel(d.match_percentage)}`,
        '',
        `VEREDICTO: ${d.verdict}`,
        '',
        `¿POR QUÉ QUIERO TRABAJAR AQUÍ?\n${d.why_apply_paragraph}`,
        '',
        `PUNTOS FUERTES:\n${(d.strong_points ?? []).map((s) => `• ${s}`).join('\n')}`,
        '',
        `ÁREAS A DESARROLLAR:\n${(d.areas_to_improve ?? []).map((s) => `• ${s}`).join('\n')}`,
        '',
        `RAZONES A FAVOR:\n${(d.reasons_in_favor ?? []).map((s) => `• ${s}`).join('\n')}`,
        '',
        `PUNTOS A INVESTIGAR:\n${(d.points_to_investigate ?? []).map((s) => `• ${s}`).join('\n')}`,
        '',
        `CONSEJOS PARA ESTA VACANTE:\n${(d.key_tips?.for_this_vacancy ?? []).map((s) => `• ${s}`).join('\n')}`,
        '',
        `CONSEJOS PARA BÚSQUEDAS FUTURAS:\n${(d.key_tips?.for_future_search ?? []).map((s) => `• ${s}`).join('\n')}`,
      ].join('\n')
    }
    if (activeTab === 'study_plan') {
      return (Array.isArray(cvPackage.study_plan.topics) ? cvPackage.study_plan.topics : [])
        .slice()
        .sort((a, b) => a.priority - b.priority)
        .map((t) => [
          `${t.priority}. ${t.name}`,
          `   ${t.relevance}`,
          t.resources.map((r) => `   - ${r.name} (${r.type}): ${r.url}`).join('\n'),
        ].join('\n'))
        .join('\n\n')
    }
    return cvPackage[activeTab] as string
  }

  const handleCopy = () => {
    void navigator.clipboard.writeText(getTextRepresentation()).then(() => {
      setCopied(true)
      toast.success('Copiado al portapapeles')
      window.setTimeout(() => setCopied(false), 2000)
    })
  }

  const handleDownloadPdf = () => {
    const title = `${t(meta.i18nKey)} — ${jobTitle}`
    let html: string
    if (activeTab === 'why_apply') {
      html = `<h1>${t(meta.i18nKey)}</h1>${whyApplyToPdfHtml(cvPackage.why_apply)}`
    } else if (activeTab === 'study_plan') {
      html = `<h1>${t(meta.i18nKey)}</h1>${studyPlanToPdfHtml(cvPackage.study_plan)}`
    } else {
      html = `<h1>${t(meta.i18nKey)}</h1>${textToPdfHtml(cvPackage[activeTab] as string)}`
    }
    downloadPdf(title, html)
  }

  const handleDownloadDocx = async () => {
    setIsDownloadingDocx(true)
    try { await downloadCvDocx(savedJobId) }
    catch { /* silent */ }
    finally { setIsDownloadingDocx(false) }
  }

  return (
    <div className="rounded-xl overflow-hidden"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5"
        style={{ borderBottom: '1px solid var(--postula-border)', backgroundColor: `${hex}0d` }}>
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: hex }}>
            <Icon size={12} style={{ color: 'white' }} aria-hidden />
          </div>
          <span className="text-sm font-semibold" style={{ color: hex }}>
            {t(meta.i18nKey)}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Copy */}
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
            style={{
              backgroundColor: copied ? hex : 'var(--postula-bg-card)',
              color: copied ? 'white' : hex,
              border: `1px solid ${hex}`,
            }}
            aria-label="Copiar contenido"
          >
            {copied
              ? <><Check size={11} aria-hidden /> Copiado</>
              : <><Copy size={11} aria-hidden /> Copiar</>}
          </button>

          {/* PDF download */}
          {!isStructured && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: 'var(--postula-bg-card)',
                color: 'var(--postula-muted)',
                border: '1px solid var(--postula-border)',
              }}
              aria-label="Descargar PDF"
            >
              <Download size={11} aria-hidden />
              PDF
            </button>
          )}
          {isStructured && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: 'var(--postula-bg-card)',
                color: 'var(--postula-muted)',
                border: '1px solid var(--postula-border)',
              }}
              aria-label="Descargar PDF"
            >
              <Download size={11} aria-hidden />
              PDF
            </button>
          )}
          {activeTab === 'adapted_cv' && (
            <button
              type="button"
              onClick={() => void handleDownloadDocx()}
              disabled={isDownloadingDocx}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--postula-bg-card)',
                color: 'var(--postula-muted)',
                border: '1px solid var(--postula-border)',
              }}
              aria-label="Descargar DOCX"
            >
              <Download size={11} aria-hidden />
              {isDownloadingDocx ? 'Descargando...' : 'DOCX'}
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-5 overflow-x-hidden overflow-y-auto" style={{ maxHeight: 'calc(100vh - 180px)' }}>
        {activeTab === 'why_apply' && (
          <WhyApplyContent data={cvPackage.why_apply} />
        )}
        {activeTab === 'study_plan' && (
          <StudyPlanContent data={cvPackage.study_plan} />
        )}
        {activeTab !== 'why_apply' && activeTab !== 'study_plan' && (
          <div className="cv-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {stripCodeFence(cvPackage[activeTab] as string)}
            </ReactMarkdown>
          </div>
        )}
        <div className="h-8" aria-hidden />
      </div>
    </div>
  )
}

// ── Job info card ─────────────────────────────────────────────────────────────

interface JobInfoCardProps {
  savedJob: SavedJob | null
  jobDetail: JobDetail
  /** Company name from router state (search result), used as fallback when detail endpoint omits it */
  companyNameFallback?: string | null
  /** Logo URL from router state as fallback */
  logoFallback?: string | null
  hasCvPackage: boolean
  showCvScreen: boolean
  cvStatus: import('@/lib/hooks/useCvGeneration').CvGenerationStatus
  onGenerate: () => void
  onStatusChange: (newStatus: SavedJobStatus) => Promise<void>
  isStatusUpdating: boolean
  onApply: (jobId: string) => void
  isApplying: boolean
  hasApplied: boolean
  t: (key: string) => string
}

const JobInfoCard: React.FC<JobInfoCardProps> = ({
  savedJob, jobDetail, companyNameFallback, logoFallback,
  hasCvPackage, showCvScreen, cvStatus, onGenerate, onStatusChange, isStatusUpdating, onApply, isApplying, hasApplied, t,
}) => {
  // Use jobDetail as the authoritative job info; savedJob is only needed for saved-specific actions
  const job = jobDetail

  // Company name: prefer flat field, then nested company.name, then router-state fallback (from search card)
  const companyName = formatCompanyName(
    job.company_name || job.company?.name || companyNameFallback || ''
  )

  // Logo: prefer flat field, then nested, then router-state fallback
  const logoUrl = job.company_logo_url ?? job.company?.logo_url ?? logoFallback ?? null

  // Salary: scraped jobs use salary_range string; company jobs use salary_min / salary_max numbers
  const salaryDisplay = (() => {
    if (job.salary_range) return job.salary_range
    const min = job.salary_min
    const max = job.salary_max
    if (min != null && max != null) return `$${min.toLocaleString()} – $${max.toLocaleString()}`
    if (min != null) return `Desde $${min.toLocaleString()}`
    if (max != null) return `Hasta $${max.toLocaleString()}`
    return null
  })()

  // Modality label
  const MODALITY_LABEL: Record<string, string> = {
    remote: 'Remoto',
    hybrid: 'Híbrido',
    onsite: 'Presencial',
  }
  const modalityLabel = job.modality ? (MODALITY_LABEL[job.modality] ?? job.modality) : null

  // match_score may be 0–1 (semantic search) or 0–100; normalise to 0–100 for display
  const normalizedMatchScore = job.match_score !== null && job.match_score !== undefined
    ? (job.match_score <= 1 ? Math.round(job.match_score * 100) : Math.round(job.match_score))
    : null

  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}>
      {/* Company / title */}
      <div className="p-5 flex items-start gap-3"
        style={{ borderBottom: '1px solid var(--postula-border)' }}>
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={companyName}
            className="h-12 w-12 rounded-xl object-contain shrink-0"
            style={{ border: '1px solid var(--postula-border)' }}
          />
        ) : (
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold"
            style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
            aria-hidden
          >
            {companyName.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
            {companyName}
          </p>
          <h1 className="text-base font-bold leading-snug mt-0.5" style={{ color: 'var(--postula-text)' }}>
            {job.title}
          </h1>
          {/* Status selector — only when the job is saved */}
          {savedJob && (
            <div className="mt-2">
              <select
                value={savedJob.status}
                onChange={(e) => void onStatusChange(e.target.value as SavedJobStatus)}
                disabled={isStatusUpdating}
                aria-label={t('postula.jobDetail.statusLabel')}
                className="w-full rounded-lg px-2.5 py-1.5 text-xs font-medium"
                style={{
                  border: '1px solid var(--postula-border)',
                  color: 'var(--postula-text)',
                  backgroundColor: 'var(--postula-bg)',
                  cursor: isStatusUpdating ? 'not-allowed' : 'pointer',
                  opacity: isStatusUpdating ? 0.6 : 1,
                }}
              >
                {STATUS_OPTIONS.map(({ value, labelKey }) => (
                  <option key={value} value={value}>{t(labelKey)}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Match score */}
      {normalizedMatchScore !== null && (
        <div className="px-5 py-3" style={{ borderBottom: '1px solid var(--postula-border)' }}>
          <MatchScore score={normalizedMatchScore} showBar />
        </div>
      )}

      {/* Meta */}
      <div className="px-5 py-4 space-y-3" style={{ borderBottom: '1px solid var(--postula-border)' }}>
        {job.location && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--postula-muted)' }}>
              Ubicación
            </p>
            <div className="flex items-center gap-1.5">
              <MapPin size={12} style={{ color: 'var(--postula-muted)' }} aria-hidden />
              <span className="text-sm" style={{ color: 'var(--postula-text)' }}>{job.location}</span>
            </div>
          </div>
        )}
        {modalityLabel && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--postula-muted)' }}>
              Modalidad
            </p>
            <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}>
              {modalityLabel}
            </span>
          </div>
        )}
        {salaryDisplay && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--postula-muted)' }}>
              Rango salarial
            </p>
            <p className="text-sm font-semibold" style={{ color: '#0E9F6E' }}>{salaryDisplay}</p>
          </div>
        )}
        {job.seniority_level && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--postula-muted)' }}>
              Nivel
            </p>
            <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}>
              {job.seniority_level}
            </span>
          </div>
        )}
        {job.contract_type && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide mb-0.5" style={{ color: 'var(--postula-muted)' }}>
              Tipo de contrato
            </p>
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>{job.contract_type}</p>
          </div>
        )}
        {job.description_excerpt && !job.description && (
          <p className="text-xs leading-relaxed" style={{ color: 'var(--postula-muted)' }}>
            {job.description_excerpt}
          </p>
        )}
      </div>

      {/* Skills — only for company jobs */}
      {(job.required_hard_skills?.length || job.required_soft_skills?.length) ? (
        <div className="px-5 py-4 space-y-3" style={{ borderBottom: '1px solid var(--postula-border)' }}>
          {job.required_hard_skills && job.required_hard_skills.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                Habilidades técnicas
              </p>
              <div className="flex flex-wrap gap-1">
                {job.required_hard_skills.map((skill) => (
                  <span key={skill} className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
          {job.required_soft_skills && job.required_soft_skills.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                Habilidades blandas
              </p>
              <div className="flex flex-wrap gap-1">
                {job.required_soft_skills.map((skill) => (
                  <span key={skill} className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Generate / status — only when the job is saved */}
      {savedJob && (
        <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--postula-border)' }}>
          {!hasCvPackage && !showCvScreen && cvStatus !== 'generating' && (
            <button
              type="button"
              onClick={onGenerate}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#1A56DB' }}
            >
              <Zap size={14} aria-hidden />
              {t('postula.jobDetail.generateCvButton')}
            </button>
          )}
          {showCvScreen && (
            <p className="py-1 text-center text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>
              Generando paquete…
            </p>
          )}
          {hasCvPackage && !showCvScreen && (
            <div className="flex items-center justify-center gap-2 py-1">
              <span className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: '#0E9F6E' }}>
                <Check size={11} aria-hidden />
              </span>
              <span className="text-sm font-semibold" style={{ color: '#0E9F6E' }}>Paquete listo</span>
            </div>
          )}
        </div>
      )}

      {/* Apply */}
      <div className="px-5 py-4">
        {(job.job_type === 'company' || job.source === 'company') ? (
           <button
             type="button"
             onClick={() => !hasApplied && !isApplying && onApply(job.id)}
             disabled={isApplying || hasApplied}
             className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
             style={hasApplied ? {
               backgroundColor: 'transparent',
               color: '#0E9F6E',
               border: '2px solid #0E9F6E',
               cursor: 'default',
             } : {
               backgroundColor: 'var(--postula-blue)',
               color: '#fff',
               border: '2px solid transparent',
               opacity: isApplying ? 0.7 : 1,
             }}
           >
             {hasApplied ? (
               <>
                 <Check size={15} aria-hidden />
                 Ya te has postulado
               </>
             ) : isApplying ? 'Enviando...' : 'Postularse'}
           </button>
        ) : (
          <a
            href={job.apply_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--postula-blue)' }}
          >
            {t('postula.jobDetail.applyButton')}
            <ExternalLink size={13} aria-hidden />
          </a>
        )}
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────


const JobDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const { t } = useTranslation('common')
  const location = useLocation()
  const navigate = useNavigate()

  // jobPreview is passed by JobCard via router state — gives us company name before the API responds
  const jobPreview = (location.state as { jobPreview?: import('@/lib/api/types').JobListing } | null)?.jobPreview ?? null
  const previewCompanyName = jobPreview?.company_name ?? null
  const previewLogoUrl = jobPreview?.company_logo_url ?? null

  const [savedJob, setSavedJob] = useState<SavedJob | null>(null)
  const [jobDetail, setJobDetail] = useState<JobDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<TabKey>('adapted_cv')
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  // Persist applied state in sessionStorage so it survives a page reload within the same tab
  const [hasApplied, setHasApplied] = useState<boolean>(() => {
    if (!id) return false
    return sessionStorage.getItem(`applied:${id}`) === '1'
  })

  const markApplied = (jobId: string) => {
    sessionStorage.setItem(`applied:${jobId}`, '1')
    setHasApplied(true)
  }

  const handleStatusChange = useCallback(async (newStatus: SavedJobStatus) => {
    if (!id || statusUpdating) return
    const prev = savedJob
    setStatusUpdating(true)
    const result = await updateSavedJob(id, { status: newStatus })
    setStatusUpdating(false)
    if (result.ok) {
      setSavedJob(result.data)
    } else {
      if (prev) setSavedJob(prev)
      toast.error(result.error.message || 'No se pudo actualizar el estado')
    }
  }, [id, statusUpdating, savedJob])

  const handleCvDone = useCallback((updatedJob: SavedJob) => {
    setSavedJob(updatedJob)
  }, [])

  const { status: cvStatus, error: cvError, start: startCvGeneration } = useCvGeneration(
    savedJob?.id ?? '',
    handleCvDone,
  )

  const [screenPhase, setScreenPhase] = useState<'idle' | 'generating' | 'done'>('idle')
  const prevCvStatus = useRef<CvGenerationStatus>(cvStatus)

  useEffect(() => {
    const prev = prevCvStatus.current
    prevCvStatus.current = cvStatus

    if (cvStatus === 'generating') {
      setScreenPhase('generating')
    } else if (prev === 'generating' && cvStatus === 'done') {
      setScreenPhase('done')
      const timer = window.setTimeout(() => setScreenPhase('idle'), 1600)
      return () => window.clearTimeout(timer)
    }
  }, [cvStatus])

  const showCvScreen = screenPhase !== 'idle'

  useEffect(() => {
    if (cvStatus === 'done') setActiveTab('adapted_cv')
  }, [cvStatus])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setIsLoading(true)

    const loadData = async () => {
      // 1. Try to load as a saved job ID
      const savedRes = await getSavedJob(id)
      if (savedRes.ok && !cancelled) {
        setSavedJob(savedRes.data)
        setFetchError(null)
        
        // Load the public job detail
        const detailRes = await getJobDetail(savedRes.data.job.id)
        if (detailRes.ok && !cancelled) {
          setJobDetail(detailRes.data)
          if (detailRes.data.has_applied) {
            setHasApplied(true)
          }
          recordJobView(savedRes.data.job.id).catch(() => {})
        }
        setIsLoading(false)
        return
      }

      // 2. Fallback: it might be a direct public_id from search
      const detailRes = await getJobDetail(id)
      if (detailRes.ok && !cancelled) {
        setSavedJob(null)
        setJobDetail(detailRes.data)
        setFetchError(null)
        recordJobView(id).catch(() => {})
        setIsLoading(false)
        return
      }

      if (!cancelled) {
        setFetchError('Recurso no encontrado.')
        setIsLoading(false)
      }
    }

    void loadData()
    return () => { cancelled = true }
  }, [id])

  if (isLoading) {
    return <div className="p-6"><DetailSkeleton /></div>
  }

  if (fetchError || !jobDetail) {
    return (
      <div className="p-6 space-y-4">
        <Alert variant="error" title={t('postula.jobDetail.loadError')} message={fetchError ?? undefined} />
        <button onClick={() => window.history.back()} className="text-sm hover:underline" style={{ color: 'var(--postula-blue)' }}>
          ← {t('common.back', 'Volver')}
        </button>
      </div>
    )
  }

  const hasCvPackage = savedJob?.cv_package != null

  return (
    <div className="flex flex-col" style={{ minHeight: '100%' }}>
      {/* Full-width sticky top navbar */}
      <TopNavbar
        activeTab={activeTab}
        hasCvPackage={hasCvPackage}
        showCvScreen={showCvScreen}
        onTabChange={setActiveTab}
        onBack={() => window.history.back()}
        t={t}
      />

      {/* Content */}
      <div className="flex flex-1 flex-col gap-6 p-4 lg:flex-row lg:items-start lg:p-6">
        {/* Main column */}
        <div className="flex-1 min-w-0">
          <MatchWithProfileCard matchWithProfile={jobDetail?.match_with_profile ?? null} />

          {cvError?.code === 'PROFILE_INCOMPLETE' && (
            <Alert variant="warning" title={t('postula.jobDetail.profileIncompleteTitle')}>
              <p className="mt-1 text-sm opacity-90">{t('postula.jobDetail.profileIncompleteMessage')}</p>
              <Link to="/mi-perfil" className="mt-2 inline-block text-sm font-medium underline">
                {t('postula.jobDetail.profileIncompleteCta')}
              </Link>
            </Alert>
          )}

          {cvError && cvError.code !== 'PROFILE_INCOMPLETE' && (
            <Alert
              variant="error"
              title={t('postula.jobDetail.cvErrorTitle')}
              message={cvError.code === 'TIMEOUT' ? t('postula.jobDetail.cvTimeout') : cvError.message}
            />
          )}

          {showCvScreen && <CvGenerationScreen done={screenPhase === 'done'} />}

          {savedJob && hasCvPackage && !showCvScreen && savedJob.cv_package && (
            <CvContentPanel
              cvPackage={savedJob.cv_package}
              activeTab={activeTab}
              jobTitle={savedJob.job.title}
              savedJobId={savedJob.id}
              t={t}
            />
          )}

          {savedJob && !hasCvPackage && !showCvScreen && cvStatus !== 'generating' && !cvError && (
            <div
              className="rounded-xl p-10 text-center"
              style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
            >
              <Zap size={30} className="mx-auto mb-3" style={{ color: 'var(--postula-muted)' }} />
              <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                {t('postula.jobDetail.cvEmpty')}
              </p>
            </div>
          )}

          {jobDetail && (
            <JobDescriptionSection
              structured={jobDetail.description_structured}
              description={jobDetail.description}
            />
          )}

          {jobDetail?.company && (jobDetail.company.mission || jobDetail.company.vision || jobDetail.company.website) && (
             <div className="mt-4 rounded-xl p-5" style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}>
               <div className="flex items-center gap-3 mb-4">
                 {jobDetail.company.logo_url && <img src={jobDetail.company.logo_url} alt="Logo" className="w-10 h-10 rounded-full border bg-white object-contain" />}
                 <div>
                   <h2 className="text-base font-bold" style={{ color: 'var(--postula-text)' }}>
                     Acerca de {jobDetail.company.name}
                   </h2>
                   {jobDetail.company.website && (
                     <a href={jobDetail.company.website} target="_blank" rel="noreferrer" className="text-sm hover:underline flex items-center gap-1" style={{ color: 'var(--postula-blue)' }}>
                       {jobDetail.company.website} <ExternalLink size={12} />
                     </a>
                   )}
                 </div>
               </div>
               
               <div className="space-y-4">
                 {jobDetail.company.mission && (
                   <div>
                     <h3 className="text-sm font-bold mb-1" style={{ color: 'var(--postula-text)' }}>Misión</h3>
                     <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>{jobDetail.company.mission}</p>
                   </div>
                 )}
                 {jobDetail.company.vision && (
                   <div>
                     <h3 className="text-sm font-bold mb-1" style={{ color: 'var(--postula-text)' }}>Visión</h3>
                     <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>{jobDetail.company.vision}</p>
                   </div>
                 )}
               </div>
             </div>
          )}
        </div>

        {/* Right column: job card */}
        <div className="lg:w-72 xl:w-80 lg:shrink-0">
          <div className="lg:sticky lg:top-12">
            <JobInfoCard
              savedJob={savedJob}
              jobDetail={jobDetail}
              companyNameFallback={previewCompanyName}
              logoFallback={previewLogoUrl}
              hasCvPackage={hasCvPackage}
              showCvScreen={showCvScreen}
              cvStatus={cvStatus}
              onGenerate={() => void startCvGeneration()}
              onStatusChange={handleStatusChange}
              isStatusUpdating={statusUpdating}
              isApplying={isApplying}
              hasApplied={hasApplied}
              onApply={async (jobId) => {
                 setIsApplying(true)
                 const res = await applyToJob(jobId)
                 setIsApplying(false)
                 
                 if (res.ok) {
                   markApplied(jobId)
                   toast.success('¡Postulación enviada! La empresa podrá ver tu perfil.')
                 } else {
                   const error = res.error
                   if (error?.code === 'ALREADY_APPLIED' || error?.code === 'CONFLICT' || error?.code === 'DUPLICATE') {
                     markApplied(jobId)
                     toast.info('Ya te has postulado a esta vacante.')
                   } else if (error?.code === 'CV_REQUIRED') {
                     toast.error('Debes completar tu perfil y subir un CV antes de postular.')
                     navigate('/mi-perfil')
                   } else if (error?.code === 'JOB_NOT_ACTIVE') {
                     toast.error('Esta vacante ya no recibe más postulaciones.')
                   } else {
                     toast.error(error?.message || 'Error al postular.')
                   }
                 }
              }}
              t={t}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default JobDetailPage
