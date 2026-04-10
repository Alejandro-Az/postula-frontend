// src/pages/public/CandidateProfilePage.tsx

import React, { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { useNavigate, Link } from 'react-router-dom'
import { FileText, MapPin, Sparkles, Mail, Phone, Cog, Eye, X } from 'lucide-react'
import { toast } from 'sonner'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { getProfile, updateProfile, updateVisibility } from '@/lib/api/candidateProfileApi'
import { getCareerAnalysis, getCvText } from '@/lib/api/careerApi'
import type { AvailabilityType, CareerAnalysisCache, CandidateProfile } from '@/lib/api/types'
import useAuthStore from '@/lib/store/authStore'

import PreferredPositionsCard from '@/components/profile/PreferredPositionsCard'
import SatelliteJobsCard from '@/components/profile/SatelliteJobsCard'

// ── Zod schema ────────────────────────────────────────────────────────────────

const profileSchema = z.object({
  location_1: z.string().max(80).optional(),
  location_2: z.string().max(80).optional(),
  location_3: z.string().max(80).optional(),
  open_to_remote: z.enum(['remote', 'onsite', 'both']),
  years_experience: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= 60 && Number.isInteger(Number(v))),
      { message: 'Debe ser un número entero entre 0 y 60' },
    ),
  desired_salary: z
    .string()
    .optional()
    .refine(
      (v) => !v || (!isNaN(Number(v)) && Number(v) >= 0 && Number.isInteger(Number(v))),
      { message: 'Debe ser un número entero positivo' },
    ),
  availability: z.enum(['immediate', 'not_looking', 'from_date']).nullable().optional(),
  availability_date: z.string().nullable().optional(),
})

type ProfileFormValues = z.infer<typeof profileSchema>

const EMPTY_CANDIDATE_PROFILE: CandidateProfile = {
  id: '',
  desired_title: null,
  desired_location: null,
  open_to_remote: false,
  seniority_level: null,
  years_of_experience: null,
  desired_salary: null,
  availability: null,
  available_from: null,
  phone: null,
  has_cv: false,
  cv_word_count: null,
  cv_updated_at: null,
  has_embedding: false,
  is_open_to_work: false,
  created_at: '',
  updated_at: '',
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function toFormValues(profile: CandidateProfile): ProfileFormValues {
  const parts = profile.desired_location
    ? profile.desired_location.split(',').map((s) => s.trim())
    : []
  return {
    location_1: parts[0] || '',
    location_2: parts[1] || '',
    location_3: parts[2] || '',
    open_to_remote: profile.open_to_remote ? 'both' : 'onsite',
    years_experience: profile.years_of_experience != null ? String(profile.years_of_experience) : '',
    desired_salary: profile.desired_salary != null ? String(profile.desired_salary) : '',
    availability: (profile.availability as AvailabilityType) ?? null,
    availability_date: profile.available_from ?? '',
  }
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatProfileValue(value: string | null | undefined, fallback: string): string {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : fallback
}

// ── Sub-components ────────────────────────────────────────────────────────────

const ProfileSkeleton: React.FC = () => (
  <div className="space-y-4" aria-hidden="true">
    {[1, 2, 3, 4].map((i) => (
      <div
        key={i}
        className="animate-pulse rounded-xl p-5 space-y-3"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        <div className="h-3 w-1/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="h-9 rounded-lg" style={{ backgroundColor: 'var(--postula-border)' }} />
      </div>
    ))}
  </div>
)

// ── Page ──────────────────────────────────────────────────────────────────────

const CandidateProfilePage: React.FC = () => {
  const { t } = useTranslation('common')
  const navigate = useNavigate()

  const user = useAuthStore((s) => s.user)

  const [profile, setProfile] = useState<CandidateProfile>(EMPTY_CANDIDATE_PROFILE)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // CV paste state
  const [showPasteCv, setShowPasteCv] = useState(false)
  const [cvText, setCvText] = useState('')
  const [isSavingCv, setIsSavingCv] = useState(false)
  const [isLoadingCvText, setIsLoadingCvText] = useState(false)

  // CV Viewer modal
  const [cvViewerOpen, setCvViewerOpen] = useState(false)
  const [cvViewerText, setCvViewerText] = useState<string | null>(null)
  const [cvViewerLoading, setCvViewerLoading] = useState(false)
  const [cvViewerTab, setCvViewerTab] = useState<'preview' | 'edit'>('preview')

  const handleViewCv = async (opening: boolean) => {
    if (opening) {
      setCvViewerOpen(true)
      setCvViewerLoading(true)
      setCvViewerTab('preview')
      const result = await getCvText()
      setCvViewerLoading(false)
      if (result.ok) setCvViewerText(result.data.cv_text)
      else setCvViewerText(null)
    } else {
      setCvViewerOpen(false)
      setCvViewerText(null)
    }
  }

  // visibility toggle
  const [isOpenToWork, setIsOpenToWork] = useState(false)
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false)

  // career analysis cache
  const [careerCache, setCareerCache] = useState<CareerAnalysisCache | null>(null)
  
  // career tabs
  const [careerTab, setCareerTab] = useState<'preferred' | 'suggestions'>('preferred')

  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      location_1: '',
      location_2: '',
      location_3: '',
      open_to_remote: 'both',
      years_experience: '',
      availability: null,
      availability_date: '',
    },
  })

  const openToRemote = watch('open_to_remote')
  const availability = watch('availability')

  useEffect(() => {
    let cancelled = false
    void getProfile().then((result) => {
      if (cancelled) return
      setIsLoadingProfile(false)
      if (result.ok) {
        setProfile(result.data)
        reset(toFormValues(result.data))
        if (result.data.is_open_to_work !== undefined) {
          setIsOpenToWork(result.data.is_open_to_work)
        }
      } else {
        setLoadError(result.error.message)
      }
    })
    return () => { cancelled = true }
  }, [reset])

  useEffect(() => {
    let cancelled = false
    void getCareerAnalysis().then((result) => {
      if (cancelled) return
      if (result.ok) setCareerCache(result.data)
    })
    return () => { cancelled = true }
  }, [])

  const handleSetVisibility = async (next: boolean) => {
    setIsTogglingVisibility(true)
    const result = await updateVisibility(next)
    setIsTogglingVisibility(false)
    if (result.ok) {
      setIsOpenToWork(result.data.is_open_to_work)
      toast.success(
        result.data.is_open_to_work
          ? 'Ahora eres visible para empresas.'
          : 'Tu perfil ya no es visible para empresas.',
      )
    } else {
      toast.error(result.error.message || 'Error al cambiar visibilidad.')
    }
  }

  const onSubmit = async (data: ProfileFormValues) => {
    setIsSaving(true)
    setSaveSuccess(false)
    setSaveError(null)

    const locs = [data.location_1, data.location_2, data.location_3]
      .map((s) => s?.trim())
      .filter(Boolean)
      .join(', ')

    const payload: Parameters<typeof updateProfile>[0] = {
      desired_location: locs || null,
      open_to_remote: data.open_to_remote === 'onsite' ? false : true,
      years_of_experience: data.years_experience ? parseInt(data.years_experience, 10) : null,
      desired_salary: data.desired_salary ? parseInt(data.desired_salary, 10) : null,
      availability: data.availability ?? null,
      available_from:
        data.availability === 'from_date' ? (data.availability_date || null) : null,
    }

    const result = await updateProfile(payload)
    setIsSaving(false)

    if (result.ok) {
      setProfile(result.data)
      reset(toFormValues(result.data))
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 4000)
      // Auto-disable visibility when the candidate is no longer looking
      if (data.availability === 'not_looking' && isOpenToWork) {
        void handleSetVisibility(false)
      }
    } else {
      if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
        Object.entries(result.error.details).forEach(([field, messages]) => {
          setError(field as keyof ProfileFormValues, { message: messages[0] })
        })
      }
      setSaveError(result.error.message || t('postula.profile.saveError'))
    }
  }

  const handleOpenCvEditor = async () => {
    const opening = !showPasteCv
    setShowPasteCv(opening)
    if (opening && hasCv) {
      setCvText('')
      setIsLoadingCvText(true)
      const result = await getCvText()
      setIsLoadingCvText(false)
      if (result.ok) setCvText(result.data.cv_text)
    } else if (!opening) {
      setCvText('')
    }
  }

  const handleSaveCv = async () => {
    const trimmed = cvText.trim()
    if (!trimmed) return
    setIsSavingCv(true)
    const result = await updateProfile({ cv_text: trimmed })
    setIsSavingCv(false)
    if (result.ok) {
      setProfile(result.data)
      setCvText('')
      setShowPasteCv(false)
      localStorage.setItem('postula_cv_source', 'manual')
      toast.success('CV actualizado correctamente.')
    } else {
      toast.error(result.error.message)
    }
  }

  if (isLoadingProfile) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--postula-text)' }}>
          {t('postula.profile.title')}
        </h1>
        <ProfileSkeleton />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div
          role="alert"
          className="rounded-xl p-4"
          style={{
            backgroundColor: 'var(--postula-error-bg)',
            border: '1px solid var(--postula-error-border)',
            color: 'var(--postula-error-text)',
          }}
        >
          <p className="text-sm font-medium">{t('postula.profile.loadError')}</p>
          <p className="mt-1 text-sm opacity-90">{loadError}</p>
        </div>
      </div>
    )
  }

  const hasCv = profile?.has_cv ?? false
  const cvSource = localStorage.getItem('postula_cv_source')
  const isAiGenerated = hasCv && cvSource === 'ai'
  const isManuallyUploaded = hasCv && cvSource === 'manual'
  const desiredLocationSummary = formatProfileValue(
    profile?.desired_location,
    'Sin preferencia definida',
  )
  const userEmail = user?.email ?? ''
  const userPhone = user?.phone ?? profile?.phone ?? null

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* ── CV Viewer Modal ── */}
      {cvViewerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CV guardado"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
          onClick={(e) => { if (e.target === e.currentTarget) handleViewCv(false) }}
        >
          <div
            className="flex w-full max-w-3xl max-h-[85vh] flex-col rounded-2xl"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          >
            <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: '1px solid var(--postula-border)' }}>
              <h2 className="text-base font-semibold" style={{ color: 'var(--postula-text)' }}>
                CV guardado
              </h2>
              <button
                type="button"
                onClick={() => handleViewCv(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg transition-opacity hover:opacity-70"
                aria-label="Cerrar"
                style={{ color: 'var(--postula-muted)' }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cvViewerLoading ? (
                <p className="text-sm text-center py-8 animate-pulse" style={{ color: 'var(--postula-muted)' }}>
                  Cargando CV...
                </p>
              ) : cvViewerText ? (
                <div className="flex flex-col gap-4">
                  {/* Tabs */}
                  <div className="flex gap-4 border-b border-postula-border mb-4">
                    <button
                      type="button"
                      onClick={() => setCvViewerTab('preview')}
                      className="pb-2 text-sm font-semibold transition-colors relative"
                      style={{
                        color: cvViewerTab === 'preview' ? 'var(--postula-jade)' : 'var(--postula-muted)',
                      }}
                    >
                      Resultado final
                      {cvViewerTab === 'preview' && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-postula-jade rounded-full" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCvViewerTab('edit')}
                      className="pb-2 text-sm font-semibold transition-colors relative"
                      style={{
                        color: cvViewerTab === 'edit' ? 'var(--postula-jade)' : 'var(--postula-muted)',
                      }}
                    >
                      Edición
                      {cvViewerTab === 'edit' && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-postula-jade rounded-full" />
                      )}
                    </button>
                  </div>

                  {cvViewerTab === 'edit' ? (
                    <div className="flex flex-col gap-4">
                      <div className="flex justify-between items-center px-1">
                        <p className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>Edita tu CV antes de enviarlo</p>
                        <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>Puedes usar formato Markdown básico</p>
                      </div>
                      <textarea
                        value={cvViewerText}
                        onChange={(e) => setCvViewerText(e.target.value)}
                        className="public-input font-mono text-xs leading-relaxed resize-y w-full whitespace-pre-wrap rounded-xl border p-4 shadow-sm"
                        style={{ minHeight: '50vh', backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)', borderColor: 'var(--postula-border)' }}
                        aria-label="Editor de CV"
                      />
                    </div>
                  ) : (
                    <div 
                      className="cv-markdown rounded-xl p-6 overflow-y-auto" 
                      style={{ 
                        backgroundColor: 'var(--postula-bg)', 
                        color: 'var(--postula-text)', 
                        border: '1px solid var(--postula-border)',
                        minHeight: '50vh'
                      }}
                    >
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{cvViewerText}</ReactMarkdown>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-center py-8" style={{ color: 'var(--postula-muted)' }}>
                  No se pudo cargar el CV.
                </p>
              )}
            </div>
            {/* Modal footer with save button */}
            {!cvViewerLoading && cvViewerText && (
              <div 
                className="flex items-center justify-end px-6 py-4 shrink-0"
                style={{ borderTop: '1px solid var(--postula-border)' }}
              >
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleViewCv(false)}
                    className="px-6 py-2.5 rounded-xl font-medium text-sm transition-colors hover:opacity-80"
                    style={{ color: 'var(--postula-text)' }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setIsSavingCv(true)
                      const result = await updateProfile({ cv_text: cvViewerText })
                      setIsSavingCv(false)
                      if (result.ok) {
                        setProfile(result.data)
                        toast.success('CV guardado exitosamente.')
                        handleViewCv(false)
                      } else {
                        toast.error(result.error.message || 'Error al guardar el CV.')
                      }
                    }}
                    disabled={isSavingCv}
                    className="public-btn-primary"
                  >
                    {isSavingCv ? 'Guardando...' : 'Guardar Cambios'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ── Hero ── */}
      <section
        className="overflow-hidden rounded-[28px] border p-6 md:p-8"
        style={{
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--postula-dark) 86%, var(--postula-blue) 14%) 0%, color-mix(in srgb, var(--postula-dark) 90%, var(--postula-jade) 10%) 100%)',
          borderColor: 'color-mix(in srgb, var(--postula-blue) 22%, var(--postula-border))',
        }}
      >
        <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
          {/* Left: avatar + info */}
          <div className="flex items-center gap-6 min-w-0 max-w-3xl">
            <div
              className="hidden md:flex h-24 w-24 shrink-0 items-center justify-center rounded-[30px] shadow-inner text-4xl font-bold"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--postula-bg) 95%, transparent)',
                color: 'var(--postula-blue)',
                border: '2px solid rgba(255,255,255,0.1)',
              }}
            >
              {user?.name ? user.name[0].toUpperCase() : userEmail[0]?.toUpperCase() ?? '?'}
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
                {user?.name || userEmail}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/74 md:text-base">
                Configura tus preferencias de búsqueda y genera o carga tu CV.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {userPhone && (
                  <span
                    className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-white/90"
                    style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                  >
                    <Phone size={14} className="mr-2 shrink-0" />
                    {userPhone}
                  </span>
                )}
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-white/90"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <MapPin size={14} className="mr-2 shrink-0" />
                  {desiredLocationSummary}
                </span>
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-white/90"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <Mail size={14} className="mr-2 shrink-0" />
                  {userEmail}
                </span>
              </div>
            </div>
          </div>

          {/* Right: settings shortcut */}
          <div className="shrink-0">
            <Link
              to="/configuracion"
              aria-label="Ir a configuración avanzada"
              className="settings-gear-link inline-flex flex-col items-center justify-center gap-2 rounded-2xl border p-5 transition-colors"
              style={{
                backgroundColor: 'rgba(255,255,255,0.04)',
                borderColor: 'rgba(255,255,255,0.08)',
              }}
            >
              <Cog size={32} className="settings-gear-icon transition-colors" />
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Configuración
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Onboarding banner — shown when there's no CV yet */}
      {!hasCv && (
        <div
          role="status"
          className="rounded-xl p-4 flex items-start gap-3"
          style={{
            backgroundColor: 'var(--postula-warn-bg)',
            border: '1px solid var(--postula-warn-border)',
            color: 'var(--postula-warn-text)',
          }}
        >
          <span className="text-base shrink-0 mt-0.5" aria-hidden="true">⚠</span>
          <div>
            <p className="text-sm font-medium">{t('postula.profile.noCvTitle')}</p>
            <p className="mt-0.5 text-sm opacity-90">{t('postula.profile.noCvMessage')}</p>
          </div>
        </div>
      )}

      {/* ── Form: preferences + CV ── */}
      <form
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        noValidate
        className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.95fr)]"
      >
        {/* ── Columna Izquierda (CV + Puestos) ── */}
        <div className="flex min-w-0 flex-col gap-6 xl:col-start-1 xl:row-start-1">

          {/* CV card */}
          <div
            className="space-y-5 rounded-[28px] p-6 md:p-7"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          >
            <div>
              <div className="mb-4 flex items-center gap-3">
                <div
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue)' }}
                >
                  <FileText size={20} />
                </div>
                <h2 className="text-xl font-semibold leading-none" style={{ color: 'var(--postula-text)' }}>
                  Curriculum Vitae
                </h2>
              </div>
              <p className="mt-1 text-sm leading-6" style={{ color: 'var(--postula-muted)' }}>
                Carga el CV que ya tienes o usa nuestra herramienta de inteligencia artificial en la que te pediremos algunos datos para generar una versión más completa de tu CV.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {/* AI CV button */}
              <button
                type="button"
                onClick={() => navigate('/crear-cv')}
                className="flex flex-col items-start rounded-xl p-4 text-left transition-colors"
                style={{
                  backgroundColor: isAiGenerated ? 'var(--postula-jade-soft)' : 'var(--postula-bg)',
                  border: `1px solid ${isAiGenerated ? 'var(--postula-jade)' : 'var(--postula-border)'}`,
                }}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold" style={{ color: isAiGenerated ? 'var(--postula-jade-text)' : 'var(--postula-text)' }}>
                    <Sparkles size={16} />
                    <span>Crear CV con IA (Recomendada)</span>
                  </div>
                  {isAiGenerated && (
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold leading-none" style={{ color: 'var(--postula-jade-text)' }}>
                        CV cargado
                      </p>
                      {profile?.cv_updated_at && (
                        <p className="text-xs opacity-70 mt-0.5" style={{ color: 'var(--postula-jade-text)' }}>
                          Actualizado el {formatDate(profile.cv_updated_at)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <p
                  className="mt-1 text-xs opacity-80"
                  style={{ color: isAiGenerated ? 'var(--postula-jade-text)' : 'var(--postula-muted)' }}
                >
                  Crea la versión más completa de tu CV
                </p>
              </button>

              {/* Manual CV button */}
              <button
                type="button"
                onClick={() => void handleOpenCvEditor()}
                className="flex flex-col items-start rounded-xl p-4 text-left transition-colors"
                style={{
                  backgroundColor: showPasteCv || isManuallyUploaded ? 'var(--postula-jade-soft)' : 'var(--postula-bg)',
                  border: `1px solid ${showPasteCv || isManuallyUploaded ? 'var(--postula-jade)' : 'var(--postula-border)'}`,
                }}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-medium" style={{ color: showPasteCv || isManuallyUploaded ? 'var(--postula-jade-text)' : 'var(--postula-text)' }}>
                    <FileText size={16} />
                    <span>Cargar CV</span>
                  </div>
                  {isManuallyUploaded && (
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold leading-none" style={{ color: 'var(--postula-jade-text)' }}>
                        CV cargado
                      </p>
                      {profile?.cv_updated_at && (
                        <p className="text-xs opacity-70 mt-0.5" style={{ color: 'var(--postula-jade-text)' }}>
                          Actualizado el {formatDate(profile.cv_updated_at)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <p
                  className="mt-1 text-xs opacity-80"
                  style={{ color: showPasteCv || isManuallyUploaded ? 'var(--postula-jade-text)' : 'var(--postula-muted)' }}
                >
                  Carga el CV que ya tienes
                </p>
              </button>
            </div>

            {/* Ver CV button — only when a CV is already stored */}
            {hasCv && (
              <button
                type="button"
                onClick={() => void handleViewCv(true)}
                className="inline-flex items-center gap-2 self-start rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
                style={{ border: '1px solid var(--postula-border)', color: 'var(--postula-muted)' }}
              >
                <Eye size={14} />
                Ver CV guardado
              </button>
            )}

            {/* Paste CV area */}
            {showPasteCv && (
              <div className="space-y-3 mt-4">
                {isLoadingCvText ? (
                  <div className="flex items-center justify-center py-8 text-sm" style={{ color: 'var(--postula-muted)' }}>
                    <span className="animate-pulse">Cargando CV...</span>
                  </div>
                ) : (
                  <>
                    <textarea
                      value={cvText}
                      onChange={(e) => setCvText(e.target.value)}
                      rows={10}
                      placeholder={t('postula.profile.cvPlaceholder')}
                      className="public-input font-mono text-xs leading-relaxed resize-y"
                      style={{ minHeight: '200px' }}
                      aria-label={t('postula.profile.cvPlaceholder')}
                    />
                    <button
                      type="button"
                      onClick={() => void handleSaveCv()}
                      disabled={isSavingCv || cvText.trim().length === 0}
                      className="public-btn-primary w-full disabled:opacity-50"
                    >
                      {isSavingCv ? 'Guardando CV...' : 'Guardar CV'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* ── Career cards (debajo de CV) ── */}
          <div
            className="rounded-[28px] p-6 lg:p-7"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          >
            {/* Tabs for Career Section */}
            <div className="flex gap-2 mb-6" style={{ borderBottom: '1px solid var(--postula-border)' }}>
              <button
                type="button"
                onClick={() => setCareerTab('preferred')}
                className="px-3 py-2 text-sm font-semibold transition-colors"
                style={{
                  color: careerTab === 'preferred' ? 'var(--postula-jade)' : 'var(--postula-muted)',
                  borderBottom: careerTab === 'preferred' ? '2px solid var(--postula-jade)' : '2px solid transparent',
                }}
              >
                Puestos Preferidos
              </button>
              <button
                type="button"
                onClick={() => setCareerTab('suggestions')}
                className="px-3 py-2 text-sm font-semibold transition-colors"
                style={{
                  color: careerTab === 'suggestions' ? 'var(--postula-jade)' : 'var(--postula-muted)',
                  borderBottom: careerTab === 'suggestions' ? '2px solid var(--postula-jade)' : '2px solid transparent',
                }}
              >
                Sugerencias IA
              </button>
            </div>
            
            <div className="min-h-[250px]">
              {careerTab === 'preferred' && (
                <PreferredPositionsCard
                  initialPositions={careerCache?.preferred_positions ?? null}
                  initialAnalysis={careerCache?.aspirations_analysis ?? null}
                  isStale={careerCache?.is_stale ?? false}
                />
              )}
              {careerTab === 'suggestions' && (
                <SatelliteJobsCard
                  initialJobs={profile?.satellite_jobs ?? careerCache?.satellite_jobs ?? null}
                  isStale={careerCache?.is_stale ?? false}
                />
              )}
            </div>
          </div>

        </div>

        {/* ── Preferences card — right column ── */}
        <div
          className="space-y-4 rounded-[28px] p-6 xl:col-start-2 xl:row-start-1"
          style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
        >
          {/* Header: icon + title inline */}
          <div className="flex items-center gap-3">
            <div
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade)' }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--postula-text)' }}>
                {t('postula.profile.preferencesSection')}
              </h2>
              <p className="text-xs leading-5" style={{ color: 'var(--postula-muted)' }}>
                Ajusta las preferencias que alimentan tu búsqueda y el contexto de matching.
              </p>
            </div>
          </div>

          {/* open_to_remote */}
          <div>
            <label
              htmlFor="open_to_remote"
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--postula-text)' }}
            >
              ¿Prefieres trabajo remoto, presencial o ambos?
            </label>
            <select
              id="open_to_remote"
              {...register('open_to_remote')}
              className="public-input"
              style={{ cursor: 'pointer' }}
            >
              <option value="remote">Solo Home Office (Remoto)</option>
              <option value="onsite">Presencial (En sitio)</option>
              <option value="both">Ambas</option>
            </select>
          </div>

          {/* desired_location — hidden when remote-only */}
          <div
            className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-in-out ${
              openToRemote === 'remote' ? 'grid-rows-[0fr] opacity-0 mt-0' : 'grid-rows-[1fr] opacity-100 mt-4'
            }`}
          >
            <div className="overflow-hidden flex flex-col gap-3">
              <label className="block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                ¿Lugares/ciudades de tu interés? (hasta 3)
              </label>
              <input
                type="text"
                {...register('location_1')}
                placeholder="Ej. CDMX"
                className={`public-input${errors.location_1 ? ' public-input--error' : ''}`}
              />
              <input
                type="text"
                {...register('location_2')}
                placeholder="Ej. Monterrey"
                className={`public-input${errors.location_2 ? ' public-input--error' : ''}`}
              />
              <input
                type="text"
                {...register('location_3')}
                placeholder="Ej. Guadalajara"
                className={`public-input${errors.location_3 ? ' public-input--error' : ''}`}
              />
            </div>
          </div>

          {/* years_experience */}
          <div className="mt-4">
            <label
              htmlFor="years_experience"
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--postula-text)' }}
            >
              Años de experiencia
            </label>
            <input
              id="years_experience"
              type="number"
              min={0}
              max={60}
              {...register('years_experience')}
              placeholder="Ej. 3"
              className={`public-input${errors.years_experience ? ' public-input--error' : ''}`}
            />
            {errors.years_experience && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>
                {errors.years_experience.message}
              </p>
            )}
          </div>

          {/* desired_salary */}
          <div className="mt-4">
            <label
              htmlFor="desired_salary"
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--postula-text)' }}
            >
              Salario deseado mensual (MXN)
            </label>
            <div className="relative">
              <span
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium pointer-events-none"
                style={{ color: 'var(--postula-muted)' }}
              >
                $
              </span>
              <input
                id="desired_salary"
                type="number"
                min={0}
                step={500}
                {...register('desired_salary')}
                placeholder="Ej. 25000"
                className={`public-input${errors.desired_salary ? ' public-input--error' : ''}`}
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
            {errors.desired_salary && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>
                {errors.desired_salary.message}
              </p>
            )}
            <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
              Opcional. Ayuda a la IA a filtrar vacantes con mejor ajuste salarial.
            </p>
          </div>

          {/* availability */}
          <div className="mt-4">
            <label
              htmlFor="availability"
              className="block text-sm font-medium mb-1"
              style={{ color: 'var(--postula-text)' }}
            >
              Disponibilidad
            </label>
            <select
              id="availability"
              {...register('availability')}
              className="public-input"
              style={{ cursor: 'pointer' }}
            >
              <option value="">Sin especificar</option>
              <option value="immediate">Inmediata</option>
              <option value="not_looking">Ya no estoy buscando trabajo</option>
              <option value="from_date">A partir de una fecha</option>
            </select>

            {/* Conditional date input */}
            {availability === 'from_date' && (
              <div className="mt-2">
                <input
                  type="date"
                  {...register('availability_date')}
                  className={`public-input${errors.availability_date ? ' public-input--error' : ''}`}
                />
                {errors.availability_date && (
                  <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>
                    {errors.availability_date.message}
                  </p>
                )}
              </div>
            )}

            {/* Warning when not looking */}
            {availability === 'not_looking' && (
              <p className="mt-2 text-xs rounded-lg px-3 py-2" style={{
                backgroundColor: 'var(--postula-warn-bg)',
                color: 'var(--postula-warn-text)',
                border: '1px solid var(--postula-warn-border)',
              }}>
                Al guardar, tu visibilidad para empresas se desactivará automáticamente.
              </p>
            )}
          </div>

          <hr className="my-6 border-t" style={{ borderColor: 'var(--postula-border)' }} />

          {/* Visibility toggle */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="font-semibold" style={{ color: 'var(--postula-text)' }}>
                Visibilidad para empresas
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isOpenToWork}
                disabled={isTogglingVisibility}
                onClick={() => void handleSetVisibility(!isOpenToWork)}
                className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50"
                style={{
                  backgroundColor: isOpenToWork ? 'var(--postula-jade)' : 'var(--postula-border)',
                }}
              >
                <span
                  className="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  style={{ transform: isOpenToWork ? 'translateX(22px)' : 'translateX(4px)' }}
                />
              </button>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--postula-muted)' }}>
              Cuando estás abierto/a a oportunidades, permites que las empresas de la plataforma te encuentren. Si está apagado, tu perfil es 100% privado.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t" style={{ borderColor: 'var(--postula-border)' }}>
            <button
              type="submit"
              disabled={isSaving}
              className="public-btn-primary w-full"
            >
              {isSaving ? t('postula.profile.saving') : t('postula.profile.save')}
            </button>
            {saveError && (
              <p role="alert" className="mt-3 text-sm text-center" style={{ color: 'var(--postula-error)' }}>
                {saveError}
              </p>
            )}
            {saveSuccess && (
              <p className="mt-3 text-sm text-center" style={{ color: 'var(--postula-jade-text)' }}>
                {t('postula.profile.saveSuccess')}
              </p>
            )}
          </div>

          {/* Link to settings */}
          <div className="pt-2 text-center">
            <Link
              to="/configuracion"
              className="inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-70"
              style={{ color: 'var(--postula-muted)' }}
            >
              <Cog size={12} />
              Configuración de cuenta
            </Link>
          </div>
        </div>
      </form>
    </div>
  )
}

export default CandidateProfilePage
