// src/pages/public/LandingPage.tsx
// Landing page pública — tiene su propio header (blanco) y footer (oscuro).
// No usa PublicLayout porque el diseño del header es distinto al shell autenticado.

import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  BrainCircuit,
  Check,
  FileText,
  Heart,
  Linkedin,
  Search,
  Star,
  Twitter,
  Zap,
} from 'lucide-react'

import { getPublicHomeRoute } from '@/lib/auth/getPublicHomeRoute'
import useAuthStore from '@/lib/store/authStore'
import { getFeaturedReviews } from '@/lib/api/reviewsApi'
import type { FeaturedReview } from '@/lib/api/reviewsApi'
import { submitContact } from '@/lib/api/contactApi'
import type { ContactPayload } from '@/lib/api/contactApi'

// ── Header de la landing (blanco, sticky) ────────────────────────────────────

const LandingHeader: React.FC = () => {
  const [scrolled, setScrolled] = useState(false)
  const user = useAuthStore((s) => s.user)
  const roles = useAuthStore((s) => s.roles)
  const isAuthenticated = user !== null
  const homeRoute = getPublicHomeRoute({ user, roles }) ?? '/inicio'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header
      className="fixed left-0 right-0 top-0 z-50 transition-shadow duration-200"
      style={{
        backgroundColor: '#ffffff',
        borderBottom: scrolled ? '1px solid #E5E7EB' : '1px solid transparent',
        boxShadow: scrolled ? '0 1px 8px rgba(0,0,0,0.06)' : 'none',
      }}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center">
          <img
            src="/logo-full.png"
            alt="Job fAInder"
            className="h-8 w-auto object-contain"
          />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-8 md:flex">
          <button
            onClick={() => scrollTo('como-funciona')}
            className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
          >
            Cómo funciona
          </button>
          <button
            onClick={() => scrollTo('planes')}
            className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
          >
            Planes
          </button>
          <Link
            to="/buscar"
            className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
          >
            Buscar empleos
          </Link>
        </nav>

        {/* CTA */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <Link
              to={homeRoute}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#1A56DB' }}
            >
              Ir a mi panel →
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden text-sm font-medium text-gray-700 transition-colors hover:text-gray-900 md:block"
              >
                Iniciar sesión
              </Link>
              <Link
                to="/register"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: '#0E9F6E' }}
              >
                Empezar gratis
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

// ── Sección Hero ──────────────────────────────────────────────────────────────

const HeroSection: React.FC = () => {
  const [query, setQuery] = useState('')

  return (
    <section
      className="relative flex min-h-screen items-center justify-center px-4 pt-20"
      style={{
        backgroundImage: 'linear-gradient(160deg, rgba(13,17,23,0.9) 0%, rgba(15,23,42,0.85) 40%, rgba(30,41,74,0.9) 70%, rgba(13,17,23,0.95) 100%), url("https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=2850&q=80")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Dot pattern overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Gradient glows */}
      <div
        className="pointer-events-none absolute left-1/4 top-1/4 h-80 w-80 rounded-full opacity-10 blur-3xl"
        style={{ backgroundColor: '#1A56DB' }}
      />
      <div
        className="pointer-events-none absolute bottom-1/4 right-1/4 h-64 w-64 rounded-full opacity-10 blur-3xl"
        style={{ backgroundColor: '#0E9F6E' }}
      />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium"
          style={{
            backgroundColor: 'rgba(14,159,110,0.15)',
            border: '1px solid rgba(14,159,110,0.3)',
            color: '#34D399',
          }}
        >
          <Zap className="h-3.5 w-3.5" />
          Matching semántico con IA
        </div>

        {/* Headline */}
        <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight text-white md:text-5xl lg:text-6xl">
          Encuentra el trabajo correcto.{' '}
          <span style={{ color: '#0E9F6E' }}>No el primero que aparece.</span>
        </h1>

        <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-gray-400">
          Búsqueda y matching de empleo con preparación de CV asistida por IA<br/>
          Accede a las mejores oportunidades. Presenta tu mejor versión.
        </p>

        {/* Search bar */}
        <div className="mx-auto mb-6 max-w-2xl">
          <div className="flex overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex flex-1 items-center gap-3 px-5 py-1">
              <Search className="h-5 w-5 shrink-0 text-gray-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ej. desarrollador React remoto senior..."
                className="flex-1 py-3 text-base text-gray-900 placeholder-gray-400 outline-none"
              />
            </div>
            <Link
              to={query.trim() ? `/buscar?q=${encodeURIComponent(query.trim())}` : '/buscar'}
              className="m-2 shrink-0 rounded-xl px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#0E9F6E' }}
            >
              Buscar
            </Link>
          </div>
        </div>

        {/* Search pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm text-gray-500">Prueba con:</span>
          {['Desarrollador React', 'Marketing Digital', 'Diseñador UX/UI', 'Data Analyst'].map(
            (term) => (
              <Link
                key={term}
                to={`/buscar?q=${encodeURIComponent(term)}`}
                className="rounded-full px-3 py-1 text-sm text-gray-300 transition-colors hover:text-white"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                {term}
              </Link>
            ),
          )}
        </div>

        {/* Stats */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-10 border-t pt-10"
          style={{ borderColor: 'rgba(255,255,255,0.08)' }}
        >
          {[
            { label: 'Vacantes activas', value: '10,000+' },
            { label: 'Match score honesto', value: '100%' },
            { label: 'Usuarios satisfechos', value: '5,000+' },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-3xl font-extrabold text-white">{value}</p>
              <p className="mt-1 text-sm text-gray-500">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Sección Cómo funciona ─────────────────────────────────────────────────────

const STEPS = [
  {
    icon: Search,
    title: 'Describe lo que buscas',
    desc: 'Escribe las palabras clave de la vacante o actividad que te interesa. Por ejemplo: Legal, Programación, Supervisor, Limpieza, Mecánico, etc.',
    color: '#1A56DB',
    bg: '#0F1F3D',
  },
  {
    icon: BrainCircuit,
    title: 'Búsqueda asistida con IA',
    desc: 'Nuestro motor analiza el significado de tu búsqueda, investiga en nuestras vacantes y en la red, mostrándote las opciones que tienen un mayor porcentaje de compatibilidad con tu perfil basándose en preparación académica, certificaciones, hard & soft skills y experiencia profesional.',
    color: '#0E9F6E',
    bg: '#083D2C',
  },
  {
    icon: FileText,
    title: 'Postula con tu mejor versión',
    desc: 'Una vez que encuentres LA OPORTUNIDAD, genera un CV adaptado a la vacante, resaltando en tu perfil, lo que los reclutadores buscan; además de entregar recomendaciones de temas y cursos que fortalezcan tu candidatura.',
    color: '#1A56DB',
    bg: '#0F1F3D',
  },
  {
    icon: Heart,
    title: 'Activa el Matching en tu perfil',
    desc: 'Ahora los reclutadores podrán ver tu experiencia e interesarse en tí para sus vacantes, desliza hacia la derecha si te interesa, a la izquierda si pasas de la vacante.',
    color: '#E02424',
    bg: '#3F121C',
  },
]

const ComoFuncionaSection: React.FC = () => (
  <section id="como-funciona" className="py-24" style={{ backgroundColor: '#F9FAFB' }}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-16 text-center">
        <h2 className="text-4xl font-extrabold" style={{ color: '#111827' }}>
          ¿Cómo funciona?
        </h2>
        <p className="mt-4 text-lg" style={{ color: '#6B7280' }}>
          Estás a sólo 3 pasos de encontrar las mejores oportunidades disponibles para tu crecimiento profesional.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, desc, color, bg }, i) => (
          <div
            key={title}
            className="relative rounded-2xl p-8"
            style={{ backgroundColor: bg, border: `1px solid ${color}22` }}
          >
            <span
              className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${color}22` }}
            >
              <Icon className="h-6 w-6" style={{ color }} />
            </span>
            <span
              className="absolute right-6 top-6 text-6xl font-black opacity-10 select-none"
              style={{ color }}
            >
              {i + 1}
            </span>
            <h3 className="mb-3 text-xl font-bold text-white">{title}</h3>
            <p className="text-sm leading-relaxed" style={{ color: '#9CA3AF' }}>
              {desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  </section>
)

// ── Sección Planes ────────────────────────────────────────────────────────────

const PLANS = [
  {
    name: 'Gratis',
    price: '$0',
    period: '/mes',
    desc: 'Para empezar a explorar',
    popular: false,
    features: [
      '10 búsquedas por día',
      'Match score básico',
      'Guardar hasta 20 vacantes',
      'Perfil de candidato',
    ],
    cta: 'Empezar gratis',
    to: '/register',
    accent: false,
  },
  {
    name: 'Pro',
    price: '$299',
    period: '/mes',
    desc: 'Para quienes buscan activamente',
    popular: true,
    features: [
      'Búsquedas ilimitadas',
      'Match score avanzado',
      'Vacantes ilimitadas guardadas',
      '3 paquetes de CV por mes',
      'Carta de presentación con IA',
      'Guía de entrevista personalizada',
    ],
    cta: 'Empezar con Pro',
    to: '/register',
    accent: true,
  },
  {
    name: 'Pro Anual',
    price: '$2,490',
    period: '/año',
    desc: 'Ahorra 30% vs mensual',
    popular: false,
    features: [
      'Todo lo de Pro',
      'Búsquedas ilimitadas',
      'Paquetes de CV ilimitados',
      'Soporte prioritario',
      'Acceso anticipado a nuevas funciones',
    ],
    cta: 'Elegir Pro Anual',
    to: '/register',
    accent: false,
  },
]

const PlanesSection: React.FC = () => (
  <section id="planes" className="py-24" style={{ backgroundColor: '#ffffff' }}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-16 text-center">
        <h2 className="text-4xl font-extrabold" style={{ color: '#111827' }}>
          Planes
        </h2>
        <p className="mt-4 text-lg" style={{ color: '#6B7280' }}>
          Comienza gratis. Invierte en tu futuro en cualquier momento.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className="relative flex flex-col rounded-2xl p-8"
            style={{
              backgroundColor: plan.accent ? '#111827' : '#ffffff',
              border: plan.accent ? '2px solid #1A56DB' : '1px solid #E5E7EB',
              boxShadow: plan.accent ? '0 8px 40px rgba(26,86,219,0.2)' : '0 1px 4px rgba(0,0,0,0.06)',
            }}
          >
            {plan.popular && (
              <span
                className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full px-4 py-1 text-xs font-bold text-white"
                style={{ backgroundColor: '#1A56DB' }}
              >
                Más popular
              </span>
            )}

            <div className="mb-6">
              <h3
                className="text-lg font-bold"
                style={{ color: plan.accent ? '#F9FAFB' : '#111827' }}
              >
                {plan.name}
              </h3>
              <p className="mt-1 text-sm" style={{ color: plan.accent ? '#9CA3AF' : '#6B7280' }}>
                {plan.desc}
              </p>
            </div>

            <div className="mb-8 flex items-end gap-1">
              <span
                className="text-5xl font-extrabold"
                style={{ color: plan.accent ? '#ffffff' : '#111827' }}
              >
                {plan.price}
              </span>
              <span className="mb-1 text-sm" style={{ color: plan.accent ? '#9CA3AF' : '#6B7280' }}>
                {plan.period}
              </span>
            </div>

            <ul className="mb-8 flex-1 space-y-3">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: '#0E9F6E' }}
                  >
                    ✓
                  </span>
                  <span
                    className="text-sm"
                    style={{ color: plan.accent ? '#D1D5DB' : '#374151' }}
                  >
                    {f}
                  </span>
                </li>
              ))}
            </ul>

            <Link
              to={plan.to}
              className="block rounded-xl py-3 text-center text-sm font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: plan.accent ? '#1A56DB' : '#F3F4F6',
                color: plan.accent ? '#ffffff' : '#111827',
              }}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </div>
  </section>
)

// ── Sección CTA ───────────────────────────────────────────────────────────────

const CtaSection: React.FC = () => (
  <section
    className="relative overflow-hidden py-24"
    style={{
      backgroundImage: 'linear-gradient(135deg, rgba(6,95,70,0.85) 0%, rgba(14,159,110,0.8) 50%, rgba(5,150,105,0.9) 100%), url("https://images.unsplash.com/photo-1519389950473-47ba0277781c?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundBlendMode: 'multiply',
    }}
  >
    <div
      className="pointer-events-none absolute inset-0 opacity-10"
      style={{
        backgroundImage:
          'radial-gradient(circle, rgba(255,255,255,0.3) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    />
    <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
      <h2 className="mb-4 text-4xl font-extrabold leading-tight text-white">
        Es momento de encontrar tu próximo trabajo, o ¿le tienes miedo al éxito?</h2>
      <p className="mb-10 text-lg text-green-100">
        Accede a las mejores oportunidades con una preparación inteligente.<br />
        Crea tu perfil gratis y comienza a aplicar a la vacante ideal.
      </p>
      <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
        <Link
          to="/register"
          className="rounded-xl bg-white px-8 py-3.5 text-sm font-bold transition-opacity hover:opacity-90"
          style={{ color: '#065F46' }}
        >
          Empezar gratis
        </Link>
        <button
          onClick={() => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })}
          className="rounded-xl border border-white/40 px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
        >
          Ver cómo funciona
        </button>
      </div>
    </div>
  </section>
)

// ── Reviews section (FE-17) ────────────────────────────────────────────────────

const ReviewsSection: React.FC = () => {
  const [reviews, setReviews] = useState<FeaturedReview[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    void getFeaturedReviews().then((result) => {
      if (result.ok) setReviews(result.data)
      setLoaded(true)
    })
  }, [])

  if (!loaded || reviews.length === 0) return null

  return (
    <section className="py-20" style={{ backgroundColor: '#F9FAFB' }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Lo que dicen nuestros usuarios
          </h2>
          <p className="mt-3 text-lg" style={{ color: '#6B7280' }}>
            Experiencias reales de personas que encontraron su trabajo con Job fAInder
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review) => (
            <div
              key={review.public_id}
              className="rounded-2xl p-6 space-y-4"
              style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB' }}
            >
              {/* Stars */}
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={14}
                    fill={s <= review.rating ? '#0E9F6E' : 'none'}
                    stroke={s <= review.rating ? '#0E9F6E' : '#D1D5DB'}
                  />
                ))}
              </div>

              <p className="text-sm leading-relaxed" style={{ color: '#374151' }}>
                "{review.content}"
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ── Contact section (FE-16) ────────────────────────────────────────────────────

const contactSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  subject: z.string().min(1).max(150),
  message: z.string().min(1).max(2000),
})
type ContactFormValues = z.infer<typeof contactSchema>

const ContactSection: React.FC = () => {
  const contactRef = useRef<HTMLElement>(null)
  const [sent, setSent] = useState(false)
  const [rateLimited, setRateLimited] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  })

  const messageValue = watch('message', '')

  const onSubmit = async (data: ContactFormValues) => {
    setRateLimited(false)
    setServerError(null)
    const result = await submitContact(data as ContactPayload)
    if (result.ok) {
      setSent(true)
    } else if (result.error.code === 'RATE_LIMIT_EXCEEDED') {
      setRateLimited(true)
    } else {
      setServerError(result.error.message)
    }
  }

  return (
    <section
      id="contacto"
      ref={contactRef}
      className="py-20"
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">Contacto</h2>
          <p className="mt-3 text-lg" style={{ color: '#6B7280' }}>
            ¿Preguntas o sugerencias? Joberto está feliz de leerte.
          </p>
        </div>

        {sent ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl p-6"
            style={{ backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0' }}
          >
            <Check size={20} className="shrink-0 mt-0.5" style={{ color: '#0E9F6E' }} />
            <div>
              <p className="font-semibold" style={{ color: '#065F46' }}>
                Tu mensaje fue enviado.
              </p>
              <p className="text-sm mt-1" style={{ color: '#047857' }}>
                Te respondemos en menos de 48 horas.
              </p>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(onSubmit)(e)}
            noValidate
            className="space-y-5 rounded-2xl p-8"
            style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB' }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              {/* Name */}
              <div>
                <label htmlFor="contact-name" className="block text-sm font-medium mb-1 text-gray-700">
                  Nombre
                </label>
                <input
                  id="contact-name"
                  type="text"
                  {...register('name')}
                  placeholder="Tu nombre"
                  className={`public-input${errors.name ? ' public-input--error' : ''}`}
                  style={{ backgroundColor: '#ffffff', color: '#111827' }}
                />
                {errors.name && (
                  <p className="mt-1 text-xs" style={{ color: '#DC2626' }}>Campo requerido (máx. 100 caracteres)</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium mb-1 text-gray-700">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  {...register('email')}
                  placeholder="tucorreo@ejemplo.com"
                  className={`public-input${errors.email ? ' public-input--error' : ''}`}
                  style={{ backgroundColor: '#ffffff', color: '#111827' }}
                />
                {errors.email && (
                  <p className="mt-1 text-xs" style={{ color: '#DC2626' }}>Email inválido</p>
                )}
              </div>
            </div>

            {/* Subject */}
            <div>
              <label htmlFor="contact-subject" className="block text-sm font-medium mb-1 text-gray-700">
                Asunto
              </label>
              <input
                id="contact-subject"
                type="text"
                {...register('subject')}
                placeholder="¿En qué podemos ayudarte?"
                className={`public-input${errors.subject ? ' public-input--error' : ''}`}
                style={{ backgroundColor: '#ffffff', color: '#111827' }}
              />
              {errors.subject && (
                <p className="mt-1 text-xs" style={{ color: '#DC2626' }}>Campo requerido (máx. 150 caracteres)</p>
              )}
            </div>

            {/* Message */}
            <div>
              <label htmlFor="contact-message" className="block text-sm font-medium mb-1 text-gray-700">
                Mensaje
              </label>
              <textarea
                id="contact-message"
                {...register('message')}
                rows={5}
                maxLength={2000}
                placeholder="Cuéntanos tu consulta..."
                className={`public-input resize-none${errors.message ? ' public-input--error' : ''}`}
                style={{ backgroundColor: '#ffffff', color: '#111827' }}
              />
              <p className="mt-1 text-right text-xs" style={{ color: '#6B7280' }}>
                {messageValue.length}/2000
              </p>
              {errors.message && (
                <p className="text-xs" style={{ color: '#DC2626' }}>Campo requerido (máx. 2000 caracteres)</p>
              )}
            </div>

            {rateLimited && (
              <p role="alert" className="text-sm" style={{ color: '#DC2626' }}>
                Enviaste demasiados mensajes. Intenta más tarde.
              </p>
            )}

            {serverError && (
              <p role="alert" className="text-sm" style={{ color: '#DC2626' }}>{serverError}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl py-3 text-sm font-semibold text-white transition-opacity disabled:opacity-50 hover:opacity-90"
              style={{ backgroundColor: '#1A56DB' }}
            >
              {isSubmitting ? 'Enviando...' : 'Enviar mensaje'}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

// ── Footer ─────────────────────────────────────────────────────────────────────

const LandingFooter: React.FC = () => (
  <footer style={{ backgroundColor: '#111827' }}>
    <div className="mx-auto max-w-7xl px-4 pt-16 pb-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
        {/* Brand — ocupa 2 columnas en lg */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center gap-3">
            <img src="/logo-icon.png" alt="" aria-hidden className="h-9 w-9 object-contain" />
            <span className="text-lg font-bold text-white">
              Job f<span style={{ color: '#0E9F6E' }}>AI</span>nder
            </span>
          </div>
          <p className="mb-6 max-w-xs text-sm leading-relaxed" style={{ color: '#6B7280' }}>
            Búsqueda y matching de empleo con preparación de CV asistida por IA<br/>
            Accede a las mejores oportunidades. Presenta tu mejor versión.
          </p>
          {/* Social icons */}
          <div className="flex gap-3">
            {[
              { Icon: Twitter, label: 'Twitter' },
              { Icon: Linkedin, label: 'LinkedIn' },
              { Icon: Star, label: 'GitHub' },
            ].map(({ Icon, label }) => (
              <span
                key={label}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:text-white"
                style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                aria-label={label}
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>

        {/* Servicios */}
        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-400">
            Servicios
          </h4>
          <ul className="space-y-3">
            {[
              { label: 'Búsqueda de empleos', to: '/buscar' },
              { label: 'Paquete de CV', to: '/buscar' },
              { label: 'Guardados', to: '/buscar' },
              { label: 'Matching de empresas', to: '/buscar' },
              { label: 'Publicación de vacantes', to: '/buscar' },
            ].map((item) => (
              <li key={item.label}>
                <Link
                  to={item.to}
                  className="text-sm transition-colors hover:text-white"
                  style={{ color: '#6B7280' }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Empresa */}
        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-400">
            Empresa
          </h4>
          <ul className="space-y-3">
            <li>
              <span className="cursor-default text-sm" style={{ color: '#6B7280' }}>
                Acerca de nosotros
              </span>
            </li>
            <li>
              <a
                href="#contacto"
                className="text-sm transition-colors hover:text-white"
                style={{ color: '#6B7280' }}
              >
                Contacto
              </a>
            </li>
          </ul>
        </div>

        {/* Legal */}
        <div>
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-gray-400">
            Legal
          </h4>
          <ul className="space-y-3">
            {['Privacidad', 'Términos de uso', 'Cookies'].map((item) => (
              <li key={item}>
                <span className="cursor-default text-sm" style={{ color: '#6B7280' }}>
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div
        className="mt-12 flex flex-col items-center justify-between gap-4 pt-8 md:flex-row"
        style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
      >
        <p className="text-sm" style={{ color: '#4B5563' }}>
          © {new Date().getFullYear()} Job fAInder. Hecho con{' '}
          <span style={{ color: '#0E9F6E' }}>♥</span> para hispanohablantes.
        </p>
        <p className="text-xs" style={{ color: '#374151' }}>
          Búsqueda semántica · IA · Match score honesto
        </p>
      </div>
    </div>
  </footer>
)

// ── Página completa ────────────────────────────────────────────────────────────

const LandingPage: React.FC = () => (
  <>
    <LandingHeader />
    <HeroSection />
    <ComoFuncionaSection />
    <ReviewsSection />
    <PlanesSection />
    <CtaSection />
    <ContactSection />
    <LandingFooter />
  </>
)

export default LandingPage
