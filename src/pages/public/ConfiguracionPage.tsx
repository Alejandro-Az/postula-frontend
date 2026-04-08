// src/pages/public/ConfiguracionPage.tsx

import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowLeft, Lock, User, ChevronDown, Shield, Bell, Loader2 } from 'lucide-react'

import {
  changePassword,
  deleteAccount,
  updateSettings,
  getProfile,
  updateVisibility,
} from '@/lib/api/candidateProfileApi'
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState'
import useAuthStore from '@/lib/store/authStore'

// ── Schemas ────────────────────────────────────────────────────────────────────

const accountSchema = z.object({
  name: z.string().min(1, 'Campo requerido').max(120),
  phone: z.string().max(30).optional(),
})
type AccountFormValues = z.infer<typeof accountSchema>

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Campo requerido'),
    new_password: z.string().min(8, 'Mínimo 8 caracteres'),
    new_password_confirmation: z.string().min(1, 'Campo requerido'),
  })
  .refine((d) => d.new_password === d.new_password_confirmation, {
    message: 'Las contraseñas no coinciden',
    path: ['new_password_confirmation'],
  })
type PasswordFormValues = z.infer<typeof passwordSchema>

// ── DeleteAccountModal ─────────────────────────────────────────────────────────

interface DeleteAccountModalProps {
  userEmail: string
  onClose: () => void
  onDeleted: () => void
}

const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({ userEmail, onClose, onDeleted }) => {
  const [emailInput, setEmailInput] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const canConfirm = emailInput === userEmail

  const handleConfirm = async () => {
    setIsDeleting(true)
    const result = await deleteAccount()
    setIsDeleting(false)
    if (result.ok) {
      onDeleted()
    } else {
      toast.error(result.error.message)
      onClose()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 space-y-4"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        <h2 id="delete-modal-title" className="text-lg font-bold" style={{ color: 'var(--postula-text)' }}>
          ¿Eliminar tu cuenta?
        </h2>
        <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
          Esta acción es irreversible. Se eliminarán tu perfil, CV, vacantes guardadas y paquetes de CV generados.
          Tu cuenta permanecerá activa 48 horas antes de ser borrada definitivamente.
        </p>
        <div>
          <label
            htmlFor="delete-email-confirm"
            className="block text-sm font-medium mb-1"
            style={{ color: 'var(--postula-text)' }}
          >
            Escribe tu email <strong>{userEmail}</strong> para confirmar
          </label>
          <input
            id="delete-email-confirm"
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder={userEmail}
            className="public-input"
            autoComplete="off"
          />
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-80"
            style={{
              border: '1px solid var(--postula-border)',
              color: 'var(--postula-text)',
              backgroundColor: 'var(--postula-bg)',
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={!canConfirm || isDeleting}
            className="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
            style={{ backgroundColor: 'var(--postula-error)' }}
          >
            {isDeleting ? 'Eliminando...' : 'Eliminar mi cuenta'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Collapsible ────────────────────────────────────────────────────────────────

interface CollapsibleProps {
  icon: React.ReactNode
  title: string
  subtitle?: string
  defaultOpen?: boolean
  children: React.ReactNode
  accent?: string
}

const Collapsible: React.FC<CollapsibleProps> = ({
  icon,
  title,
  subtitle,
  defaultOpen = false,
  children,
  accent,
}) => {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div
      className="rounded-[28px] overflow-hidden"
      style={{ backgroundColor: 'var(--postula-bg-card)', border: `1px solid ${accent ?? 'var(--postula-border)'}` }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 p-6 text-left transition-opacity hover:opacity-80"
        aria-expanded={open}
      >
        <div
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
          style={{ backgroundColor: accent ? `color-mix(in srgb, ${accent} 12%, transparent)` : 'var(--postula-jade-soft)', color: accent ?? 'var(--postula-jade)' }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold" style={{ color: accent ?? 'var(--postula-text)' }}>{title}</p>
          {subtitle && <p className="text-xs mt-0.5" style={{ color: 'var(--postula-muted)' }}>{subtitle}</p>}
        </div>
        <ChevronDown
          size={18}
          className="shrink-0 transition-transform duration-200"
          style={{
            color: 'var(--postula-muted)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>
      {open && (
        <div className="px-6 pb-6 space-y-4" style={{ borderTop: '1px solid var(--postula-border)' }}>
          <div className="pt-4">{children}</div>
        </div>
      )}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

const ConfiguracionPage: React.FC = () => {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)

  // Visibility state (loaded from profile)
  const [isOpenToWork, setIsOpenToWork] = useState(false)
  const [isTogglingVisibility, setIsTogglingVisibility] = useState(false)
  const [isLoadingVisibility, setIsLoadingVisibility] = useState(true)

  // Notifications (localStorage-persisted, no backend yet)
  const [notifChannel, setNotifChannel] = useState<'email' | 'in_app' | 'both'>(() => {
    return (localStorage.getItem('postula_notif_channel') as 'email' | 'in_app' | 'both') ?? 'both'
  })
  const [notifSound, setNotifSound] = useState<boolean>(() => {
    return localStorage.getItem('postula_notif_sound') !== 'false'
  })

  useEffect(() => {
    let cancelled = false
    void getProfile().then((result) => {
      if (cancelled) return
      setIsLoadingVisibility(false)
      if (result.ok) setIsOpenToWork(result.data.is_open_to_work)
    })
    return () => { cancelled = true }
  }, [])

  const {
    register: registerAcc,
    handleSubmit: handleAccSubmit,
    formState: { errors: accErrors, isSubmitting: isAccSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
    },
  })

  const {
    register: registerPw,
    handleSubmit: handlePwSubmit,
    reset: resetPw,
    formState: { errors: pwErrors, isSubmitting: isPwSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      new_password_confirmation: '',
    },
  })

  const onSaveAccount = async (data: AccountFormValues) => {
    const trimmedName = data.name.trim()
    const trimmedPhone = data.phone?.trim() || null
    
    const settingsResult = await updateSettings({ name: trimmedName, phone: trimmedPhone })
    
    if (settingsResult.ok) {
      updateUser({ name: trimmedName, phone: trimmedPhone })
      toast.success('Datos actualizados.')
    } else {
      const msg = settingsResult.error.message ?? 'No se pudo guardar. Verifica tu conexión o contacta soporte.'
      toast.error(msg)
    }
  }

  const onChangePassword = async (data: PasswordFormValues) => {
    const result = await changePassword({
      current_password: data.current_password,
      new_password: data.new_password,
      new_password_confirmation: data.new_password_confirmation,
    })
    if (result.ok) {
      toast.success('Contraseña actualizada correctamente.')
      resetPw()
    } else {
      toast.error(result.error.message)
    }
  }

  const handleToggleVisibility = async () => {
    setIsTogglingVisibility(true)
    const next = !isOpenToWork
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

  const handleAccountDeleted = () => {
    clearAllAuthState()
    toast.success('Tu cuenta fue marcada para eliminación. Tienes 48 horas para cancelarlo contactando soporte.')
    navigate('/')
  }

  const saveNotifPrefs = (channel: typeof notifChannel, sound: boolean) => {
    localStorage.setItem('postula_notif_channel', channel)
    localStorage.setItem('postula_notif_sound', String(sound))
    toast.success('Preferencias de notificaciones guardadas.')
  }

  const userEmail = user?.email ?? ''

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-4">
      {isDeleteModalOpen && user && (
        <DeleteAccountModal
          userEmail={userEmail}
          onClose={() => setIsDeleteModalOpen(false)}
          onDeleted={handleAccountDeleted}
        />
      )}

      {/* Back link */}
      <Link
        to="/mi-perfil"
        className="inline-flex items-center gap-2 text-sm font-medium transition-opacity hover:opacity-70"
        style={{ color: 'var(--postula-muted)' }}
      >
        <ArrowLeft size={14} />
        Volver al perfil
      </Link>

      <h1 className="text-2xl font-bold pt-2" style={{ color: 'var(--postula-text)' }}>
        Configuración de cuenta
      </h1>

      {/* ── 1. Datos personales ── */}
      <Collapsible
        icon={<User size={18} />}
        title="Datos personales"
        subtitle="Nombre completo, correo y teléfono"
        defaultOpen
      >
        <form onSubmit={(e) => void handleAccSubmit(onSaveAccount)(e)} noValidate className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }} htmlFor="acc_name">
              Nombre completo
            </label>
            <input
              id="acc_name"
              type="text"
              {...registerAcc('name')}
              placeholder="Tu nombre completo"
              className={`public-input${accErrors.name ? ' public-input--error' : ''}`}
              autoComplete="name"
            />
            {accErrors.name && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>{accErrors.name.message}</p>
            )}
          </div>

          {/* Email (read-only) */}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }} htmlFor="acc_email">
              Correo electrónico
            </label>
            <input
              id="acc_email"
              type="email"
              value={userEmail}
              readOnly
              className="public-input opacity-60 cursor-not-allowed"
              style={{ pointerEvents: 'none' }}
            />
            <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
              Para cambiar tu correo contacta a soporte.
            </p>
          </div>

          {/* Phone */}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }} htmlFor="acc_phone">
              Teléfono
            </label>
            <input
              id="acc_phone"
              type="tel"
              {...registerAcc('phone')}
              placeholder="Ej. +52 55 1234 5678"
              className={`public-input${accErrors.phone ? ' public-input--error' : ''}`}
              autoComplete="tel"
            />
            {accErrors.phone && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>{accErrors.phone.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isAccSubmitting}
            className="public-btn-primary disabled:opacity-50 flex items-center gap-2"
          >
            {isAccSubmitting && <Loader2 size={14} className="animate-spin" />}
            {isAccSubmitting ? 'Guardando...' : 'Guardar datos'}
          </button>
        </form>
      </Collapsible>

      {/* ── 2. Seguridad ── */}
      <Collapsible
        icon={<Lock size={18} />}
        title="Seguridad"
        subtitle="Cambia tu contraseña"
      >
        <form onSubmit={(e) => void handlePwSubmit(onChangePassword)(e)} noValidate className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }} htmlFor="current_password">
              Contraseña actual
            </label>
            <input
              id="current_password"
              type="password"
              {...registerPw('current_password')}
              className={`public-input${pwErrors.current_password ? ' public-input--error' : ''}`}
              autoComplete="current-password"
            />
            {pwErrors.current_password && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>{pwErrors.current_password.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }} htmlFor="new_password">
              Nueva contraseña
            </label>
            <input
              id="new_password"
              type="password"
              {...registerPw('new_password')}
              className={`public-input${pwErrors.new_password ? ' public-input--error' : ''}`}
              autoComplete="new-password"
            />
            {pwErrors.new_password && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>{pwErrors.new_password.message}</p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: 'var(--postula-text)' }} htmlFor="new_password_confirmation">
              Confirmar nueva contraseña
            </label>
            <input
              id="new_password_confirmation"
              type="password"
              {...registerPw('new_password_confirmation')}
              className={`public-input${pwErrors.new_password_confirmation ? ' public-input--error' : ''}`}
              autoComplete="new-password"
            />
            {pwErrors.new_password_confirmation && (
              <p className="mt-1 text-xs" style={{ color: 'var(--postula-error)' }}>{pwErrors.new_password_confirmation.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={isPwSubmitting}
            className="public-btn-primary disabled:opacity-50 flex items-center gap-2"
          >
            {isPwSubmitting && <Loader2 size={14} className="animate-spin" />}
            {isPwSubmitting ? 'Cambiando...' : 'Cambiar contraseña'}
          </button>
        </form>
      </Collapsible>

      {/* ── 3. Notificaciones ── */}
      <Collapsible
        icon={<Bell size={18} />}
        title="Notificaciones"
        subtitle="Configura cómo quieres recibir alertas"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--postula-text)' }}>
              ¿Dónde quieres recibir las notificaciones?
            </label>
            <div className="flex flex-col gap-2">
              {(
                [
                  { value: 'email', label: 'Solo por correo electrónico' },
                  { value: 'in_app', label: 'Solo dentro de la plataforma' },
                  { value: 'both', label: 'Por correo y dentro de la plataforma' },
                ] as { value: typeof notifChannel; label: string }[]
              ).map(({ value, label }) => (
                <label
                  key={value}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: notifChannel === value ? 'var(--postula-jade-soft)' : 'var(--postula-bg)',
                    border: `1px solid ${notifChannel === value ? 'var(--postula-jade)' : 'var(--postula-border)'}`,
                  }}
                >
                  <input
                    type="radio"
                    name="notif_channel"
                    value={value}
                    checked={notifChannel === value}
                    onChange={() => setNotifChannel(value)}
                    className="shrink-0 accent-[var(--postula-jade)]"
                  />
                  <span className="text-sm font-medium" style={{ color: notifChannel === value ? 'var(--postula-jade-text)' : 'var(--postula-text)' }}>
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
                Sonido de notificaciones
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--postula-muted)' }}>
                Reproducir sonido al recibir alertas dentro de la plataforma
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={notifSound}
              onClick={() => setNotifSound((v) => !v)}
              className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
              style={{
                backgroundColor: notifSound ? 'var(--postula-jade)' : 'var(--postula-border)',
              }}
            >
              <span
                className="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                style={{ transform: notifSound ? 'translateX(22px)' : 'translateX(4px)' }}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => saveNotifPrefs(notifChannel, notifSound)}
            className="public-btn-primary"
          >
            Guardar preferencias
          </button>
        </div>
      </Collapsible>

      {/* ── 4. Privacidad ── */}
      <Collapsible
        icon={<Shield size={18} />}
        title="Privacidad"
        subtitle="Visibilidad y eliminación de cuenta"
      >
        {/* Visibility toggle */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="font-semibold text-sm" style={{ color: 'var(--postula-text)' }}>
                Visibilidad para empresas
              </span>
              {isLoadingVisibility ? (
                <Loader2 size={16} className="animate-spin" style={{ color: 'var(--postula-muted)' }} />
              ) : (
                <button
                  type="button"
                  role="switch"
                  aria-checked={isOpenToWork}
                  disabled={isTogglingVisibility}
                  onClick={() => void handleToggleVisibility()}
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
              )}
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--postula-muted)' }}>
              Cuando estás abierto/a a oportunidades, las empresas de la plataforma pueden encontrarte. Si está apagado, tu perfil es 100% privado.
            </p>
          </div>

          <hr style={{ borderColor: 'var(--postula-border)' }} />

          {/* Delete account */}
          <div className="flex items-center justify-between gap-4 py-2">
            <div>
              <span className="text-sm font-semibold" style={{ color: 'var(--postula-text)' }}>
                Eliminar tu cuenta
              </span>
              <p className="text-sm leading-relaxed mt-1" style={{ color: 'var(--postula-muted)' }}>
                Al eliminar tu cuenta, borraremos permanentemente tu perfil, tu CV, tus vacantes guardadas y el historial.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-80"
              style={{ backgroundColor: 'var(--postula-jade)', color: 'white' }}
            >
              Eliminar cuenta
            </button>
          </div>
        </div>
      </Collapsible>

    </div>
  )
}

export default ConfiguracionPage
