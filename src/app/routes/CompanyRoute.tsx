// src/app/routes/CompanyRoute.tsx
// Protects routes that require a company public role.
// Redirects non-company users to the public candidate home.

import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'

import { getPublicHomeRoute, getPublicUserKind } from '@/lib/auth/getPublicHomeRoute'
import useAuthStore from '@/lib/store/authStore'

const CompanyRoute: React.FC = () => {
  const user = useAuthStore((s) => s.user)
  const roles = useAuthStore((s) => s.roles)
  const userKind = getPublicUserKind({ user, roles })
  const homeRoute = getPublicHomeRoute({ user, roles }) ?? '/inicio'

  if (userKind !== 'company') {
    return <Navigate to={homeRoute} replace />
  }

  return <Outlet />
}

export default CompanyRoute
