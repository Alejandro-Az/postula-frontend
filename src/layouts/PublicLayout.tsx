// src/layouts/PublicLayout.tsx
// Sidebar layout para el shell autenticado de Job fAInder.
// Desktop: sidebar colapsable (72px/260px). Mobile: top bar + sidebar como drawer.

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FileText,
  Headphones,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  Search,
  Star,
  Sun,
  User,
  X,
} from 'lucide-react'

import { logout } from '@/lib/api/authApi'
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState'
import { getPublicHomeRoute, getPublicUserKind } from '@/lib/auth/getPublicHomeRoute'
import { getCandidateNotificationsSummary } from '@/lib/api/interviewProposalsApi'
import { getCompanyNotificationsSummary } from '@/lib/api/companyRequestsApi'
import { getCompanyProfile } from '@/lib/api/companyApi'
import { getUserReview } from '@/lib/api/reviewsApi'
import type { UserReview } from '@/lib/api/reviewsApi'
import ReviewModal from '@/components/profile/ReviewModal'
import useAuthStore from '@/lib/store/authStore'
import { JobertoProvider } from '@/context/JobertoContext'
import JobertoWidget from '@/components/joberto/JobertoWidget'

const THEME_KEY = 'postula-theme'
const SIDEBAR_KEY = 'postula-sidebar'
const EXPANDED_W = 260
const COLLAPSED_W = 72

interface NavItem {
  icon: React.FC<React.SVGProps<SVGSVGElement>>
  label: string
  to: string
  badge?: boolean
}

const CANDIDATE_NAV_ITEMS: NavItem[] = [
  { icon: Home,     label: 'Inicio',              to: '/inicio'                },
  { icon: Search,   label: 'Buscar',              to: '/buscar'                },
  { icon: Bookmark, label: 'Guardadas',           to: '/guardadas'             },
  { icon: Inbox,    label: 'Mis propuestas',      to: '/mis-propuestas',       badge: true },
  { icon: Mic,      label: 'Practicar entrevista', to: '/practicar-entrevista' },
  { icon: User,     label: 'Mi perfil',           to: '/mi-perfil'            },
]

const COMPANY_NAV_ITEMS: NavItem[] = [
  { icon: LayoutDashboard, label: 'Inicio',      to: '/empresa/dashboard'    },
  { icon: Briefcase,       label: 'Mis vacantes',   to: '/empresa/vacantes'     },
  { icon: FileText,        label: 'Solicitudes',    to: '/empresa/solicitudes', badge: true },
  { icon: CalendarClock,   label: 'Entrevistas',    to: '/empresa/entrevistas', badge: true },
  { icon: Building2,       label: 'Editar perfil', to: '/empresa/perfil'       },
]

// ── Sidebar ───────────────────────────────────────────────────────────────────

interface SidebarProps {
  collapsed: boolean
  isDark: boolean
  mobileOpen: boolean
  user: { name?: string | null; account_type?: string | null; avatar?: string | null } | null
  companyLogoUrl: string | null
  roles: string[]
  /** Per-route badge counts, keyed by NavItem.to */
  badgeCounts: Record<string, number>
  reviewSubmitted: boolean
  onToggleCollapse: () => void
  onToggleDark: () => void
  onCloseMobile: () => void
  onLogout: () => void
  onOpenReview: () => void
  onOpenSupport: () => void
}

const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  isDark,
  mobileOpen,
  user,
  companyLogoUrl,
  roles,
  badgeCounts,
  reviewSubmitted,
  onToggleCollapse,
  onToggleDark,
  onCloseMobile,
  onLogout,
  onOpenReview,
  onOpenSupport,
}) => {
  const initial = user?.name?.charAt(0).toUpperCase() ?? '?'
  const userKind = getPublicUserKind({ user, roles })
  const homeRoute = getPublicHomeRoute({ user, roles }) ?? '/inicio'
  const location = useLocation()
  const navItems = userKind === 'company'
    ? COMPANY_NAV_ITEMS
    : CANDIDATE_NAV_ITEMS
  const avatarSrc = companyLogoUrl ?? user?.avatar ?? null

  return (
    <aside
      className={[
        'public-sidebar fixed left-0 top-0 bottom-0 z-40 flex flex-col overflow-hidden',
        'transition-all duration-300 ease-in-out',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        'md:translate-x-0',
      ].join(' ')}
      style={{
        width: `${collapsed ? COLLAPSED_W : EXPANDED_W}px`,
        backgroundColor: 'var(--postula-dark)',
        borderRight: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      {/* ── Cabecera: logo + botón collapse ── */}
      <div
        className="flex h-16 shrink-0 items-center px-3"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
      >
        <Link
          to={user ? homeRoute : '/'}
          onClick={onCloseMobile}
          className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden"
          title="Ir al inicio"
        >
          <img
            src="/logo-icon.png"
            alt=""
            aria-hidden
            className="h-9 w-9 shrink-0 rounded-xl object-contain"
          />
          {!collapsed && (
            <span className="truncate text-base font-bold text-white">
              Job f<span style={{ color: 'var(--postula-jade)' }}>AI</span>nder
            </span>
          )}
        </Link>

        {/* Collapse toggle — solo desktop */}
        <button
          onClick={onToggleCollapse}
          className="ml-1 hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg
            text-gray-500 transition-colors hover:text-white md:flex"
          aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
        >
          {collapsed
            ? <ChevronRight className="h-4 w-4" />
            : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* Botón cerrar — solo mobile */}
        <button
          onClick={onCloseMobile}
          className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg
            text-gray-500 transition-colors hover:text-white md:hidden"
          aria-label="Cerrar menú"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* ── Items de navegación ── */}
      <nav className="flex-1 overflow-y-auto px-2 py-4 flex flex-col">
        <ul className="space-y-1">
          {navItems.map(
            (item) => {
              const { icon: Icon, label, to } = item
              const itemCount = badgeCounts[to] ?? 0
              const showBadge = 'badge' in item && item.badge && itemCount > 0
              return (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={onCloseMobile}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      [
                        'relative flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        collapsed ? 'justify-center' : 'gap-3',
                        isActive ? '' : 'text-gray-400 hover:bg-white/5 hover:text-white',
                      ].join(' ')
                    }
                    style={({ isActive }) =>
                      isActive
                        ? { backgroundColor: 'rgba(26,86,219,0.18)', color: '#93C5FD' }
                        : {}
                    }
                  >
                    <span className="relative shrink-0">
                      <Icon className="h-5 w-5" />
                      {showBadge && collapsed && (
                        <span
                          className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center
                            rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: 'var(--postula-blue)' }}
                          aria-label={`${itemCount} pendientes`}
                        >
                          {itemCount > 9 ? '9+' : itemCount}
                        </span>
                      )}
                    </span>
                    {!collapsed && <span className="truncate">{label}</span>}
                    {!collapsed && showBadge && (
                      <span
                        className="ml-auto flex h-5 min-w-5 items-center justify-center
                          rounded-full px-1 text-[11px] font-bold text-white"
                        style={{ backgroundColor: 'var(--postula-blue)' }}
                        aria-label={`${itemCount} pendientes`}
                      >
                        {itemCount > 9 ? '9+' : itemCount}
                      </span>
                    )}
                  </NavLink>
                </li>
              )
            },
          )}
        </ul>
        {(userKind === 'user' || userKind === 'company') && location.pathname !== '/crear-cv' && (
          <JobertoWidget collapsed={collapsed} />
        )}
      </nav>

      {/* ── Bottom: usuario + dark mode + logout ── */}
      <div
        className="shrink-0 space-y-1 px-2 py-3"
        style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
      >
        {/* Avatar + nombre */}
        {user && (
          <Link
            to={userKind === 'company' ? '/empresa/perfil' : '/mi-perfil'}
            onClick={onCloseMobile}
            title={collapsed ? (userKind === 'company' ? 'Perfil de empresa' : 'Mi perfil') : undefined}
            className={[
              'mb-2 flex items-center rounded-xl px-3 py-2 transition-colors hover:bg-white/10',
              collapsed ? 'justify-center' : 'gap-2.5',
            ].join(' ')}
          >
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={initial}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
              />
            ) : (
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full
                  text-xs font-bold text-white"
                style={{ backgroundColor: 'var(--postula-blue)' }}
              >
                {initial}
              </span>
            )}
            {!collapsed && (
              <span className="truncate text-sm text-gray-400">{user.name}</span>
            )}
          </Link>
        )}

        {/* Califica Job fAInder (solo candidatos) */}
        {userKind === 'user' && (
          <button
            onClick={onOpenReview}
            title={collapsed ? (reviewSubmitted ? 'Muchas gracias por tus comentarios' : 'Califica Job fAInder') : undefined}
            className={[
              'flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              collapsed ? 'justify-center' : 'gap-3',
              reviewSubmitted
                ? 'text-gray-400 hover:bg-white/5 hover:text-white'
                : 'text-white hover:opacity-90',
            ].join(' ')}
            style={reviewSubmitted ? {} : { backgroundColor: 'var(--postula-jade)' }}
          >
            <Star className="h-4 w-4 shrink-0" style={{ color: '#ffd700', fill: '#ffd700' }} />
            {!collapsed && (
              <span className="truncate text-xs">
                {reviewSubmitted ? 'Muchas gracias por tus comentarios' : 'Califica Job fAInder'}
              </span>
            )}
          </button>
        )}

        {/* Modo oscuro / claro */}
        <button
          onClick={onToggleDark}
          title={collapsed ? (isDark ? 'Modo claro' : 'Modo oscuro') : undefined}
          className={[
            'flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium',
            'text-gray-400 transition-colors hover:bg-white/5 hover:text-white',
            collapsed ? 'justify-center' : 'gap-3',
          ].join(' ')}
        >
          {isDark
            ? <Sun className="h-5 w-5 shrink-0" />
            : <Moon className="h-5 w-5 shrink-0" />}
          {!collapsed && <span>{isDark ? 'Modo claro' : 'Modo oscuro'}</span>}
        </button>

        {/* Soporte */}
        <button
          onClick={onOpenSupport}
          title={collapsed ? 'Soporte' : undefined}
          className={[
            'flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium',
            'text-gray-400 transition-colors hover:bg-white/5 hover:text-white',
            collapsed ? 'justify-center' : 'gap-3',
          ].join(' ')}
        >
          <Headphones className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Soporte</span>}
        </button>

        {/* Cerrar sesión */}
        <button
          onClick={onLogout}
          title={collapsed ? 'Cerrar sesión' : undefined}
          className={[
            'flex w-full items-center rounded-xl px-3 py-2.5 text-sm font-medium',
            'text-gray-400 transition-colors hover:bg-red-500/10 hover:text-red-400',
            collapsed ? 'justify-center' : 'gap-3',
          ].join(' ')}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  )
}

// ── Layout principal ───────────────────────────────────────────────────────────

const POLL_INTERVAL = 30_000

const PublicLayout: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(
    () => localStorage.getItem(THEME_KEY) === 'dark',
  )
  const [collapsed, setCollapsed] = useState<boolean>(
    () => localStorage.getItem(SIDEBAR_KEY) === 'true',
  )
  const [mobileOpen, setMobileOpen] = useState(false)
  const [badgeCounts, setBadgeCounts] = useState<Record<string, number>>({})
  const [reviewSubmitted, setReviewSubmitted] = useState(false)
  const [reviewModalOpen, setReviewModalOpen] = useState(false)
  const [existingReview, setExistingReview] = useState<UserReview | null>(null)
  const [supportModalOpen, setSupportModalOpen] = useState(false)
  const [companyLogoUrl, setCompanyLogoUrl] = useState<string | null>(null)

  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const roles = useAuthStore((s) => s.roles)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const userKind = getPublicUserKind({ user, roles })
  const homeRoute = getPublicHomeRoute({ user, roles }) ?? '/inicio'

  useEffect(() => {
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light')
  }, [isDark])

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, String(collapsed))
  }, [collapsed])

  // Cierra el drawer mobile al passar a desktop
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const onchange = (e: MediaQueryListEvent) => { if (e.matches) setMobileOpen(false) }
    mq.addEventListener('change', onchange)
    return () => mq.removeEventListener('change', onchange)
  }, [])

  // Fetch company logo for sidebar avatar
  useEffect(() => {
    if (userKind !== 'company') return
    let cancelled = false
    void getCompanyProfile().then((result) => {
      if (cancelled) return
      if (result.ok && result.data.logo_url) setCompanyLogoUrl(result.data.logo_url)
    })
    return () => { cancelled = true }
  }, [userKind])

  useEffect(() => {
    if (userKind !== 'user') return
    let cancelled = false
    void getUserReview().then((result) => {
      if (cancelled) return
      if (result.ok && result.data) {
        setReviewSubmitted(true)
        setExistingReview(result.data)
      }
    })
    return () => { cancelled = true }
  }, [userKind])

  // Polling de notificaciones — candidato y empresa
  useEffect(() => {
    if (userKind === 'unknown') {
      const resetTimer = window.setTimeout(() => setBadgeCounts({}), 0)
      return () => window.clearTimeout(resetTimer)
    }

    const fetchPending = async () => {
      if (userKind === 'user') {
        const res = await getCandidateNotificationsSummary()
        if (res.ok) {
          const { pending_cv_requests, pending_interview_proposals, pending_interview_outcomes } = res.data
          const total = pending_cv_requests + pending_interview_proposals + pending_interview_outcomes
          setBadgeCounts(total > 0 ? { '/mis-propuestas': total } : {})
        }
      } else {
        // Company: use the dedicated summary endpoint
        const res = await getCompanyNotificationsSummary()
        if (res.ok) {
          const { pending_interview_responses, new_cv_acceptances, pending_interview_outcomes } = res.data
          setBadgeCounts({
            '/empresa/solicitudes': new_cv_acceptances,
            '/empresa/entrevistas': pending_interview_responses + pending_interview_outcomes,
          })
        }
      }
    }

    void fetchPending()
    intervalRef.current = setInterval(() => { void fetchPending() }, POLL_INTERVAL)
    return () => {
      if (intervalRef.current !== null) clearInterval(intervalRef.current)
    }
  }, [userKind])

  const toggleDark      = useCallback(() => setIsDark((v) => !v), [])
  const toggleCollapsed = useCallback(() => setCollapsed((v) => !v), [])
  const closeMobile     = useCallback(() => setMobileOpen(false), [])
  const openReview      = useCallback(() => setReviewModalOpen(true), [])
  const openSupport     = useCallback(() => setSupportModalOpen(true), [])

  const handleLogout = useCallback(async () => {
    setMobileOpen(false)
    await logout()
    clearAllAuthState()
    navigate('/login', { replace: true })
  }, [navigate])

  const sidebarW = collapsed ? COLLAPSED_W : EXPANDED_W

  return (
    <JobertoProvider>
      <div
        className={`public-shell${isDark ? ' dark' : ''} flex min-h-screen`}
        style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)' }}
      >
        {/* Backdrop mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={closeMobile}
          aria-hidden
        />
      )}

      {/* Review modal */}
      {reviewModalOpen && (
        <ReviewModal
          existingReview={existingReview}
          onClose={() => setReviewModalOpen(false)}
          onReviewSaved={(review) => {
            setExistingReview(review)
            setReviewSubmitted(true)
            setReviewModalOpen(false)
          }}
        />
      )}

      {/* Support modal */}
      {supportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
          onClick={() => setSupportModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 space-y-3"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="support-modal-title" className="text-base font-semibold" style={{ color: 'var(--postula-text)' }}>
              ¿Necesitas ayuda?
            </h2>
            <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
              Puedes contactarnos en cualquier momento. Respondemos en menos de 24 horas.
            </p>
            <a
              href="mailto:contactoysoporte@kaanforge.com"
              className="block rounded-xl px-4 py-2.5 text-center text-sm font-semibold text-white transition-opacity hover:opacity-80"
              style={{ backgroundColor: 'var(--postula-jade)' }}
            >
              contactoysoporte@kaanforge.com
            </a>
            <button
              type="button"
              onClick={() => setSupportModalOpen(false)}
              className="w-full rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-80"
              style={{ border: '1px solid var(--postula-border)', color: 'var(--postula-muted)' }}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      <Sidebar
        collapsed={collapsed}
        isDark={isDark}
        mobileOpen={mobileOpen}
        user={user}
        companyLogoUrl={companyLogoUrl}
        roles={roles}
        badgeCounts={badgeCounts}
        reviewSubmitted={reviewSubmitted}
        onToggleCollapse={toggleCollapsed}
        onToggleDark={toggleDark}
        onCloseMobile={closeMobile}
        onLogout={handleLogout}
        onOpenReview={openReview}
        onOpenSupport={openSupport}
      />

      {/* ── Top bar móvil ── */}
      <header
        className="fixed left-0 right-0 top-0 z-20 flex h-14 items-center
          justify-between px-4 md:hidden"
        style={{
          backgroundColor: 'var(--postula-dark)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <button
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg
            text-gray-400 transition-colors hover:text-white"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to={user ? homeRoute : '/'}>
          <img src="/logo-icon.png" alt="Job fAInder" className="h-8 w-8 rounded-lg object-contain" />
        </Link>

        <button
          onClick={toggleDark}
          className="flex h-9 w-9 items-center justify-center rounded-lg
            text-gray-400 transition-colors hover:text-white"
          aria-label={isDark ? 'Modo claro' : 'Modo oscuro'}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* ── Contenido principal ── */}
      <div
        className="public-layout-content flex min-w-0 flex-1 flex-col
          transition-[margin-left] duration-300 ease-in-out"
        style={{ marginLeft: `${sidebarW}px` }}
      >
        {/* Spacer para top bar mobile */}
        <div className="h-14 shrink-0 md:hidden" aria-hidden />

        <main className="min-w-0 flex-1 relative">
          <Outlet />
        </main>
      </div>
    </div>
  </JobertoProvider>
  )
}

export default PublicLayout
