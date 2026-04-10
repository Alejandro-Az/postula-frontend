import React, { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'

import { getMe, login } from '@/lib/api/authApi'
import { getPublicHomeRoute } from '@/lib/auth/getPublicHomeRoute'
import { useCooldown } from '@/lib/hooks/useCooldown'
import useAuthStore from '@/lib/store/authStore'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

type LoginFormValues = z.infer<typeof loginSchema>

const LoginPublicPage: React.FC = () => {
  const { t } = useTranslation('common')
  const navigate = useNavigate()
  const location = useLocation()

  const setAuth = useAuthStore((s) => s.setAuth)
  const setProfile = useAuthStore((s) => s.setProfile)

  const [logoError, setLogoError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const { cooldown, isCoolingDown, startCooldown } = useCooldown()

  const redirectTo = useMemo(() => {
    const state = location.state as { from?: string } | null
    return state?.from ?? '/inicio'
  }, [location.state])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginFormValues) => {
    if (isCoolingDown) return

    setIsLoading(true)
    setErrorMessage('')

    try {
      const result = await login(data.email, data.password)

      if (!result.ok) {
        switch (result.error.code) {
          case 'AUTH_INVALID':
            setErrorMessage(t('postula.auth.errors.invalidCredentials'))
            break
          case 'AUTH_USER_INACTIVE':
            setErrorMessage(t('postula.auth.errors.accountInactive'))
            break
          case 'AUTH_TOO_MANY_ATTEMPTS': {
            const seconds = result.retryAfter ?? 60
            startCooldown(seconds)
            setErrorMessage(t('postula.auth.errors.tooManyAttempts', { seconds }))
            break
          }
          case 'AUTH_ACCOUNT_LOCKED':
            setErrorMessage(t('postula.auth.errors.accountLocked'))
            break
          default:
            setErrorMessage(result.error.message || t('postula.auth.errors.unexpected'))
        }
        return
      }

      const { access_token, expires_in, user } = result.data

      setAuth(
        {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
          account_type: user.account_type,
        },
        access_token,
        expires_in,
      )

      let destination = getPublicHomeRoute({
        roles: [],
        user: { account_type: user.account_type },
      })
      const meResult = await getMe()
      if (meResult.ok) {
        setProfile(
          {
            id: meResult.data.id,
            name: meResult.data.name,
            email: meResult.data.email,
            username: meResult.data.username,
            account_type: meResult.data.account_type,
          },
          meResult.data.roles,
          meResult.data.permissions,
        )

        destination = getPublicHomeRoute({
          roles: meResult.data.roles,
          user: { account_type: meResult.data.account_type },
        })
      }

      toast.success(t('postula.auth.login.successMessage'))
      navigate(destination ?? redirectTo, { replace: true })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* ── Left panel (desktop only) ─────────────────────────────────────── */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(13,17,23,0.93) 0%, rgba(17,24,39,0.87) 50%, rgba(30,58,95,0.90) 100%), url('https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 w-fit">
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
            Búsqueda y matching de empleo con{' '}
            <span style={{ color: 'var(--postula-jade)' }}>preparación de CV asistida por IA</span>
          </h2>
          <p className="text-xl text-gray-200 font-medium">
            Accede a las mejores oportunidades. Presenta tu mejor versión.
          </p>
          <p className="text-sm text-gray-400 italic">
            Búsqueda adaptada a tu perfil · Paquete de CV con IA · Compatibilidad de vacante vs perfil del aplicante · Matching con empresas
          </p>

          <div className="space-y-3">
            {[
              'Resultados de vacantes con % de compatibilidad',
              'CV adaptado a cada oferta en segundos',
              'Temarios y cursos recomendados relacionados con la vacante',
              'Seguimiento de tus postulaciones',
              'Matching con empresas. No sólo puedes aplicar a vacantes, las empresas podrán ver tu experiencia e interesarse directamente por tí.',
            ].map((feat) => (
              <div key={feat} className="flex items-start gap-3">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: 'var(--postula-jade)' }}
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

      {/* ── Right panel — form ────────────────────────────────────────────── */}
      <div
        className="flex w-full lg:w-1/2 items-center justify-center px-6 py-12"
        style={{ backgroundColor: 'var(--postula-bg)' }}
      >
        <div className="w-full max-w-md">
          {/* Logo — visible on all screen sizes */}
          <div className="mb-8 flex items-center justify-center">
            <Link to="/">
              {logoError ? (
                <span className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--postula-text)' }}>
                  Job f<span style={{ color: 'var(--postula-jade)' }}>AI</span>nder
                </span>
              ) : (
                <img
                  src="/logo-full.png"
                  alt="Job fAInder"
                  className="h-10 object-contain"
                  onError={() => setLogoError(true)}
                />
              )}
            </Link>
          </div>

          <div className="mb-8 text-center">
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
              {t('postula.auth.login.subtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: 'var(--postula-text)' }}
              >
                {t('postula.auth.login.email')}
              </label>
              <input
                id="login-email"
                type="email"
                placeholder={t('postula.auth.login.emailPlaceholder')}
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
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-sm font-medium"
                  style={{ color: 'var(--postula-text)' }}
                >
                  {t('postula.auth.login.password')}
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs transition-colors hover:underline"
                  style={{ color: 'var(--postula-blue)' }}
                >
                  {t('postula.auth.login.forgotPassword')}
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                placeholder={t('postula.auth.login.passwordPlaceholder')}
                className={`public-input${errors.password ? ' public-input--error' : ''}`}
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {t('auth.validation.passwordMin', { count: 1 })}
                </p>
              )}
            </div>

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

            {/* Cooldown alert */}
            {isCoolingDown && !errorMessage && (
              <div
                className="rounded-lg px-4 py-3 text-sm"
                role="status"
                style={{
                  backgroundColor: 'var(--postula-warn-bg)',
                  border: '1px solid var(--postula-warn-border)',
                  color: 'var(--postula-warn-text)',
                }}
              >
                {t('postula.auth.errors.tooManyAttempts', { seconds: cooldown })}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading || isCoolingDown}
              className="public-btn-primary"
            >
              {isLoading
                ? t('postula.auth.login.submitting')
                : t('postula.auth.login.submit')}
            </button>
          </form>

          {/* Register link */}
          <p className="mt-6 text-center text-sm" style={{ color: 'var(--postula-muted)' }}>
            {t('postula.auth.login.noAccount')}{' '}
            <Link
              to="/register"
              className="font-medium hover:underline"
              style={{ color: 'var(--postula-blue)' }}
            >
              {t('postula.auth.login.registerLink')}
            </Link>
          </p>

          {/* Company register link */}
          <p className="mt-3 text-center text-sm" style={{ color: 'var(--postula-muted)' }}>
            ¿Eres empresa?{' '}
            <Link
              to="/register-company"
              className="font-medium hover:underline"
              style={{ color: 'var(--postula-jade)' }}
            >
              Regístrate aquí
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPublicPage
