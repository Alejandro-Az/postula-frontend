// src/pages/public/RegisterCompanyPage.tsx

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'

import { registerCompany } from '@/lib/api/companyApi'
import useAuthStore from '@/lib/store/authStore'

const schema = z
  .object({
    name: z.string().min(2).max(255),
    email: z.string().email(),
    password: z.string().min(12),
    password_confirmation: z.string().min(1),
    company_name: z.string().min(1).max(200),
  })
  .refine((d) => d.password === d.password_confirmation, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirmation'],
  })

type FormValues = z.infer<typeof schema>

const RegisterCompanyPage: React.FC = () => {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormValues) => {
    setIsLoading(true)
    setErrorMessage('')

    try {
      const result = await registerCompany({
        name: data.name,
        email: data.email,
        password: data.password,
        password_confirmation: data.password_confirmation,
        company_name: data.company_name,
      })

      if (!result.ok) {
        setErrorMessage(result.error.message)
        return
      }

      const { access_token, expires_in, user } = result.data

      setAuth(
        { id: user.id, name: user.name, email: user.email, account_type: user.account_type },
        access_token,
        expires_in,
      )

      toast.success('Cuenta de empresa creada correctamente.')
      navigate('/empresa/perfil', {
        replace: true,
        state: { welcome: true },
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* ── Left panel ── */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(13,17,23,0.93) 0%, rgba(26,58,219,0.25) 100%), url('https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <Link to="/" className="flex items-center gap-3 transition-opacity hover:opacity-80">
          <img src="/logo-icon.png" alt="" aria-hidden className="h-10 w-10 rounded-xl object-contain" />
          <span className="text-xl font-bold tracking-tight text-white">
            Job f<span style={{ color: 'var(--postula-jade)' }}>AI</span>nder
          </span>
        </Link>

        <div className="space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight text-white">
            Encuentra al candidato{' '}
            <span style={{ color: 'var(--postula-blue)' }}>correcto.</span>
          </h2>
          <p className="text-lg text-gray-400 leading-relaxed">
            Matching semántico con IA — conecta con candidatos que realmente encajan con tu vacante.
          </p>
          {[
            'Publica vacantes en segundos',
            'Matching semántico con candidatos reales',
            'Solicita CVs directamente desde la plataforma',
          ].map((feat) => (
            <div key={feat} className="flex items-center gap-3">
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                ✓
              </span>
              <span className="text-sm text-gray-300">{feat}</span>
            </div>
          ))}
        </div>

        <p className="text-sm text-gray-600">© {new Date().getFullYear()} Job fAInder</p>
      </div>

      {/* ── Right panel — form ── */}
      <div
        className="flex w-full lg:w-1/2 items-center justify-center px-6 py-12"
        style={{ backgroundColor: 'var(--postula-bg)' }}
      >
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <Link to="/">
              <img src="/logo-full.png" alt="Job fAInder" className="h-10 object-contain" />
            </Link>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
              Registro de empresa
            </h1>
            <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
              Crea tu cuenta empresarial y empieza a publicar vacantes.
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
            {/* Representative name */}
            <div>
              <label htmlFor="reg-name" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                Nombre del representante
              </label>
              <input
                id="reg-name"
                type="text"
                placeholder="Tu nombre completo"
                className={`public-input${errors.name ? ' public-input--error' : ''}`}
                {...register('name')}
              />
              {errors.name && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  Mínimo 2 caracteres
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                Email corporativo
              </label>
              <input
                id="reg-email"
                type="email"
                placeholder="contacto@empresa.com"
                className={`public-input${errors.email ? ' public-input--error' : ''}`}
                {...register('email')}
              />
              {errors.email && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  Email inválido
                </p>
              )}
            </div>

            {/* Company name */}
            <div>
              <label htmlFor="reg-company" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                Nombre de la empresa
              </label>
              <input
                id="reg-company"
                type="text"
                placeholder="Acme Corp"
                className={`public-input${errors.company_name ? ' public-input--error' : ''}`}
                {...register('company_name')}
              />
              {errors.company_name && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  Campo requerido
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                Contraseña
              </label>
              <input
                id="reg-password"
                type="password"
                placeholder="Mínimo 12 caracteres"
                className={`public-input${errors.password ? ' public-input--error' : ''}`}
                {...register('password')}
              />
              {errors.password ? (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  Mínimo 12 caracteres
                </p>
              ) : (
                <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
                  Mínimo 12 caracteres
                </p>
              )}
            </div>

            {/* Password confirmation */}
            <div>
              <label htmlFor="reg-password-confirm" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                Confirmar contraseña
              </label>
              <input
                id="reg-password-confirm"
                type="password"
                placeholder="Repite tu contraseña"
                className={`public-input${errors.password_confirmation ? ' public-input--error' : ''}`}
                {...register('password_confirmation')}
              />
              {errors.password_confirmation && (
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                  {errors.password_confirmation.message}
                </p>
              )}
            </div>

            {/* Error alert */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg px-4 py-3 text-sm"
                style={{
                  backgroundColor: 'var(--postula-error-bg)',
                  border: '1px solid var(--postula-error-border)',
                  color: 'var(--postula-error-text)',
                }}
              >
                {errorMessage}
              </div>
            )}

            <button type="submit" disabled={isLoading} className="public-btn-primary">
              {isLoading ? 'Creando cuenta...' : 'Crear cuenta de empresa'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: 'var(--postula-muted)' }}>
            ¿Buscas trabajo?{' '}
            <Link to="/register" className="font-medium hover:underline" style={{ color: 'var(--postula-blue)' }}>
              Regístrate como candidato
            </Link>
          </p>
          <p className="mt-2 text-center text-sm" style={{ color: 'var(--postula-muted)' }}>
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-medium hover:underline" style={{ color: 'var(--postula-blue)' }}>
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterCompanyPage
