import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { registerInvited } from '@/lib/api/postulaApi'
import useAuthStore from '@/lib/store/authStore'

const registerSchema = z
  .object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z
      .string()
      .min(8)
      .regex(/[A-Z]/)
      .regex(/[a-z]/)
      .regex(/[0-9]/),
    password_confirmation: z.string().min(1),
    invitation_code: z.string().length(32),
    is_open_to_work: z.boolean(),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'mismatch',
    path: ['password_confirmation'],
  })

type RegisterFormValues = z.infer<typeof registerSchema>

const RegisterInvitedPage: React.FC = () => {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const setAuth = useAuthStore((s) => s.setAuth)

  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      invitation_code: searchParams.get('code') ?? '',
      is_open_to_work: true,
    },
  })

  const onSubmit = async (data: RegisterFormValues) => {
    setIsLoading(true)
    setErrorMessage('')

    try {
      const result = await registerInvited({
        invitation_code: data.invitation_code,
        name: data.name,
        email: data.email,
        password: data.password,
        password_confirmation: data.password_confirmation,
        is_open_to_work: data.is_open_to_work,
      })

      if (!result.ok) {
        switch (result.error.code) {
          case 'INVITATION_INVALID':
            setErrorMessage(t('postula.auth.errors.invitationInvalid'))
            break
          case 'VALIDATION_ERROR':
            setErrorMessage(result.error.message)
            break
          default:
            setErrorMessage(result.error.message || t('postula.auth.errors.unexpected'))
        }
        return
      }

      const { access_token, expires_in, user } = result.data

      setAuth(
        { id: user.id, name: user.name, email: user.email },
        access_token,
        expires_in,
      )

      toast.success(t('postula.auth.register.successMessage'))
      navigate('/mi-perfil', { replace: true })
    } catch (err: any) {
      setErrorMessage(err.message || t('postula.auth.errors.unexpected'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* ── Panel izquierdo (solo desktop) ───────────────────────────────── */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(13,17,23,0.93) 0%, rgba(8,61,44,0.88) 50%, rgba(14,159,110,0.18) 100%), url('https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 transition-opacity hover:opacity-80">
          <img
            src="/logo-icon.png"
            alt=""
            aria-hidden="true"
            className="h-10 w-10 rounded-xl object-contain"
          />
          <span className="text-xl font-bold tracking-tight text-white">
            Job f<span style={{ color: 'var(--postula-jade)' }}>AI</span>nder
          </span>
        </Link>

        {/* Headline */}
        <div className="space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight text-white">
            Accede a las mejores oportunidades{' '}
            <span style={{ color: '#0E9F6E' }}>presentando tu mejor versión.</span>
          </h2>
          <p className="text-lg text-gray-400 leading-relaxed">
            Crea tu cuenta, carga tu CV y déjate guiar por nuestra IA experta en el mundo del reclutamiento.
          </p>

          <div className="space-y-3">
            {[
              'Perfil listo en menos de 5 minutos',
              'Preparación personalizada para la vacante: CV especializado, preparación para la entrevista, guía de estudio para que destaques entre los demás postulantes.',
              'Análisis de compatibilidad con tu puesto deseado y sugerencias de cursos y capacitaciones relacionadas.',
              'Sugerencias de puestos que encajan con tu perfil profesional.',
            ].map((feat) => (
              <div key={feat} className="flex items-start gap-3">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: '#0E9F6E' }}
                >
                  ✓
                </span>
                <span className="text-sm text-gray-300">{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom brand line */}
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()} Job fAInder
        </p>
      </div>

      {/* ── Panel derecho — formulario ────────────────────────────────────── */}
      <div
        className="flex w-full lg:w-1/2 items-center justify-center px-6 py-12"
        style={{ backgroundColor: 'var(--postula-bg)' }}
      >
        <div className="w-full max-w-md">
          {/* Logo móvil */}
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <Link to="/">
              <img
                src="/logo-full.png"
                alt="Job fAInder"
                className="h-10 object-contain"
              />
            </Link>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
              {t('postula.auth.register.title')}
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
              {t('postula.auth.register.subtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Name */}
            <div>
              <label
                htmlFor="reg-name"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--postula-text)' }}
              >
                {t('postula.auth.register.name')}
              </label>
              <input
                id="reg-name"
                type="text"
                placeholder={t('postula.auth.register.namePlaceholder')}
                className={`public-input${errors.name ? ' public-input--error' : ''}`}
                {...register('name')}
              />
              {errors.name && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {t('auth.validation.nameMin')}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--postula-text)' }}
              >
                {t('postula.auth.register.email')}
              </label>
              <input
                id="reg-email"
                type="email"
                placeholder={t('postula.auth.register.emailPlaceholder')}
                className={`public-input${errors.email ? ' public-input--error' : ''}`}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {t('auth.validation.emailInvalid')}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--postula-text)' }}
              >
                {t('postula.auth.register.password')}
              </label>
              <input
                id="reg-password"
                type="password"
                placeholder={t('postula.auth.register.passwordPlaceholder')}
                className={`public-input${errors.password ? ' public-input--error' : ''}`}
                {...register('password')}
              />
              {errors.password ? (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {t('postula.auth.validation.passwordRequirements')}
                </p>
              ) : (
                <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
                  {t('postula.auth.register.passwordHint')}
                </p>
              )}
            </div>

            {/* Password confirmation */}
            <div>
              <label
                htmlFor="reg-password-confirm"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--postula-text)' }}
              >
                {t('postula.auth.register.passwordConfirmation')}
              </label>
              <input
                id="reg-password-confirm"
                type="password"
                placeholder={t('postula.auth.register.passwordConfirmationPlaceholder')}
                className={`public-input${errors.password_confirmation ? ' public-input--error' : ''}`}
                {...register('password_confirmation')}
              />
              {errors.password_confirmation && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {t('auth.validation.passwordMismatch')}
                </p>
              )}
            </div>

            {/* Invitation code */}
            <div>
              <label
                htmlFor="reg-code"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--postula-text)' }}
              >
                {t('postula.auth.register.invitationCode')}
              </label>
              <input
                id="reg-code"
                type="text"
                placeholder={t('postula.auth.register.invitationCodePlaceholder')}
                className={`public-input font-mono text-sm${errors.invitation_code ? ' public-input--error' : ''}`}
                {...register('invitation_code')}
              />
              {errors.invitation_code && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {t('postula.auth.validation.invitationCodeLength')}
                </p>
              )}
            </div>

            {/* is_open_to_work */}
            <label
              className="flex cursor-pointer items-start gap-4 rounded-xl p-4 transition-colors"
              style={{
                backgroundColor: 'rgba(14,159,110,0.05)',
                border: '1px solid rgba(14,159,110,0.2)'
              }}
            >
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 shrink-0 rounded"
                style={{ accentColor: '#0E9F6E' }}
                {...register('is_open_to_work')}
              />
              <div className="flex-1">
                <span className="block text-sm font-semibold" style={{ color: '#065F46' }}>
                  🟢 ¡Hazte visible para las empresas!
                </span>
                <span className="mt-1 block text-xs leading-relaxed" style={{ color: '#047857' }}>
                  Activa esta opción para que las empresas puedan encontrarte en sus búsquedas de candidatos. Puedes cambiar esto en cualquier momento desde tu perfil.
                </span>
              </div>
            </label>

            {/* Error alert */}
            {errorMessage && (
              <div
                className="rounded-lg px-4 py-3 text-sm"
                role="alert"
                style={{
                  backgroundColor: 'var(--postula-error-bg)',
                  border: '1px solid var(--postula-error-border)',
                  color: 'var(--postula-error-text)',
                }}
              >
                {errorMessage}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="public-btn-primary"
            >
              {isLoading
                ? t('postula.auth.register.submitting')
                : t('postula.auth.register.submit')}
            </button>
          </form>

          {/* Footer link */}
          <p className="mt-6 text-center text-sm" style={{ color: 'var(--postula-muted)' }}>
            {t('postula.auth.register.alreadyHaveAccount')}{' '}
            <Link
              to="/login"
              className="font-medium hover:underline"
              style={{ color: 'var(--postula-blue)' }}
            >
              {t('postula.auth.register.signIn')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterInvitedPage
