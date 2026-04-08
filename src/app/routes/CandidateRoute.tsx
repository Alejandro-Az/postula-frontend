import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'

import { getPublicHomeRoute, getPublicUserKind } from '@/lib/auth/getPublicHomeRoute'
import useAuthStore from '@/lib/store/authStore'

const CandidateRoute: React.FC = () => {
  const user = useAuthStore((state) => state.user)
  const roles = useAuthStore((state) => state.roles)
  const userKind = getPublicUserKind({ user, roles })
  const homeRoute = getPublicHomeRoute({ user, roles })

  if (userKind === 'company' && homeRoute) {
    return <Navigate to={homeRoute} replace />
  }

  return <Outlet />
}

export default CandidateRoute
