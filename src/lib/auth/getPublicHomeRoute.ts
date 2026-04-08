interface PublicRouteUser {
  account_type?: string | null
}

interface PublicRouteContext {
  roles?: readonly string[] | null
  user?: PublicRouteUser | null
}

export type PublicUserKind = 'company' | 'user' | 'unknown'

export function getPublicUserKind({ roles, user }: PublicRouteContext): PublicUserKind {
  if (roles?.includes('company')) {
    return 'company'
  }

  if (roles?.includes('user')) {
    return 'user'
  }

  if (user?.account_type === 'company') {
    return 'company'
  }

  if (user?.account_type === 'user') {
    return 'user'
  }

  return 'unknown'
}

export function getPublicHomeRoute(context: PublicRouteContext): string | null {
  const kind = getPublicUserKind(context)

  if (kind === 'company') {
    return '/empresa/dashboard'
  }

  if (kind === 'user') {
    return '/inicio'
  }

  return null
}
