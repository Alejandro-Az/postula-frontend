// src/components/jobs/CvPackagePanel.tsx

import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BookOpen, Check, Copy, FileText, HelpCircle, Mail, Target } from 'lucide-react'
import { toast } from 'sonner'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import type { CvPackage } from '@/lib/api/types'

type SectionKey = keyof CvPackage
type Accent = 'blue' | 'jade'

// ── Tab configuration ─────────────────────────────────────────────────────────

interface TabMeta {
  icon: React.ElementType
  i18nKey: string
  accent: Accent
}

const TAB_META: Record<SectionKey, TabMeta> = {
  adapted_cv:          { icon: FileText,   i18nKey: 'postula.cvPackage.tabs.adapted_cv',          accent: 'blue' },
  cover_letter:        { icon: Mail,       i18nKey: 'postula.cvPackage.tabs.cover_letter',        accent: 'blue' },
  why_apply:           { icon: Target,     i18nKey: 'postula.cvPackage.tabs.why_apply',           accent: 'jade' },
  interview_questions: { icon: HelpCircle, i18nKey: 'postula.cvPackage.tabs.interview_questions', accent: 'blue' },
  study_plan:          { icon: BookOpen,   i18nKey: 'postula.cvPackage.tabs.study_plan',          accent: 'jade' },
}

const SECTIONS: SectionKey[] = [
  'adapted_cv',
  'cover_letter',
  'why_apply',
  'interview_questions',
  'study_plan',
]

const accentColor  = (a: Accent) => a === 'jade' ? 'var(--postula-jade)'      : 'var(--postula-blue)'
const accentSoft   = (a: Accent) => a === 'jade' ? 'var(--postula-jade-soft)' : 'var(--postula-blue-soft)'
const accentTxt    = (a: Accent) => a === 'jade' ? 'var(--postula-jade-text)' : 'var(--postula-blue-text)'

// ── Component ─────────────────────────────────────────────────────────────────

interface CvPackagePanelProps {
  cvPackage: CvPackage
}

// Returns a plain-text representation of any tab for clipboard / legacy render
function getTabText(cvPackage: CvPackage, tab: SectionKey): string {
  if (tab === 'why_apply') return cvPackage.why_apply.why_apply_paragraph
  if (tab === 'study_plan') {
    return cvPackage.study_plan.topics
      .slice()
      .sort((a, b) => a.priority - b.priority)
      .map((t) => `${t.priority}. ${t.name}\n   ${t.relevance}`)
      .join('\n')
  }
  return cvPackage[tab] as string
}

const CvPackagePanel: React.FC<CvPackagePanelProps> = ({ cvPackage }) => {
  const { t } = useTranslation('common')
  const [activeTab, setActiveTab] = useState<SectionKey>('adapted_cv')
  const [copied, setCopied] = useState(false)

  const meta = TAB_META[activeTab]
  const ActiveIcon = meta.icon
  const accent = meta.accent

  const handleCopy = () => {
    void navigator.clipboard.writeText(getTabText(cvPackage, activeTab)).then(() => {
      setCopied(true)
      toast.success('Copiado al portapapeles')
      window.setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div
      className="overflow-hidden rounded-2xl"
      style={{
        border: '1px solid var(--postula-border)',
        backgroundColor: 'var(--postula-bg-card)',
      }}
    >
      {/* ── Tab bar ── */}
      <div
        className="flex overflow-x-auto"
        style={{ borderBottom: '1px solid var(--postula-border)' }}
        role="tablist"
        aria-label="Secciones del paquete de CV"
      >
        {SECTIONS.map((key) => {
          const m = TAB_META[key]
          const Icon = m.icon
          const active = activeTab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`cv-tab-${key}`}
              aria-selected={active}
              aria-controls={`cv-panel-${key}`}
              onClick={() => setActiveTab(key)}
              className="flex shrink-0 items-center gap-1.5 px-4 py-3 text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                borderBottom: active ? `2px solid ${accentColor(m.accent)}` : '2px solid transparent',
                color: active ? accentColor(m.accent) : 'var(--postula-muted)',
                backgroundColor: 'transparent',
                cursor: 'pointer',
              }}
            >
              <Icon size={12} aria-hidden />
              {t(m.i18nKey)}
            </button>
          )
        })}
      </div>

      {/* ── Section toolbar ── */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{
          borderBottom: '1px solid var(--postula-border)',
          backgroundColor: accentSoft(accent),
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="flex h-6 w-6 items-center justify-center rounded-md"
            style={{ backgroundColor: accentColor(accent) }}
          >
            <ActiveIcon size={13} style={{ color: 'white' }} aria-hidden />
          </div>
          <span className="text-sm font-semibold" style={{ color: accentTxt(accent) }}>
            {t(meta.i18nKey)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all"
          style={{
            backgroundColor: copied ? accentColor(accent) : 'var(--postula-bg-card)',
            color: copied ? 'white' : accentColor(accent),
            border: `1px solid ${accentColor(accent)}`,
          }}
          aria-label="Copiar contenido al portapapeles"
        >
          {copied ? (
            <><Check size={12} aria-hidden /> Copiado</>
          ) : (
            <><Copy size={12} aria-hidden /> Copiar</>
          )}
        </button>
      </div>

      {/* ── Document body ── */}
      <div
        id={`cv-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`cv-tab-${activeTab}`}
        className="overflow-x-hidden overflow-y-auto px-6 py-5"
        style={{ maxHeight: '65vh', minHeight: '180px' }}
      >
        <div className="cv-markdown">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {getTabText(cvPackage, activeTab)}
          </ReactMarkdown>
        </div>
        {/* Bottom breathing room so content never hides behind anything */}
        <div className="h-6" aria-hidden />
      </div>
    </div>
  )
}

export default CvPackagePanel
