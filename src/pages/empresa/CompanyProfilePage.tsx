// src/pages/empresa/CompanyProfilePage.tsx

import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { BadgeCheck, Building2, Globe, Save } from 'lucide-react'
import { toast } from 'sonner'

import { getCompanyProfile, updateCompanyProfile } from '@/lib/api/companyApi'
import type { CompanyProfile, CompanySize } from '@/lib/api/types'

// ── Schema ────────────────────────────────────────────────────────────────────

const COMPANY_SIZES: CompanySize[] = ['1-10', '11-50', '51-200', '201-500', '500+']

const profileSchema = z.object({
  name: z.string().min(1).max(200),
  logo_url: z.string().url({ message: 'URL inválida' }).max(500).or(z.literal('')).optional(),
  description: z.string().max(5000).optional(),
  website: z.string().url({ message: 'URL inválida' }).max(300).or(z.literal('')).optional(),
  size: z.enum(['1-10', '11-50', '51-200', '201-500', '500+', '']).optional(),
  industry: z.string().max(100).optional(),
  mission: z.string().max(2000).optional(),
  vision: z.string().max(2000).optional(),
  rfc: z.string().min(12).max(13).or(z.literal('')).optional(),
})

type ProfileFormValues = z.infer<typeof profileSchema>

// ── Helpers ───────────────────────────────────────────────────────────────────

function toFormValues(profile: CompanyProfile): ProfileFormValues {
  return {
    name: profile.name,
    logo_url: profile.logo_url ?? '',
    description: profile.description ?? '',
    website: profile.website ?? '',
    size: (profile.size ?? '') as ProfileFormValues['size'],
    industry: profile.industry ?? '',
    mission: profile.mission ?? '',
    vision: profile.vision ?? '',
    rfc: '',
  }
}

// ── Page ──────────────────────────────────────────────────────────────────────

const CompanyProfilePage: React.FC = () => {
  const location = useLocation()
  const isWelcome = (location.state as { welcome?: boolean } | null)?.welcome === true

  const [profile, setProfile] = useState<CompanyProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [showWebsiteInput, setShowWebsiteInput] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({ resolver: zodResolver(profileSchema) })

  useEffect(() => {
    getCompanyProfile().then((result) => {
      if (result.ok) {
        setProfile(result.data)
        reset(toFormValues(result.data))
        if(result.data.website) setShowWebsiteInput(true)
      }
      setIsLoading(false)
    })
  }, [reset])

  const onSubmit = async (data: ProfileFormValues) => {
    setIsSaving(true)
    const result = await updateCompanyProfile({
      name: data.name,
      logo_url: data.logo_url || null,
      description: data.description || null,
      website: data.website || null,
      size: (data.size || null) as CompanySize | null,
      industry: data.industry || null,
      mission: data.mission || null,
      vision: data.vision || null,
      rfc: data.rfc || null,
    })
    setIsSaving(false)

    if (result.ok) {
      setProfile(result.data)
      reset(toFormValues(result.data))
      toast.success('Perfil actualizado correctamente.')
    } else {
      toast.error(result.error.message || 'Error al actualizar el perfil.')
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-12 rounded-xl"
              style={{ backgroundColor: 'var(--postula-border)' }}
            />
          ))}
        </div>
      </div>
    )
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      {/* Welcome banner */}
      {isWelcome && (
        <div
          className="mb-6 flex items-center gap-3 rounded-2xl px-5 py-4 text-sm font-medium"
          style={{
            backgroundColor: 'var(--postula-jade-soft)',
            color: 'var(--postula-jade-text)',
            border: '1px solid var(--postula-jade)',
          }}
        >
          <BadgeCheck className="h-5 w-5 shrink-0" />
          ¡Bienvenida tu empresa a Job fAInder! Completa tu perfil para empezar a publicar vacantes.
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Building2 className="h-6 w-6" style={{ color: 'var(--postula-blue)' }} />
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--postula-text)' }}>
            Perfil de empresa
          </h1>
          {profile?.is_verified !== undefined && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={
                profile.is_verified
                  ? { backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }
                  : { backgroundColor: 'var(--postula-border)', color: 'var(--postula-muted)' }
              }
            >
              {profile.is_verified ? (
                <>
                  <BadgeCheck className="h-3 w-3" />
                  Verificada
                </>
              ) : (
                'Sin verificar'
              )}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-5" noValidate>
        {/* Company name */}
        <div>
          <label
            htmlFor="cp-name"
            className="mb-1.5 block text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            Nombre de la empresa *
          </label>
          <input
            id="cp-name"
            type="text"
            placeholder="Acme Corp"
            className={`public-input${errors.name ? ' public-input--error' : ''}`}
            {...register('name')}
          />
          {errors.name && (
            <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
              Campo requerido (máx. 200 caracteres)
            </p>
          )}
        </div>

        {/* Logo URL */}
        <div>
          <label
            htmlFor="cp-logo"
            className="mb-1.5 block text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            URL del logo
          </label>
          <input
            id="cp-logo"
            type="url"
            placeholder="https://cdn.tuempresa.com/logo.png"
            className={`public-input${errors.logo_url ? ' public-input--error' : ''}`}
            {...register('logo_url')}
          />
          {errors.logo_url && (
            <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
              {errors.logo_url.message}
            </p>
          )}
        </div>

        {/* Industry + Size (2 columns) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="cp-industry"
              className="mb-1.5 block text-sm font-medium"
              style={{ color: 'var(--postula-text)' }}
            >
              Industria / Giro
            </label>
            <input
              id="cp-industry"
              type="text"
              placeholder="Tecnología, Manufactura…"
              className={`public-input${errors.industry ? ' public-input--error' : ''}`}
              {...register('industry')}
            />
          </div>
          <div>
            <label
              htmlFor="cp-size"
              className="mb-1.5 block text-sm font-medium"
              style={{ color: 'var(--postula-text)' }}
            >
              Tamaño
            </label>
            <select
              id="cp-size"
              className="public-input"
              {...register('size')}
            >
              <option value="">Seleccionar…</option>
              {COMPANY_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s} empleados
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Website */}
        <div>
          <label
            htmlFor="cp-website"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            <Globe className="h-3.5 w-3.5" />
            Sitio web
          </label>
          
          {showWebsiteInput ? (
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <input
                  id="cp-website"
                  type="url"
                  placeholder="https://tuempresa.com"
                  className={`public-input${errors.website ? ' public-input--error' : ''}`}
                  {...register('website')}
                />
                {errors.website && (
                  <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                    {errors.website.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowWebsiteInput(false)
                  reset({ ...getValues(), website: '' }) // Clear the URL
                }}
                className="shrink-0 rounded-xl px-3 py-2 text-sm font-medium transition-colors"
                style={{ color: 'var(--postula-muted)', border: '1px solid var(--postula-border)', backgroundColor: 'var(--postula-bg)' }}
              >
                No tengo sitio
              </button>
            </div>
          ) : (
            <div className="rounded-2xl p-6 border text-center shadow-sm" style={{ borderColor: 'var(--postula-blue)', backgroundColor: 'var(--postula-blue-soft)' }}>
              <Globe className="mx-auto mb-3 h-8 w-8" style={{ color: 'var(--postula-blue)' }} />
              <p className="text-sm font-bold mb-1" style={{ color: 'var(--postula-blue-text)' }}>
                ¿Tu empresa no cuenta con sitio web?
              </p>
              <p className="text-sm mb-5" style={{ color: 'var(--postula-blue-text)' }}>
                Entra a kaanforge.com y creemos juntos algo perfecto para tu empresa
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href="https://kaanforge.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl px-4 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90 w-full sm:w-auto"
                  style={{ backgroundColor: 'var(--postula-blue)' }}
                >
                  Visitar Kaan Forge Solutions
                </a>
                <button
                  type="button"
                  onClick={() => setShowWebsiteInput(true)}
                  className="rounded-xl px-4 py-2 text-sm font-bold transition-opacity hover:opacity-80 w-full sm:w-auto"
                  style={{ backgroundColor: 'transparent', border: '1px solid var(--postula-blue)', color: 'var(--postula-blue)' }}
                >
                  Ya tengo un sitio
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="cp-description"
            className="mb-1.5 block text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            Descripción / Giro empresarial
          </label>
          <textarea
            id="cp-description"
            rows={4}
            placeholder="Describe a qué se dedica tu empresa…"
            className={`public-input resize-none${errors.description ? ' public-input--error' : ''}`}
            {...register('description')}
          />
        </div>

        {/* Mission */}
        <div>
          <label
            htmlFor="cp-mission"
            className="mb-1.5 block text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            Misión
          </label>
          <textarea
            id="cp-mission"
            rows={3}
            placeholder="Nuestra misión es…"
            className={`public-input resize-none${errors.mission ? ' public-input--error' : ''}`}
            {...register('mission')}
          />
        </div>

        {/* Vision */}
        <div>
          <label
            htmlFor="cp-vision"
            className="mb-1.5 block text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            Visión
          </label>
          <textarea
            id="cp-vision"
            rows={3}
            placeholder="Nuestra visión es…"
            className={`public-input resize-none${errors.vision ? ' public-input--error' : ''}`}
            {...register('vision')}
          />
        </div>

        {/* RFC */}
        <div>
          <label
            htmlFor="cp-rfc"
            className="mb-1.5 block text-sm font-medium"
            style={{ color: 'var(--postula-text)' }}
          >
            RFC
          </label>
          <input
            id="cp-rfc"
            type="text"
            placeholder="XAXX010101000"
            className={`public-input font-mono${errors.rfc ? ' public-input--error' : ''}`}
            maxLength={13}
            {...register('rfc')}
          />
          <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
            Solo para verificación interna, no será público.
          </p>
          {errors.rfc && (
            <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
              El RFC debe tener 12 o 13 caracteres
            </p>
          )}
        </div>

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSaving || !isDirty}
            className="public-btn-primary flex items-center justify-center gap-2 w-full"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CompanyProfilePage
