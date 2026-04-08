// src/app/routes/PublicGuestRoute.tsx
// Guest guard for the public shell — redirects authenticated users to /inicio
// instead of /dashboard (which is what GuestRoute does for the admin shell).

import React, { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router-dom'

import AppBootScreen from '@/components/feedback/AppBootScreen'
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState'
import { getPublicHomeRoute, getPublicUserKind } from '@/lib/auth/getPublicHomeRoute'
import { useAuthBootstrap } from '@/lib/hooks/useAuthBootstrap'
import useAuthStore from '@/lib/store/authStore'

const PublicGuestRoute: React.FC = () => {
  const hasHydrated = useAuthStore((state) => state.hasHydrated)
  const user = useAuthStore((state) => state.user)
  const roles = useAuthStore((state) => state.roles)
  const token = useAuthStore((state) => state.token)
  const isTokenExpired = useAuthStore((state) => state.isTokenExpired)

  const expired = isTokenExpired()
  const userKind = getPublicUserKind({ user, roles })
  const homeRoute = getPublicHomeRoute({ user, roles })
  const { isBootstrapping } = useAuthBootstrap({
    auto: hasHydrated && Boolean(token) && userKind === 'unknown',
  })

  useEffect(() => {
    if (hasHydrated && expired && (user || token)) {
      clearAllAuthState()
    }
  }, [hasHydrated, expired, user, token])

  if (!hasHydrated) {
    return <AppBootScreen message="Preparando aplicación..." />
  }

  if (user && token && !expired && userKind === 'unknown' && isBootstrapping) {
    return <AppBootScreen message="Validando sesión..." />
  }

  if (user && token && !expired && homeRoute) {
    return <Navigate to={homeRoute} replace />
  }

  return <Outlet />
}

export default PublicGuestRoute
