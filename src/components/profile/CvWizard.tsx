// src/components/profile/CvWizard.tsx
// Visual redesign matching the new constructor-de-cv-con-ia design system.

import React, { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Award, Briefcase, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp,
  Code2, Github, Globe, GraduationCap, Heart, Link2, Loader2, Save, Trash2, Trophy,
  User, X, Youtube, Zap,
} from 'lucide-react'

import { toast } from 'sonner'
import { generateCvDraft, getWizardDraft, saveWizardDraft } from '@/lib/api/wizardApi'
import { joinExpDescription, splitExpDescription } from '@/lib/api/wizardHelpers'
import { updateProfile } from '@/lib/api/candidateProfileApi'
import type { WizardCertification, WizardData, WizardEducation, WizardExperience } from '@/lib/api/types'
import CvGenerationScreen from '@/components/jobs/CvGenerationScreen'

// ── Design constants ──────────────────────────────────────────────────────────

const HDR_BG = '#0C1A2E'
const HDR_JADE = '#22C55E'

const TOTAL_STEPS = 9

const STEP_LABELS = [
  'Perfil profesional', 'Experiencia laboral', 'Retos y soluciones',
  'Hard Skills', 'Formación académica', 'Cursos y certificaciones',
  'Logros y licencias', 'Habilidades blandas', 'Contacto',
]

const STEP_SHORT = [
  'Perfil', 'Experiencia', 'Retos', 'Hard Skills',
  'Formación', 'Cursos', 'Logros', 'Soft Skills', 'Contacto',
]

const STEP_SUBTITLES = [
  'Tu carta de presentación. El nombre, tu rol y quién eres en 2-3 oraciones.',
  'Agrega hasta 6 empleos. Los logros cuantificados son lo que más impresiona a los reclutadores.',
  'Insumos clave para la IA. Describe retos reales con contexto, acciones y resultados.',
  'Selecciona hasta 10 habilidades duras. La IA priorizará las más relevantes para cada vacante.',
  'Hasta 3 formaciones. Incluye universidad, técnico o cualquier formación formal relevante.',
  'Hasta 6 registros. Prioriza los más recientes y relevantes para tu área.',
  'Premios, reconocimientos, publicaciones o cualquier logro que te distinga.',
  'Selecciona hasta 8 habilidades blandas que mejor te describen.',
  'Agrega tus perfiles profesionales. La IA los incluirá en el encabezado del CV.',
]

const STEP_TIPS = [
  'Un título profesional específico aumenta 3x las coincidencias con vacantes relevantes.',
  'Los logros con números (%, $, usuarios) generan bullets de CV 5x más potentes.',
  'Los retos detallados son el insumo #1 para construir tu sección de experiencia.',
  'La IA selecciona las skills más relevantes para cada vacante automáticamente.',
  'La formación reciente (últimos 5 años) tiene más peso para posiciones mid-senior.',
  'Las certificaciones con link de verificación generan más confianza en reclutadores.',
  'Los logros cuantificables elevan tu CV de "bueno" a "memorable".',
  'Selecciona skills que puedas demostrar con ejemplos reales en una entrevista.',
  'LinkedIn actualizado = más visibilidad. Asegúrate de que esté sincronizado.',
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const STEP_ICONS: React.FC<any>[] = [User, Briefcase, Zap, Code2, GraduationCap, Award, Trophy, Heart, Globe]

const LANGUAGES = ['Español', 'Inglés', 'Portugués', 'Francés', 'Alemán', 'Italiano', 'Chino', 'Japonés', 'Árabe']
const LANGUAGE_LEVELS = ['Básico', 'Intermedio', 'Avanzado', 'Nativo'] as const

const CERTIFICATION_PLATFORMS = [
  'Coursera', 'Udemy', 'Platzi', 'LinkedIn Learning', 'edX',
  'Google', 'AWS', 'Microsoft', 'Meta', 'HackerRank', 'PMI',
]

const HARD_SKILLS_CATEGORIES: { label: string; skills: string[] }[] = [
  { label: 'FRONTEND', skills: ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue.js', 'Angular', 'Tailwind CSS', 'SASS'] },
  { label: 'BACKEND', skills: ['Node.js', 'Express', 'NestJS', 'PHP', 'Laravel', 'Python', 'Django', 'FastAPI', 'Java', 'Spring Boot'] },
  { label: 'MOBILE', skills: ['Kotlin', 'Swift', 'Flutter', 'React Native'] },
  { label: 'DATOS / IA', skills: ['SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Machine Learning', 'Data Science', 'Tableau', 'Power BI', 'Python (Data)', 'R', 'Pandas'] },
  { label: 'DEVOPS / CLOUD', skills: ['Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'CI/CD', 'Git', 'Terraform', 'Linux'] },
  { label: 'METODOLOGÍAS', skills: ['GraphQL', 'REST APIs', 'Microservicios', 'TDD', 'Scrum', 'Kanban', 'Agile', 'OKR'] },
  { label: 'DISEÑO UX/UI', skills: ['Figma', 'Adobe XD', 'Sketch', 'Wireframing', 'Prototipado', 'Design Systems', 'User Research', 'Illustrator', 'Photoshop'] },
  { label: 'MARKETING', skills: ['SEO', 'SEM', 'Google Analytics', 'Meta Ads', 'Email Marketing', 'Content Marketing', 'HubSpot', 'Google Ads', 'CRM'] },
  { label: 'VENTAS / CRM', skills: ['Salesforce', 'HubSpot CRM', 'Pipedrive', 'Negociación', 'Pipeline management', 'B2B Sales', 'Account Management'] },
  { label: 'FINANZAS / CONTABILIDAD', skills: ['Excel avanzado', 'SAP', 'Contabilidad', 'Análisis financiero', 'Bloomberg', 'QuickBooks', 'Presupuestos', 'Auditoría'] },
  { label: 'RECURSOS HUMANOS', skills: ['Reclutamiento', 'Entrevistas estructuradas', 'Onboarding', 'Nómina', 'Payroll', 'ATS', 'Evaluación de desempeño', 'Cultura organizacional'] },
  { label: 'OPERACIONES / LOGÍSTICA', skills: ['Lean', 'Six Sigma', 'Logística', 'Supply Chain', 'ISO 9001', 'Gestión de proyectos', 'PMBOK', 'Procesos internos'] },
  { label: 'GESTIÓN / HERRAMIENTAS', skills: ['Jira', 'Notion', 'Asana', 'Trello', 'Power BI', 'Slack', 'Microsoft 365', 'Google Workspace'] },
  { label: 'LEGAL / COMPLIANCE', skills: ['Derecho laboral', 'Contratos', 'Compliance', 'GDPR', 'Due diligence', 'Propiedad intelectual', 'Derecho corporativo'] },
]

interface SoftSkillEntry { name: string; emoji: string }
const SOFT_SKILLS_GRID: SoftSkillEntry[] = [
  { name: 'Comunicación asertiva', emoji: '💬' },
  { name: 'Trabajo en equipo', emoji: '👥' },
  { name: 'Liderazgo', emoji: '⭐' },
  { name: 'Resolución de problemas', emoji: '⚡' },
  { name: 'Adaptabilidad', emoji: '🔄' },
  { name: 'Gestión del tiempo', emoji: '⏱' },
  { name: 'Pensamiento crítico', emoji: '🧠' },
  { name: 'Creatividad', emoji: '✨' },
  { name: 'Empatía', emoji: '❤️' },
  { name: 'Negociación', emoji: '🤝' },
  { name: 'Orientación a resultados', emoji: '🎯' },
  { name: 'Proactividad', emoji: '🚀' },
  { name: 'Aprendizaje continuo', emoji: '📚' },
  { name: 'Inteligencia emocional', emoji: '😊' },
  { name: 'Manejo del estrés', emoji: '🌊' },
  { name: 'Organización', emoji: '📋' },
  { name: 'Toma de decisiones', emoji: '⚖️' },
  { name: 'Mentoring', emoji: '🎓' },
  { name: 'Presentaciones ejecutivas', emoji: '📊' },
  { name: 'Escucha activa', emoji: '👂' },
]

const SOFT_SKILLS_MAX = 8
const HARD_SKILLS_MAX = 10

const LINK_FIELDS: {
  key: keyof Pick<WizardData, 'linkedin'|'github'|'portfolio'|'youtube'|'twitter'|'other_link'>
  label: string
  icon: React.ReactNode
  placeholder: string
  hint?: string
}[] = [
  { key: 'linkedin',   label: 'LinkedIn',              icon: <span style={{ fontWeight: 700, fontSize: '0.75rem' }}>in</span>, placeholder: 'https://linkedin.com/in/tu-perfil', hint: 'Incluye https:// al inicio (ej. https://linkedin.com/in/usuario)' },
  { key: 'github',     label: 'GitHub',                icon: <Github size={16} />, placeholder: 'https://github.com/tu-usuario' },
  { key: 'portfolio',  label: 'Portfolio / Sitio web', icon: <Globe size={16} />, placeholder: 'https://tuportfolio.com' },
  { key: 'youtube',    label: 'YouTube',               icon: <Youtube size={16} />, placeholder: 'https://youtube.com/@tu-canal' },
  { key: 'twitter',    label: 'X / Twitter',           icon: <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>𝕏</span>, placeholder: 'https://x.com/tu-usuario' },
  { key: 'other_link', label: 'Otro enlace',           icon: <Link2 size={16} />, placeholder: 'https://...' },
]

// ── Data helpers ──────────────────────────────────────────────────────────────

const DEFAULT_DATA: WizardData = {
  full_name: '', professional_title: '',
  years_of_experience: null, target_role: '', target_industry: '',
  languages: [], about: '',
  experiences: [],
  challenges: [{ challenge: '', solution: '' }, { challenge: '', solution: '' }],
  hard_skills: [], education: [], certifications: [],
  achievements: '', licenses: [], soft_skills: [],
  linkedin: '', github: '', portfolio: '', youtube: '', twitter: '', other_link: '',
}

const EMPTY_EXPERIENCE: WizardExperience = {
  company: '', role: '', start_date: '', end_date: '', is_current: false, description: '',
  context_or_area: '', main_responsibility: '', tools_or_methods_used: [],
  what_you_improved_or_delivered: '', challenge_faced: '', result_or_impact: '',
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeWizardData(raw: any): WizardData {
  const normalizeExp = (e: any): WizardExperience => ({
    company: e?.company ?? '',
    role: e?.role ?? '',
    start_date: e?.start_date ?? '',
    end_date: e?.end_date ?? '',
    is_current: e?.is_current ?? false,
    description: e?.description ?? '',
    context_or_area: e?.context_or_area ?? '',
    main_responsibility: e?.main_responsibility ?? '',
    tools_or_methods_used: e?.tools_or_methods_used ?? [],
    what_you_improved_or_delivered: e?.what_you_improved_or_delivered ?? '',
    challenge_faced: e?.challenge_faced ?? '',
    result_or_impact: e?.result_or_impact ?? '',
  })
  const normalizeEdu = (e: any): WizardEducation => ({
    institution: e?.institution ?? '',
    degree: e?.degree ?? '',
    field_of_study: e?.field_of_study ?? '',
    start_date: e?.start_date ?? '',
    end_date: e?.end_date ?? '',
    is_current: e?.is_current ?? false,
  })
  const normalizeCert = (c: any): WizardCertification => ({
    name: c?.name ?? '',
    issuer: c?.issuer ?? '',
    date_obtained: c?.date_obtained ?? '',
    link: c?.link ?? c?.year ?? '',  // migrate old 'year' field
  })
  return {
    full_name: raw?.full_name ?? '',
    professional_title: raw?.professional_title ?? '',
    years_of_experience: raw?.years_of_experience ?? null,
    target_role: raw?.target_role ?? '',
    target_industry: raw?.target_industry ?? '',
    languages: raw?.languages ?? [],
    about: raw?.about ?? '',
    experiences: (raw?.experiences ?? []).map(normalizeExp),
    challenges: raw?.challenges?.length
      ? raw.challenges.map((c: any) => ({ challenge: c?.challenge ?? '', solution: c?.solution ?? '' }))
      : [{ challenge: '', solution: '' }, { challenge: '', solution: '' }],
    hard_skills: raw?.hard_skills ?? [],
    education: (raw?.education ?? []).map(normalizeEdu),
    certifications: (raw?.certifications ?? []).map(normalizeCert),
    achievements: raw?.achievements ?? '',
    licenses: raw?.licenses ?? [],
    soft_skills: raw?.soft_skills ?? [],
    linkedin: raw?.linkedin ?? '',
    github: raw?.github ?? '',
    portfolio: raw?.portfolio ?? '',
    youtube: raw?.youtube ?? '',
    twitter: raw?.twitter ?? '',
    other_link: raw?.other_link ?? '',
  }
}

// ── Language helpers (stored as "Inglés (Avanzado)" strings) ──────────────────


// Language helpers (stored as "Inglés (Avanzado)" strings)
const getLangName = (l: string) => l.replace(/\s*\([^)]+\)$/, '')
const getLangLevel = (l: string) => l.match(/\(([^)]+)\)$/)?.[1] ?? ''

// ── CSS constants ──────────────────────────────────────────────────────────────

const inputCss: React.CSSProperties = {
  width: '100%', padding: '0.5rem 0.75rem', borderRadius: '0.5rem',
  border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg)',
  color: 'var(--postula-text)', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box',
}
const textareaCss: React.CSSProperties = {
  ...inputCss, resize: 'vertical', minHeight: '80px', fontFamily: 'inherit',
}
const monthInputCss: React.CSSProperties = {
  ...inputCss, cursor: 'pointer', colorScheme: 'light',
}

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }}>
      {children}{required && <span style={{ color: '#EF4444', marginLeft: '2px' }}>*</span>}
    </label>
  )
}

function CharCount({ current, max }: { current: number; max: number }) {
  const pct = current / max
  const color = pct > 0.9 ? '#EF4444' : pct > 0.7 ? '#F59E0B' : 'var(--postula-muted)'
  return (
    <span style={{ color, fontSize: '0.75rem', fontWeight: 400 }}>
      {current}/{max}
    </span>
  )
}

// ── Props ──────────────────────────────────────────────────────────────────────

interface CvWizardProps {
  isOpen: boolean
  onClose: () => void
  hasCv: boolean
  onCvSaved: () => void
}

type GenerationPhase = 'idle' | 'generating' | 'done' | 'result' | 'error'

// ── Component ──────────────────────────────────────────────────────────────────

const CvWizard: React.FC<CvWizardProps> = ({ isOpen, onClose, hasCv, onCvSaved }) => {
  const [currentStep, setCurrentStep] = useState(0)
  const [data, setData] = useState<WizardData>(DEFAULT_DATA)
  const [isLoadingDraft, setIsLoadingDraft] = useState(true)
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [phase, setPhase] = useState<GenerationPhase>('idle')
  const [generatedCv, setGeneratedCv] = useState('')
  const [isEditingResult, setIsEditingResult] = useState(false)
  const [editedCv, setEditedCv] = useState('')
  const [isSavingFinal, setIsSavingFinal] = useState(false)
  const [saveFinalError, setSaveFinalError] = useState<string | null>(null)
  const [generateError, setGenerateError] = useState<{
    message: string
    details?: Record<string, string[]>
  } | null>(null)

  // Tag inputs
  const [hardSkillInput, setHardSkillInput] = useState('')
  const [softSkillCustomInput, setSoftSkillCustomInput] = useState('')

  // Collapsible cards: set of indices that are collapsed
  const [collapsedExps, setCollapsedExps] = useState<Set<number>>(new Set())
  const [collapsedEdus, setCollapsedEdus] = useState<Set<number>>(new Set())
  const [collapsedCerts, setCollapsedCerts] = useState<Set<number>>(new Set())
  // Expanded enrichment sections per experience (by default collapsed)
  const [expandedEnrichments, setExpandedEnrichments] = useState<Set<number>>(new Set())

  // Temp license form
  const [licName, setLicName] = useState('')
  const [licIssuer, setLicIssuer] = useState('')
  const [licYear, setLicYear] = useState('')

  const contentRef = useRef<HTMLDivElement>(null)

  // ── Load draft ──

  useEffect(() => {
    if (!isOpen) {
      // Resetear el estado al cerrar para que al reabrir nunca se vea
      // ni por un frame el estado de la sesión anterior.
      setData(DEFAULT_DATA)
      setIsLoadingDraft(true)
      setPhase('idle')
      setExpandedEnrichments(new Set())
      return
    }
    let cancelled = false
    setIsLoadingDraft(true)
    setPhase('idle')
    setLoadError(null)
    setGenerateError(null)
    void getWizardDraft().then((result) => {
      if (cancelled) return
      setIsLoadingDraft(false)
      if (result.ok) {
        const norm = normalizeWizardData(result.data?.data)
        setData(norm)
        const step = Math.min(result.data?.current_step ?? 0, TOTAL_STEPS - 1)
        setCurrentStep(step)
        if (norm.experiences.length > 0) setCollapsedExps(new Set(norm.experiences.map((_, i) => i)))
        if (norm.education.length > 0) setCollapsedEdus(new Set(norm.education.map((_, i) => i)))
        if (norm.certifications.length > 0) setCollapsedCerts(new Set(norm.certifications.map((_, i) => i)))
      } else if (result.error?.code === 'NOT_FOUND') {
        setData(normalizeWizardData({}))
        setCurrentStep(0)
      } else {
        setLoadError(result.error?.message ?? 'Error desconocido')
      }
    })
    return () => { cancelled = true }
  }, [isOpen])

  useEffect(() => {
    if (typeof contentRef.current?.scrollTo === 'function') {
      contentRef.current.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [currentStep])

  // ── Data helpers ──

  const updateData = (patch: Partial<WizardData>) => setData((p) => ({ ...p, ...patch }))

  const updateExp = (i: number, patch: Partial<WizardExperience>) =>
    setData((prev) => ({ ...prev, experiences: prev.experiences.map((e, idx) => idx === i ? { ...e, ...patch } : e) }))

  const updateEdu = (i: number, patch: Partial<WizardEducation>) =>
    setData((prev) => ({ ...prev, education: prev.education.map((e, idx) => idx === i ? { ...e, ...patch } : e) }))

  const updateCert = (i: number, patch: Partial<WizardCertification>) =>
    setData((prev) => ({ ...prev, certifications: prev.certifications.map((c, idx) => idx === i ? { ...c, ...patch } : c) }))

  const updateChallenge = (i: number, key: 'challenge' | 'solution', val: string) =>
    setData((prev) => ({ ...prev, challenges: prev.challenges.map((c, idx) => idx === i ? { ...c, [key]: val.slice(0, 1000) } : c) }))

  const toggleLanguage = (lang: string) => {
    setData((prev) => {
      const isOn = prev.languages.some((l) => getLangName(l) === lang)
      return { ...prev, languages: isOn ? prev.languages.filter((l) => getLangName(l) !== lang) : [...prev.languages, lang] }
    })
  }

  const setLangLevel = (lang: string, level: string) =>
    setData((prev) => ({ ...prev, languages: prev.languages.map((l) => getLangName(l) === lang ? `${lang} (${level})` : l) }))

  const toggleCollapse = (setter: React.Dispatch<React.SetStateAction<Set<number>>>, i: number) =>
    setter((prev) => { const next = new Set(prev); if (next.has(i)) next.delete(i); else next.add(i); return next })

  const removeIndexed = (
    setter: React.Dispatch<React.SetStateAction<Set<number>>>,
    i: number,
  ) => setter((prev) => {
    const next = new Set<number>()
    prev.forEach((n) => { if (n < i) next.add(n); else if (n > i) next.add(n - 1) })
    return next
  })

  // ── Validation ──

  const [stepWarning, setStepWarning] = useState<string | null>(null)

  const validateStep = (step: number, d: WizardData): string | null => {
    if (step === 0 && !d.full_name.trim()) return 'Agrega tu nombre completo para continuar.'
    if (step === 1) {
      for (const exp of d.experiences) {
        const startYear = exp.start_date ? parseInt(exp.start_date.slice(0, 4), 10) : null
        const endYear = !exp.is_current && exp.end_date ? parseInt(exp.end_date.slice(0, 4), 10) : null
        if (startYear && (startYear < 1950 || startYear > 2029)) {
          return `El año de inicio "${exp.start_date}" en "${exp.role || 'una experiencia'}" debe estar entre 1950 y 2029.`
        }
        if (endYear && (endYear < 1950 || endYear > 2029)) {
          return `El año de fin "${exp.end_date}" en "${exp.role || 'una experiencia'}" debe estar entre 1950 y 2029.`
        }
        if (startYear && endYear && startYear > endYear) {
          return `La fecha de inicio es posterior a la de fin en "${exp.role || 'una experiencia'}".`
        }
      }
    }
    return null
  }

  // ── Navigation ──

  const doSave = (step: number, d: WizardData) => {
    setIsSavingDraft(true)
    void saveWizardDraft({ current_step: step, data: d })
      .then((result) => {
        setIsSavingDraft(false)
        if (!result.ok) {
          toast.error(`No se pudo guardar el borrador: ${result.error.message || 'Error desconocido'}`)
        }
      })
      .catch(() => {
        setIsSavingDraft(false)
        toast.error('No se pudo guardar el borrador. Revisa tu conexión.')
      })
  }

  const goNext = () => {
    const warning = validateStep(currentStep, data)
    if (warning) { setStepWarning(warning); return }
    setStepWarning(null)
    const next = Math.min(currentStep + 1, TOTAL_STEPS - 1)
    doSave(next, data)
    setCurrentStep(next)
  }

  const goBack = () => setCurrentStep((s) => Math.max(s - 1, 0))

  const handleSaveAndExit = () => { doSave(currentStep, data); onClose() }

  const handleSaveDraft = () => doSave(currentStep, data)

  // ── Generation ──

  const handleGenerate = async () => {
    setGenerateError(null)
    setPhase('generating')
    const result = await generateCvDraft(data)
    if (result.ok) {
      setGeneratedCv(result.data.cv_text)
      setEditedCv(result.data.cv_text)
      setPhase('done')
      setTimeout(() => setPhase('result'), 1500)
    } else {
      setGenerateError({
        message: result.error.message || 'No se pudo generar el CV.',
        details: result.error.details as Record<string, string[]> | undefined,
      })
      setPhase('error')
    }
  }

  const handleSaveFinal = async () => {
    setIsSavingFinal(true)
    setSaveFinalError(null)
    const result = await updateProfile({ cv_text: isEditingResult ? editedCv : generatedCv })
    setIsSavingFinal(false)
    if (result.ok) { onCvSaved(); onClose() }
    else setSaveFinalError(result.error.message || 'No se pudo guardar el CV.')
  }

  // ── Progress ──

  const completionPct = Math.round(currentStep / TOTAL_STEPS * 100)

  // ── Step renderers ─────────────────────────────────────────────────────────

  // Step 0: Perfil profesional
  const renderStep0 = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <FieldLabel required>Nombre completo</FieldLabel>
          <input type="text" value={data.full_name}
            onChange={(e) => updateData({ full_name: e.target.value })}
            placeholder="ej. María González" style={inputCss} />
        </div>
        <div>
          <FieldLabel>Título profesional</FieldLabel>
          <input type="text" value={data.professional_title}
            onChange={(e) => updateData({ professional_title: e.target.value })}
            placeholder="ej. Desarrolladora Full Stack · React & Node.js" style={inputCss} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div>
          <FieldLabel>Años de experiencia</FieldLabel>
          <input type="number" min={0} max={60}
            value={data.years_of_experience ?? ''}
            onChange={(e) => updateData({ years_of_experience: e.target.value !== '' ? parseInt(e.target.value, 10) : null })}
            placeholder="ej. 5" style={inputCss} />
        </div>
        <div>
          <FieldLabel>Puesto objetivo</FieldLabel>
          <input type="text" value={data.target_role}
            onChange={(e) => updateData({ target_role: e.target.value })}
            placeholder="Auxiliar administrativo, Asesor de ventas, Docente…"
            style={inputCss} />
        </div>
        <div>
          <FieldLabel>Industria objetivo</FieldLabel>
          <input type="text" value={data.target_industry}
            onChange={(e) => updateData({ target_industry: e.target.value })}
            placeholder="Tecnología, Educación, Salud, Retail…"
            style={inputCss} />
        </div>
      </div>
      <div>
        <FieldLabel>Idiomas</FieldLabel>
        <div className="flex flex-wrap gap-2 mt-1">
          {LANGUAGES.map((lang) => {
            const isOn = data.languages.some((l) => getLangName(l) === lang)
            return (
              <button key={lang} type="button" onClick={() => toggleLanguage(lang)}
                className="rounded-lg px-3 py-1 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: isOn ? 'var(--postula-blue)' : 'var(--postula-bg)',
                  color: isOn ? '#fff' : 'var(--postula-muted)',
                  border: `1px solid ${isOn ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                }}>
                {lang}
              </button>
            )
          })}
        </div>
        {data.languages.length > 0 && (
          <div className="mt-3 space-y-2">
            {data.languages.map((l) => {
              const name = getLangName(l), level = getLangLevel(l)
              return (
                <div key={name} className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm font-medium w-24 shrink-0" style={{ color: 'var(--postula-text)' }}>{name}</span>
                  <div className="flex gap-1 flex-wrap">
                    {LANGUAGE_LEVELS.map((lvl) => (
                      <button key={lvl} type="button" onClick={() => setLangLevel(name, lvl)}
                        className="rounded-md px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: level === lvl ? 'var(--postula-blue)' : 'var(--postula-bg)',
                          color: level === lvl ? '#fff' : 'var(--postula-muted)',
                          border: `1px solid ${level === lvl ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                        }}>
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
      <div>
        <div className="flex items-center justify-between mb-1">
          <FieldLabel required>Sobre mí</FieldLabel>
          <CharCount current={data.about.length} max={1000} />
        </div>
        <textarea value={data.about} rows={5}
          onChange={(e) => updateData({ about: e.target.value.slice(0, 1000) })}
          placeholder="Escribe un párrafo sobre tu perfil profesional, lo que te apasiona y tu propuesta de valor única..."
          style={textareaCss} />
        <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
          Tip: La IA usará este texto como base para la carta de presentación de cada vacante.
        </p>
      </div>
    </div>
  )

  // Step 1: Experiencia laboral
  const renderStep1 = () => (
    <div className="space-y-3">
      {data.experiences.map((exp, i) => {
        const isCollapsed = collapsedExps.has(i)
        const summary = [exp.role, exp.company].filter(Boolean).join(' / ') || `Experiencia ${i + 1}`
        const period = (() => {
          if (!exp.start_date) return ''
          const end = exp.is_current ? 'Presente' : exp.end_date || ''
          return end ? `${exp.start_date} – ${end}` : exp.start_date
        })()
        return (
          <div key={i} className="rounded-xl overflow-hidden"
            style={{ border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg-card)' }}>
            <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
              onClick={() => toggleCollapse(setCollapsedExps, i)}>
              <div className="flex items-center gap-2 min-w-0">
                <Briefcase size={14} style={{ color: 'var(--postula-blue)', flexShrink: 0 }} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--postula-text)' }}>{summary}</p>
                  {period && <p className="text-xs truncate" style={{ color: 'var(--postula-muted)' }}>{period}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <button type="button" onClick={(e) => {
                    e.stopPropagation()
                    setData((prev) => ({ ...prev, experiences: prev.experiences.filter((_, idx) => idx !== i) }))
                    removeIndexed(setCollapsedExps, i)
                    removeIndexed(setExpandedEnrichments, i)
                  }}
                  className="p-1 rounded-md transition-opacity hover:opacity-70"
                  style={{ color: 'var(--postula-error-text)' }}>
                  <Trash2 size={14} />
                </button>
                {isCollapsed ? <ChevronDown size={16} style={{ color: 'var(--postula-muted)' }} /> : <ChevronUp size={16} style={{ color: 'var(--postula-muted)' }} />}
              </div>
            </div>
            {!isCollapsed && (
              <div className="px-4 pb-4 space-y-3" style={{ borderTop: '1px solid var(--postula-border)' }}>
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <div>
                    <FieldLabel>Empresa</FieldLabel>
                    <input type="text" value={exp.company} onChange={(e) => updateExp(i, { company: e.target.value })}
                      placeholder="Nombre de la empresa" style={inputCss} />
                  </div>
                  <div>
                    <FieldLabel>Puesto / Cargo</FieldLabel>
                    <input type="text" value={exp.role} onChange={(e) => updateExp(i, { role: e.target.value })}
                      placeholder="Tu cargo o rol" style={inputCss} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Inicio</FieldLabel>
                    <input type="month" value={exp.start_date} onChange={(e) => updateExp(i, { start_date: e.target.value })}
                      style={monthInputCss} />
                  </div>
                  <div>
                    <FieldLabel>Fin</FieldLabel>
                    <input type="month" value={exp.end_date} disabled={exp.is_current}
                      onChange={(e) => updateExp(i, { end_date: e.target.value })}
                      style={{ ...monthInputCss, opacity: exp.is_current ? 0.4 : 1 }} />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={exp.is_current}
                    onChange={(e) => updateExp(i, { is_current: e.target.checked, end_date: '' })}
                    className="rounded" />
                  <span className="text-sm" style={{ color: 'var(--postula-muted)' }}>Empleo actual</span>
                </label>
                {(() => {
                  const { responsibilities, achievements } = splitExpDescription(exp.description)
                  const enrichOpen = expandedEnrichments.has(i)
                  return (
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <FieldLabel>Responsabilidades</FieldLabel>
                          <CharCount current={responsibilities.length} max={500} />
                        </div>
                        <textarea
                          value={responsibilities}
                          rows={4}
                          onChange={(e) => updateExp(i, { description: joinExpDescription(e.target.value.slice(0, 500), achievements) })}
                          placeholder="Describe tus principales responsabilidades en este puesto..."
                          style={{ ...textareaCss, minHeight: '90px' }}
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <FieldLabel>Logros clave</FieldLabel>
                          <CharCount current={achievements.length} max={1500} />
                        </div>
                        <textarea
                          value={achievements}
                          rows={4}
                          onChange={(e) => updateExp(i, { description: joinExpDescription(responsibilities, e.target.value.slice(0, 1500)) })}
                          placeholder="Logros con métricas: ↑ 35% en ventas, reduje el tiempo de deploy en 40%, lideré equipo de 5..."
                          style={{ ...textareaCss, minHeight: '90px' }}
                        />
                      </div>
                      <div>
                        <button type="button"
                          onClick={() => toggleCollapse(setExpandedEnrichments, i)}
                          className="flex items-center gap-1 text-xs font-medium mt-1 transition-opacity hover:opacity-70"
                          style={{ color: 'var(--postula-blue)', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                          {enrichOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          {enrichOpen ? 'Ocultar contexto adicional' : 'Enriquecer descripción (opcional)'}
                        </button>
                        {enrichOpen && (
                          <div className="mt-3 space-y-3 rounded-xl p-4"
                            style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
                            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--postula-muted)' }}>
                              Ayuda a la IA a redactar mejor esta experiencia
                            </p>
                            <div>
                              <FieldLabel>Contexto o área</FieldLabel>
                              <input type="text" value={exp.context_or_area ?? ''}
                                onChange={(e) => updateExp(i, { context_or_area: e.target.value })}
                                placeholder="Atención a clientes en sucursal, Gestión administrativa escolar, Plataforma de psicología financiera"
                                style={inputCss} />
                            </div>
                            <div>
                              <FieldLabel>Responsabilidad principal</FieldLabel>
                              <input type="text" value={exp.main_responsibility ?? ''}
                                onChange={(e) => updateExp(i, { main_responsibility: e.target.value })}
                                placeholder="Seguimiento de incidencias y coordinación de casos"
                                style={inputCss} />
                            </div>
                            <div>
                              <FieldLabel>Herramientas o métodos usados</FieldLabel>
                              <input type="text"
                                value={(exp.tools_or_methods_used ?? []).join(', ')}
                                onChange={(e) => updateExp(i, {
                                  tools_or_methods_used: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                })}
                                placeholder="CRM, Excel, llamadas / Laravel, JWT, OpenAI API"
                                style={inputCss} />
                              <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>Separa las herramientas con comas</p>
                            </div>
                            <div>
                              <FieldLabel>¿Qué mejoraste o entregaste?</FieldLabel>
                              <input type="text" value={exp.what_you_improved_or_delivered ?? ''}
                                onChange={(e) => updateExp(i, { what_you_improved_or_delivered: e.target.value })}
                                placeholder="Mejor control del seguimiento, Automatización del flujo, Entrega más ordenada del servicio"
                                style={inputCss} />
                            </div>
                            <div>
                              <FieldLabel>Reto enfrentado</FieldLabel>
                              <input type="text" value={exp.challenge_faced ?? ''}
                                onChange={(e) => updateExp(i, { challenge_faced: e.target.value })}
                                placeholder="Volumen alto de solicitudes, Procesos manuales dispersos"
                                style={inputCss} />
                            </div>
                            <div>
                              <FieldLabel>Resultado o impacto</FieldLabel>
                              <input type="text" value={exp.result_or_impact ?? ''}
                                onChange={(e) => updateExp(i, { result_or_impact: e.target.value })}
                                placeholder="Continuidad en la atención, Mejor trazabilidad, Menor retrabajo operativo"
                                style={inputCss} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })()}
              </div>
            )}
          </div>
        )
      })}
      {data.experiences.length < 6 && (
        <button type="button"
          onClick={() => {
            setData((prev) => ({ ...prev, experiences: [...prev.experiences, { ...EMPTY_EXPERIENCE }] }))
          }}
          className="w-full rounded-xl py-3 text-sm font-medium"
          style={{ border: '2px dashed var(--postula-border)', color: 'var(--postula-blue)' }}>
          + Agregar experiencia laboral {data.experiences.length > 0 ? `(${data.experiences.length}/6)` : ''}
        </button>
      )}
      {data.experiences.length === 0 && (
        <p className="text-center text-sm py-1" style={{ color: 'var(--postula-muted)' }}>
          Agrega al menos una experiencia para un CV más completo.
        </p>
      )}
    </div>
  )

  // Step 2: Retos y soluciones
  const renderStep2 = () => (
    <div className="space-y-5">
      <div className="rounded-xl p-4 text-sm" style={{ backgroundColor: 'var(--postula-warn-bg)', border: '1px solid var(--postula-warn-border)', color: 'var(--postula-warn-text)' }}>
        <p className="font-semibold mb-1">¿Por qué esto importa para la IA?</p>
        <p>Los retos y soluciones son el insumo más valioso para personalizar tu CV. La IA los convierte en bullets de logro potentes y cartas de presentación diferenciadas.</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {data.challenges.map((ch, i) => (
          <React.Fragment key={i}>
            <div className="rounded-xl p-4 space-y-2"
              style={{ border: '1px solid var(--postula-error-border)', backgroundColor: 'var(--postula-error-bg)' }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-bold" style={{ color: 'var(--postula-error)' }}>🔴 Reto {i + 1}</span>
                <CharCount current={(ch.challenge ?? '').length} max={1000} />
              </div>
              <textarea value={ch.challenge ?? ''} rows={6}
                onChange={(e) => updateChallenge(i, 'challenge', e.target.value)}
                placeholder="Describe el reto, problema o situación compleja que enfrentaste..."
                style={{ ...textareaCss, borderColor: 'var(--postula-error-border)' }} />
            </div>
            <div className="rounded-xl p-4 space-y-2"
              style={{ border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-jade-soft)' }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-bold" style={{ color: 'var(--postula-jade)' }}>✅ Solución {i + 1}</span>
                <CharCount current={(ch.solution ?? '').length} max={1000} />
              </div>
              <textarea value={ch.solution ?? ''} rows={6}
                onChange={(e) => updateChallenge(i, 'solution', e.target.value)}
                placeholder="¿Qué acciones tomaste? ¿Cuál fue el impacto o resultado? Usa datos si puedes."
                style={{ ...textareaCss, borderColor: 'var(--postula-border)' }} />
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="rounded-xl p-4 text-sm" style={{ backgroundColor: 'var(--postula-blue-soft)', border: '1px solid var(--postula-border)', color: 'var(--postula-blue-text)' }}>
        <p className="font-semibold uppercase tracking-wide text-xs mb-2">💡 Ejemplo de resultado con estos datos</p>
        <p className="italic">"Lideré la migración de una arquitectura monolítica a microservicios, reduciendo el tiempo de despliegue en 40% y mejorando la disponibilidad del sistema al 99.9%."</p>
      </div>
    </div>
  )

  // Step 3: Hard Skills
  const addHardSkill = (skill: string) => {
    const tag = skill.trim()
    if (!tag || data.hard_skills.includes(tag) || data.hard_skills.length >= HARD_SKILLS_MAX) return
    updateData({ hard_skills: [...data.hard_skills, tag] })
    setHardSkillInput('')
  }

  const filteredCategories = hardSkillInput.length > 1
    ? HARD_SKILLS_CATEGORIES.map((cat) => ({
        ...cat, skills: cat.skills.filter((s) => s.toLowerCase().includes(hardSkillInput.toLowerCase())),
      })).filter((cat) => cat.skills.length > 0)
    : HARD_SKILLS_CATEGORIES

  const renderStep3 = () => (
    <div className="space-y-4">
      {/* Search + custom add */}
      <div className="flex gap-2">
        <input type="text" value={hardSkillInput}
          onChange={(e) => setHardSkillInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addHardSkill(hardSkillInput) } }}
          placeholder="Buscar habilidad o agregar personalizada..."
          style={{ ...inputCss, flex: 1 }} />
        <button type="button" onClick={() => addHardSkill(hardSkillInput)}
          disabled={data.hard_skills.length >= HARD_SKILLS_MAX}
          className="rounded-lg px-4 py-2 text-sm font-semibold"
          style={{ backgroundColor: 'var(--postula-jade)', color: '#fff', opacity: data.hard_skills.length >= HARD_SKILLS_MAX ? 0.5 : 1, whiteSpace: 'nowrap' }}>
          + Agregar
        </button>
      </div>
      {/* Selected tags (below search input) */}
      {data.hard_skills.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {data.hard_skills.map((skill) => (
            <span key={skill} className="flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
              style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}>
              {skill}
              <button type="button" onClick={() => updateData({ hard_skills: data.hard_skills.filter((s) => s !== skill) })}
                aria-label={`Eliminar ${skill}`} style={{ cursor: 'pointer', lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>Selecciona habilidades de las categorías de abajo o escribe una personalizada.</p>
      )}
      <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>{data.hard_skills.length}/{HARD_SKILLS_MAX} habilidades seleccionadas</p>
      {/* Categories */}
      <div className="space-y-4">
        {filteredCategories.map((cat) => (
          <div key={cat.label}>
            <p className="text-xs font-bold tracking-widest mb-2" style={{ color: 'var(--postula-muted)' }}>{cat.label}</p>
            <div className="flex flex-wrap gap-2">
              {cat.skills.map((skill) => {
                const isOn = data.hard_skills.includes(skill)
                const disabled = !isOn && data.hard_skills.length >= HARD_SKILLS_MAX
                return (
                  <button key={skill} type="button"
                    onClick={() => isOn
                      ? updateData({ hard_skills: data.hard_skills.filter((s) => s !== skill) })
                      : addHardSkill(skill)
                    }
                    className="rounded-lg px-3 py-1 text-sm font-medium transition-colors"
                    style={{
                      backgroundColor: isOn ? 'var(--postula-blue)' : 'var(--postula-bg)',
                      color: isOn ? '#fff' : disabled ? 'var(--postula-border)' : 'var(--postula-text)',
                      border: `1px solid ${isOn ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                      cursor: disabled ? 'not-allowed' : 'pointer',
                    }}>
                    {!isOn && <span style={{ color: 'var(--postula-blue)', marginRight: '2px' }}>+</span>}{skill}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  // Step 4: Formación académica
  const renderStep4 = () => (
    <div className="space-y-3">
      {data.education.map((edu, i) => {
        const isCollapsed = collapsedEdus.has(i)
        const summary = [edu.degree, edu.institution].filter(Boolean).join(' / ') || `Formación ${i + 1}`
        return (
          <div key={i} className="rounded-xl overflow-hidden"
            style={{ border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg-card)' }}>
            <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
              onClick={() => toggleCollapse(setCollapsedEdus, i)}>
              <div className="flex items-center gap-2 min-w-0">
                <GraduationCap size={14} style={{ color: 'var(--postula-jade)', flexShrink: 0 }} />
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--postula-text)' }}>{summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <button type="button" onClick={(e) => {
                    e.stopPropagation()
                    updateData({ education: data.education.filter((_, idx) => idx !== i) })
                    removeIndexed(setCollapsedEdus, i)
                  }}
                  className="p-1 rounded-md" style={{ color: 'var(--postula-error-text)' }}>
                  <Trash2 size={14} />
                </button>
                {isCollapsed ? <ChevronDown size={16} style={{ color: 'var(--postula-muted)' }} /> : <ChevronUp size={16} style={{ color: 'var(--postula-muted)' }} />}
              </div>
            </div>
            {!isCollapsed && (
              <div className="px-4 pb-4 space-y-3" style={{ borderTop: '1px solid var(--postula-border)' }}>
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <div>
                    <FieldLabel>Institución</FieldLabel>
                    <input type="text" value={edu.institution} onChange={(e) => updateEdu(i, { institution: e.target.value })}
                      placeholder="Universidad o institución" style={inputCss} />
                  </div>
                  <div>
                    <FieldLabel>Título / Grado</FieldLabel>
                    <input type="text" value={edu.degree} onChange={(e) => updateEdu(i, { degree: e.target.value })}
                      placeholder="ej. Licenciatura en Administración" style={inputCss} />
                  </div>
                </div>
                <div>
                  <FieldLabel>Área / Campo de estudio</FieldLabel>
                  <input type="text" value={edu.field_of_study} onChange={(e) => updateEdu(i, { field_of_study: e.target.value })}
                    placeholder="ej. Finanzas, Informática, Diseño..." style={inputCss} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Inicio</FieldLabel>
                    <input type="month" value={edu.start_date} onChange={(e) => updateEdu(i, { start_date: e.target.value })}
                      style={monthInputCss} />
                  </div>
                  <div>
                    <FieldLabel>Fin</FieldLabel>
                    <input type="month" value={edu.end_date} disabled={edu.is_current}
                      onChange={(e) => updateEdu(i, { end_date: e.target.value })}
                      style={{ ...monthInputCss, opacity: edu.is_current ? 0.4 : 1 }} />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={edu.is_current}
                    onChange={(e) => updateEdu(i, { is_current: e.target.checked, end_date: '' })} />
                  <span className="text-sm" style={{ color: 'var(--postula-muted)' }}>Cursando actualmente</span>
                </label>
              </div>
            )}
          </div>
        )
      })}
      {data.education.length < 3 && (
        <button type="button"
          onClick={() => {
            updateData({ education: [...data.education, { institution: '', degree: '', field_of_study: '', start_date: '', end_date: '', is_current: false }] })
          }}
          className="w-full rounded-xl py-3 text-sm font-medium"
          style={{ border: '2px dashed var(--postula-border)', color: 'var(--postula-blue)' }}>
          + Agregar otra institución ({data.education.length}/3)
        </button>
      )}
    </div>
  )

  // Step 5: Cursos y certificaciones
  const renderStep5 = () => (
    <div className="space-y-3">
      {data.certifications.map((cert, i) => {
        const isCollapsed = collapsedCerts.has(i)
        const summary = [cert.name, cert.issuer].filter(Boolean).join(' / ') || `Certificación ${i + 1}`
        return (
          <div key={i} className="rounded-xl overflow-hidden"
            style={{ border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg-card)' }}>
            <div className="flex items-center justify-between px-4 py-3 cursor-pointer select-none"
              onClick={() => toggleCollapse(setCollapsedCerts, i)}>
              <div className="flex items-center gap-2 min-w-0">
                <Award size={14} style={{ color: '#F59E0B', flexShrink: 0 }} />
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--postula-text)' }}>{summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <button type="button" onClick={(e) => {
                    e.stopPropagation()
                    updateData({ certifications: data.certifications.filter((_, idx) => idx !== i) })
                    removeIndexed(setCollapsedCerts, i)
                  }}
                  className="p-1 rounded-md" style={{ color: 'var(--postula-error-text)' }}>
                  <Trash2 size={14} />
                </button>
                {isCollapsed ? <ChevronDown size={16} style={{ color: 'var(--postula-muted)' }} /> : <ChevronUp size={16} style={{ color: 'var(--postula-muted)' }} />}
              </div>
            </div>
            {!isCollapsed && (
              <div className="px-4 pb-4 space-y-3" style={{ borderTop: '1px solid var(--postula-border)' }}>
                <div className="pt-3">
                  <FieldLabel>Nombre del curso / certificación</FieldLabel>
                  <input type="text" value={cert.name} onChange={(e) => updateCert(i, { name: e.target.value })}
                    placeholder="ej. AWS Solutions Architect" style={inputCss} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <FieldLabel>Emisor / Plataforma</FieldLabel>
                    <input type="text" value={cert.issuer} onChange={(e) => updateCert(i, { issuer: e.target.value })}
                      placeholder="ej. Coursera, Google..." style={inputCss} />
                  </div>
                  <div>
                    <FieldLabel>Fecha de obtención</FieldLabel>
                    <input type="month" value={cert.date_obtained} onChange={(e) => updateCert(i, { date_obtained: e.target.value })}
                      style={monthInputCss} />
                  </div>
                </div>
                {/* Platform chips */}
                <div className="flex flex-wrap gap-1.5">
                  {CERTIFICATION_PLATFORMS.map((p) => (
                    <button key={p} type="button" onClick={() => updateCert(i, { issuer: p })}
                      className="rounded-md px-2 py-0.5 text-xs font-medium transition-colors"
                      style={{
                        backgroundColor: cert.issuer === p ? 'var(--postula-blue-soft)' : 'var(--postula-bg)',
                        color: cert.issuer === p ? 'var(--postula-blue-text)' : 'var(--postula-muted)',
                        border: `1px solid ${cert.issuer === p ? 'var(--postula-blue)' : 'var(--postula-border)'}`,
                      }}>
                      {p}
                    </button>
                  ))}
                </div>
                <div>
                  <FieldLabel>Link de verificación <span style={{ fontWeight: 400, color: 'var(--postula-muted)', fontSize: '0.75rem' }}>(opcional)</span></FieldLabel>
                  <input type="url" value={cert.link} onChange={(e) => updateCert(i, { link: e.target.value })}
                    placeholder="https://coursera.org/verify/..." style={inputCss} />
                </div>
              </div>
            )}
          </div>
        )
      })}
      {data.certifications.length < 6 && (
        <button type="button"
          onClick={() => updateData({ certifications: [...data.certifications, { name: '', issuer: '', date_obtained: '', link: '' }] })}
          className="w-full rounded-xl py-3 text-sm font-medium"
          style={{ border: '2px dashed var(--postula-border)', color: 'var(--postula-blue)' }}>
          + Agregar otra certificación ({data.certifications.length}/6)
        </button>
      )}
    </div>
  )

  // Step 6: Logros y licencias
  const achievementLines = data.achievements.split('\n').map((l) => l.trim()).filter(Boolean)

  const renderStep6 = () => (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-1">
          <FieldLabel>Logros destacados</FieldLabel>
          <CharCount current={data.achievements.length} max={500} />
        </div>
        <textarea value={data.achievements} rows={5}
          onChange={(e) => updateData({ achievements: e.target.value.slice(0, 500) })}
          placeholder={"• Premio al mejor empleado del año (2023)\n• Aumenté las ventas en 35% en Q2 2022\n• Publiqué artículo en revista indexada..."}
          style={textareaCss} />
        {achievementLines.length > 0 && (
          <div className="mt-2 space-y-1">
            {achievementLines.map((line, i) => (
              <div key={i} className="flex items-start gap-2 text-sm py-1 px-3 rounded-lg"
                style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}>
                <Check size={12} className="mt-0.5 shrink-0" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div>
        <FieldLabel>Licencias especiales</FieldLabel>
        <div className="flex gap-2 mb-2">
          <input type="text" value={licName} onChange={(e) => setLicName(e.target.value)}
            placeholder="Nombre de la licencia" style={{ ...inputCss, flex: 2 }} />
          <input type="text" value={licIssuer} onChange={(e) => setLicIssuer(e.target.value)}
            placeholder="Organismo" style={{ ...inputCss, flex: 1.5 }} />
          <input type="text" value={licYear} onChange={(e) => setLicYear(e.target.value)}
            placeholder="Año" style={{ ...inputCss, flex: 0.7 }} />
          <button type="button"
            onClick={() => {
              if (!licName.trim() || data.licenses.length >= 5) return
              const entry = [licName.trim(), licIssuer.trim(), licYear.trim()].filter(Boolean).join(' – ')
              updateData({ licenses: [...data.licenses, entry] })
              setLicName(''); setLicIssuer(''); setLicYear('')
            }}
            disabled={!licName.trim() || data.licenses.length >= 5}
            className="rounded-lg px-3 py-2 text-sm font-semibold"
            style={{ backgroundColor: 'var(--postula-blue)', color: '#fff', whiteSpace: 'nowrap', opacity: !licName.trim() || data.licenses.length >= 5 ? 0.5 : 1 }}>
            + Agregar
          </button>
        </div>
        {data.licenses.length > 0 && (
          <div className="space-y-1">
            {data.licenses.map((lic, i) => (
              <div key={i} className="flex items-center justify-between text-sm px-3 py-2 rounded-lg"
                style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)' }}>
                <span style={{ color: 'var(--postula-text)' }}>{lic}</span>
                <button type="button" onClick={() => updateData({ licenses: data.licenses.filter((_, idx) => idx !== i) })}
                  style={{ color: 'var(--postula-error-text)', flexShrink: 0, marginLeft: '0.5rem' }}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>{data.licenses.length}/5 licencias</p>
      </div>
    </div>
  )

  // Step 7: Habilidades blandas
  const addSoftSkill = () => {
    const tag = softSkillCustomInput.trim()
    if (!tag || data.soft_skills.includes(tag) || data.soft_skills.length >= SOFT_SKILLS_MAX) return
    updateData({ soft_skills: [...data.soft_skills, tag] })
    setSoftSkillCustomInput('')
  }

  const renderStep7 = () => {
    const atMax = data.soft_skills.length >= SOFT_SKILLS_MAX
    return (
      <div className="space-y-5">
        {/* Selected preview */}
        <div className="rounded-xl p-3 min-h-[48px]"
          style={{ border: `2px dashed ${atMax ? 'var(--postula-jade)' : 'var(--postula-border)'}`, backgroundColor: 'var(--postula-bg)' }}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold" style={{ color: 'var(--postula-muted)' }}>
              SELECCIONADAS {data.soft_skills.length}/{SOFT_SKILLS_MAX}
            </p>
            {atMax && <span className="text-xs font-semibold" style={{ color: 'var(--postula-jade)' }}>✓ Máximo alcanzado</span>}
          </div>
          {data.soft_skills.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {data.soft_skills.map((skill) => (
                <span key={skill} className="flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                  style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}>
                  {skill}
                  <button type="button" onClick={() => updateData({ soft_skills: data.soft_skills.filter((s) => s !== skill) })}
                    aria-label={`Eliminar ${skill}`} style={{ cursor: 'pointer', lineHeight: 1 }}>×</button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>Selecciona habilidades de abajo...</p>
          )}
        </div>
        {/* 4-column grid */}
        <div className="grid grid-cols-4 gap-2">
          {SOFT_SKILLS_GRID.map(({ name, emoji }) => {
            const isOn = data.soft_skills.includes(name)
            const disabled = !isOn && atMax
            return (
              <button key={name} type="button"
                onClick={() => {
                  if (disabled) return
                  updateData({ soft_skills: isOn ? data.soft_skills.filter((s) => s !== name) : [...data.soft_skills, name] })
                }}
                className="rounded-xl p-2 text-center transition-all"
                style={{
                  backgroundColor: isOn ? HDR_BG : 'var(--postula-bg-card)',
                  border: `1px solid ${isOn ? HDR_BG : 'var(--postula-border)'}`,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  opacity: disabled ? 0.4 : 1,
                }}>
                <div className="text-lg mb-1">{emoji}</div>
                <p className="text-xs font-medium leading-tight"
                  style={{ color: isOn ? '#fff' : 'var(--postula-text)' }}>
                  {name}
                </p>
              </button>
            )
          })}
        </div>
        {/* Custom add */}
        {!atMax && (
          <div className="flex gap-2">
            <input type="text" value={softSkillCustomInput}
              onChange={(e) => setSoftSkillCustomInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSoftSkill() } }}
              placeholder="Agregar habilidad personalizada..." style={{ ...inputCss, flex: 1 }} />
            <button type="button" onClick={addSoftSkill}
              className="rounded-lg px-4 py-2 text-sm font-medium"
              style={{ backgroundColor: 'var(--postula-jade)', color: '#fff' }}>
              + Agregar
            </button>
          </div>
        )}
      </div>
    )
  }

  // Step 8: Contacto + summary
  const filledLinks = LINK_FIELDS.filter(({ key }) => data[key].trim()).length

  const completionChecklist = [
    { label: 'Perfil básico', done: !!(data.full_name && data.professional_title) },
    { label: 'Experiencia laboral', done: data.experiences.length > 0 },
    { label: 'Retos y soluciones', done: data.challenges.some((c) => (c.challenge ?? '').trim()) },
    { label: 'Hard Skills', done: data.hard_skills.length > 0 },
    { label: 'Formación académica', done: data.education.length > 0 },
    { label: 'Certificaciones', done: data.certifications.length > 0 },
    { label: 'Soft Skills', done: data.soft_skills.length > 0 },
    { label: 'Links de contacto', done: filledLinks > 0 },
  ]

  const renderStep8 = () => (
    <div className="space-y-5">
      {/* Link inputs */}
      <div className="space-y-3">
        <p className="text-xs rounded-lg px-3 py-2" style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)', border: '1px solid var(--postula-blue)' }}>
          💡 Todos los enlaces deben comenzar con <strong>https://</strong> (ej. <em>https://linkedin.com/in/usuario</em>)
        </p>
        {LINK_FIELDS.map(({ key, label, icon, placeholder }) => (
          <div key={key} className="flex items-start gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg text-sm font-bold shrink-0 mt-5"
              style={{ backgroundColor: 'var(--postula-bg)', border: '1px solid var(--postula-border)', color: 'var(--postula-muted)' }}>
              {icon}
            </div>
            <div style={{ flex: 1 }}>
              <FieldLabel>{label}</FieldLabel>
              <input type="url" value={data[key]}
                onChange={(e) => updateData({ [key]: e.target.value } as Partial<WizardData>)}
                placeholder={placeholder} style={inputCss} />
            </div>
          </div>
        ))}
        <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
          {filledLinks} enlace{filledLinks !== 1 ? 's' : ''} agregado{filledLinks !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Completion summary */}
      <div className="rounded-xl p-5"
        style={{ backgroundColor: 'var(--postula-jade-soft)', border: '1px solid var(--postula-jade)' }}>
        <p className="text-sm font-bold mb-3" style={{ color: 'var(--postula-jade-text)' }}>
          🎉 ¡Casi listo! Esto es lo que tenemos de ti
        </p>
        <div className="grid grid-cols-2 gap-2">
          {completionChecklist.map(({ label, done }) => (
            <div key={label} className="flex items-center gap-2 text-sm">
              <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: done ? 'var(--postula-jade)' : 'rgba(0,0,0,0.1)' }}>
                {done ? <Check size={10} color="#fff" /> : <span style={{ fontSize: '8px', color: 'var(--postula-muted)' }}>○</span>}
              </div>
              <span style={{ color: done ? 'var(--postula-jade-text)' : 'var(--postula-muted)', textDecoration: done ? 'none' : 'none' }}>
                {label}
              </span>
            </div>
          ))}
        </div>
        {hasCv && (
          <div className="mt-3 pt-3 text-xs" style={{ borderTop: '1px solid rgba(0,0,0,0.1)', color: 'var(--postula-jade-text)' }}>
            ⚠ Tu CV actual será reemplazado por el nuevo.
          </div>
        )}
      </div>

      {/* Generate error from previous attempt */}
      {phase === 'error' && generateError && (
        <div role="alert" className="rounded-xl p-4 transition-all animate-in fade-in slide-in-from-bottom-2"
          style={{ backgroundColor: 'var(--postula-error-bg)', border: '1px solid var(--postula-error-border)', color: 'var(--postula-error-text)' }}>
          <p className="text-sm font-bold">No se pudo generar el CV</p>
          <p className="mt-1 text-xs opacity-90">{generateError.message}</p>
          {generateError.details && (
            <ul className="mt-3 space-y-2 border-t border-black/10 pt-2">
              {Object.entries(generateError.details).map(([field, errors]) => (
                <li key={field} className="text-xs">
                  <span className="font-bold uppercase tracking-wider opacity-60" style={{ fontSize: '10px' }}>{field}:</span>
                  <div className="flex flex-col gap-0.5 mt-0.5">
                    {errors.map((err, i) => <span key={i}>• {err}</span>)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => setPhase('idle')}
            className="mt-4 w-full rounded-lg bg-black/10 py-2 text-xs font-bold hover:bg-black/20 transition-colors">
            Entendido, volver a editar
          </button>
        </div>
      )}
    </div>
  )

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: return renderStep0()
      case 1: return renderStep1()
      case 2: return renderStep2()
      case 3: return renderStep3()
      case 4: return renderStep4()
      case 5: return renderStep5()
      case 6: return renderStep6()
      case 7: return renderStep7()
      case 8: return renderStep8()
      default: return null
    }
  }

  // ── Result phase ──────────────────────────────────────────────────────────

  const renderResult = () => (
    <div data-testid="cv-wizard"
      style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: HDR_BG }}>
      {/* Narrow header */}
      <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <button type="button" onClick={handleSaveAndExit}
          className="flex items-center gap-2 text-sm font-medium transition-opacity hover:opacity-70"
          style={{ color: 'rgba(255,255,255,0.7)' }}>
          <ChevronLeft size={16} />
          Salir del wizard
        </button>
        <p className="text-sm font-semibold" style={{ color: '#fff' }}>Tu CV generado con IA ✦</p>
        <div />
      </div>
      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-6 py-8 space-y-5">
          {hasCv && (
            <div role="status" className="rounded-xl p-3 text-sm"
              style={{ backgroundColor: 'rgba(234,179,8,0.15)', border: '1px solid rgba(234,179,8,0.4)', color: '#FCD34D' }}>
              ⚠ Tu CV actual será reemplazado al confirmar.
            </div>
          )}
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold" style={{ color: '#fff' }}>Revisa y confirma tu CV</h2>
            <button type="button"
              onClick={() => { setIsEditingResult((v) => !v); setEditedCv(generatedCv) }}
              className="text-sm font-medium px-3 py-1.5 rounded-lg"
              style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff' }}>
              {isEditingResult ? 'Cancelar edición' : 'Editar'}
            </button>
          </div>
          {isEditingResult ? (
            <textarea
              value={editedCv}
              rows={24}
              onChange={(e) => setEditedCv(e.target.value)}
              style={{
                ...textareaCss,
                fontFamily: 'monospace',
                fontSize: '0.8rem',
              }}
            />
          ) : (
            <div
              className="cv-markdown rounded-xl p-6 overflow-y-auto"
              style={{
                backgroundColor: 'var(--postula-bg)',
                color: 'var(--postula-text)',
                border: '1px solid var(--postula-border)',
              }}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {generatedCv}
              </ReactMarkdown>
            </div>
          )}
          {saveFinalError && (
            <p className="text-sm" style={{ color: '#FCA5A5' }}>{saveFinalError}</p>
          )}
          <button type="button" disabled={isSavingFinal} onClick={() => void handleSaveFinal()}
            className="w-full rounded-xl py-3.5 text-sm font-bold"
            style={{ backgroundColor: HDR_JADE, color: '#fff', opacity: isSavingFinal ? 0.7 : 1 }}>
            {isSavingFinal ? 'Guardando...' : '✓ Confirmar y guardar CV'}
          </button>
        </div>
      </div>
    </div>
  )

  // ── Main render ────────────────────────────────────────────────────────────

  if (!isOpen) return null

  if (phase === 'generating' || phase === 'done') {
    return (
      <div data-testid="cv-wizard"
        style={{ height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: HDR_BG }}>
        <CvGenerationScreen done={phase === 'done'} />
      </div>
    )
  }

  if (phase === 'result') return renderResult()

  // ── Normal step layout ──

  return (
    <div data-testid="cv-wizard" style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* ── Dark header ── */}
      <div style={{ backgroundColor: HDR_BG, flexShrink: 0 }}>
        <div className="mx-auto max-w-5xl px-6">
          {/* Row 1: Badge + % */}
          <div className="flex items-center justify-between pt-4 pb-2">
            <button type="button" onClick={handleSaveAndExit}
              className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-opacity hover:opacity-70"
              style={{ backgroundColor: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.1)' }}
              aria-label="Salir del wizard">
              <ChevronLeft size={12} />
              Constructor de CV con IA
            </button>
            <div className="flex items-center gap-2">
              <div className="w-20 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                <div className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${completionPct}%`, backgroundColor: HDR_JADE }} />
              </div>
              <span className="text-xs font-semibold" style={{ color: HDR_JADE }}>{completionPct}% completado</span>
            </div>
          </div>
          {/* Row 2: Title + subtitle */}
          <div className="pb-3">
            <h1 className="text-xl font-bold" style={{ color: '#fff' }}>Construye tu perfil profesional</h1>
            <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.55)' }}>
              Con esta información la IA generará paquetes de CV hiperpersonalizados para cada vacante.
            </p>
          </div>
          {/* Row 3: Step progress */}
          <div className="flex items-start pb-4" style={{ overflowX: 'auto' }}>
            {STEP_LABELS.map((_, i) => {
              const Icon = STEP_ICONS[i]
              const isCompleted = i < currentStep
              const isCurrent = i === currentStep
              return (
                <React.Fragment key={i}>
                  {i > 0 && (
                    <div style={{ flex: 1, height: '2px', marginTop: '14px', backgroundColor: i <= currentStep ? HDR_JADE : 'rgba(255,255,255,0.15)', transition: 'background-color 0.3s', minWidth: '12px' }} />
                  )}
                  <div className="flex flex-col items-center gap-1" style={{ minWidth: '52px' }}>
                    <div className="flex items-center justify-center rounded-full transition-all duration-300"
                      style={{
                        width: '28px', height: '28px',
                        backgroundColor: isCompleted ? HDR_JADE : isCurrent ? '#fff' : 'rgba(255,255,255,0.1)',
                        border: isCurrent ? `2px solid ${HDR_JADE}` : isCompleted ? 'none' : '1px solid rgba(255,255,255,0.2)',
                      }}>
                      {isCompleted
                        ? <Check size={13} color="#fff" />
                        : <Icon size={13} color={isCurrent ? HDR_BG : 'rgba(255,255,255,0.4)'} />
                      }
                    </div>
                    <span className="text-center leading-tight" style={{
                      fontSize: '9px', color: isCurrent ? '#fff' : isCompleted ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.35)',
                      maxWidth: '48px', fontWeight: isCurrent ? 600 : 400,
                    }}>
                      {STEP_SHORT[i]}
                    </span>
                  </div>
                </React.Fragment>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Body: sidebar + content ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar */}
        <div className="flex flex-col shrink-0 overflow-y-auto"
          style={{ width: '220px', backgroundColor: 'var(--postula-bg-card)', borderRight: '1px solid var(--postula-border)' }}>
          <p className="px-4 pt-4 pb-2 text-xs font-bold tracking-widest" style={{ color: 'var(--postula-muted)' }}>PASOS</p>
          <div className="flex-1">
            {STEP_LABELS.map((label, i) => {
              const Icon = STEP_ICONS[i]
              const isActive = i === currentStep
              const isCompleted = i < currentStep
              return (
                <button key={i} type="button"
                  onClick={() => { doSave(i, data); setCurrentStep(i) }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: isActive ? HDR_BG : 'transparent',
                    borderLeft: isActive ? `3px solid ${HDR_JADE}` : '3px solid transparent',
                  }}>
                  <div className="flex items-center justify-center rounded-full shrink-0"
                    style={{
                      width: '22px', height: '22px',
                      backgroundColor: isCompleted ? HDR_JADE : isActive ? 'rgba(255,255,255,0.15)' : 'var(--postula-bg)',
                    }}>
                    {isCompleted
                      ? <Check size={11} color="#fff" />
                      : <Icon size={11} color={isActive ? '#fff' : 'var(--postula-muted)'} />
                    }
                  </div>
                  <span className="text-sm truncate" style={{ color: isActive ? '#fff' : isCompleted ? 'var(--postula-text)' : 'var(--postula-muted)', fontWeight: isActive ? 600 : 400 }}>
                    {label}
                  </span>
                </button>
              )
            })}
          </div>
          {/* Joberto Tip */}
          <div className="m-4 mb-6 flex flex-col gap-1">
            <div
              className="relative rounded-2xl rounded-bl-none px-4 py-3"
              style={{
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                boxShadow: '0 2px 4px rgba(253, 230, 138, 0.4)',
              }}
            >
              <span
                className="absolute -left-[7px] bottom-3 h-0 w-0"
                style={{
                  borderTop: '8px solid transparent',
                  borderBottom: '0px solid transparent',
                  borderRight: '8px solid #FDE68A',
                }}
              />
              <span
                className="absolute -left-[5px] bottom-[14px] h-0 w-0"
                style={{
                  borderTop: '7px solid transparent',
                  borderBottom: '0px solid transparent',
                  borderRight: '7px solid #FFFBEB',
                }}
              />
              <p className="text-xs font-bold mb-1 flex items-center gap-1.5" style={{ color: '#92400E' }}>
                💡 Tip de Joberto
              </p>
              <p className="text-xs leading-relaxed" style={{ color: '#78350F' }}>{STEP_TIPS[currentStep]}</p>
            </div>
            <img
              src="/joberto-quieto.png"
              alt="Joberto"
              className="h-28 w-auto object-contain drop-shadow-lg ml-1"
              style={{ alignSelf: 'flex-start' }}
            />
          </div>
        </div>

        {/* Content area */}
        <div ref={contentRef} className="flex-1 overflow-y-auto" style={{ backgroundColor: 'var(--postula-bg)' }}>
          {isLoadingDraft ? (
            <div className="flex items-center justify-center h-full" aria-label="Cargando progreso...">
              <Loader2 className="animate-spin" size={36} style={{ color: 'var(--postula-blue)' }} />
            </div>
          ) : loadError ? (
            <div className="m-6">
              <div role="alert" className="rounded-xl p-4 text-sm"
                style={{ backgroundColor: 'var(--postula-error-bg)', color: 'var(--postula-error-text)', border: '1px solid var(--postula-error-border)' }}>
                <p className="font-medium">No se pudo cargar el progreso guardado.</p>
                <p className="mt-1 opacity-90">{loadError}</p>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl px-6 py-6">
              {/* Section card */}
              <div className="rounded-2xl overflow-hidden" style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                {/* Card header */}
                <div className="px-6 py-5" style={{ borderBottom: '1px solid var(--postula-border)' }}>
                  <h2 className="text-xl font-bold" style={{ color: 'var(--postula-text)' }}>
                    {STEP_LABELS[currentStep]}
                  </h2>
                  <p className="mt-1 text-sm" style={{ color: 'var(--postula-jade)' }}>
                    {STEP_SUBTITLES[currentStep]}
                  </p>
                </div>
                {/* Card body */}
                <div className="px-6 py-6 space-y-4">
                  {stepWarning && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
                      style={{ backgroundColor: 'var(--postula-warn-bg)', border: '1px solid var(--postula-warn-border)', color: 'var(--postula-warn-text)' }}
                    >
                      <span className="shrink-0 mt-0.5">⚠</span>
                      <span>{stepWarning}</span>
                      <button type="button" onClick={() => setStepWarning(null)} className="ml-auto shrink-0 hover:opacity-70">×</button>
                    </div>
                  )}
                  {renderStepContent()}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Footer ── */}
      {!isLoadingDraft && !loadError && (
        <div className="flex items-center justify-between px-6 py-3 shrink-0 gap-4"
          style={{ backgroundColor: 'var(--postula-bg-card)', borderTop: '1px solid var(--postula-border)' }}>
          {/* Left: Anterior */}
          <div style={{ minWidth: '100px' }}>
            {currentStep > 0 && (
              <button type="button" onClick={goBack}
                className="flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-70"
                style={{ color: 'var(--postula-muted)', border: '1px solid var(--postula-border)' }}>
                <ChevronLeft size={14} />
                Anterior
              </button>
            )}
          </div>
          {/* Center: step counter + save */}
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold" style={{ color: 'var(--postula-muted)' }}>
              {currentStep + 1}/{TOTAL_STEPS}
            </span>
            <button type="button" onClick={handleSaveDraft}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-opacity hover:opacity-70"
              style={{ color: 'var(--postula-text)', border: '1px solid var(--postula-border)' }}>
              {isSavingDraft
                ? <Loader2 size={13} className="animate-spin" />
                : <Save size={13} />
              }
              Guardar borrador
            </button>
          </div>
          {/* Right: Siguiente / Finalizar CV */}
          <div style={{ minWidth: '100px', textAlign: 'right' }}>
            {currentStep < TOTAL_STEPS - 1 ? (
              <button type="button" onClick={goNext}
                className="flex items-center gap-1 rounded-xl px-4 py-2 text-sm font-semibold"
                style={{ backgroundColor: HDR_BG, color: '#fff' }}>
                Siguiente
                <ChevronRight size={14} />
              </button>
            ) : (
              <button type="button" onClick={() => void handleGenerate()}
                className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                style={{ backgroundColor: HDR_JADE, color: '#fff' }}>
                Finalizar CV
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default CvWizard
