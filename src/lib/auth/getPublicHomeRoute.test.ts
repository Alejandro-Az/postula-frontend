import { describe, expect, it } from 'vitest'

import { getPublicHomeRoute, getPublicUserKind } from '@/lib/auth/getPublicHomeRoute'

describe('getPublicUserKind', () => {
  it('prefers company role over account_type fallback', () => {
    expect(
      getPublicUserKind({
        roles: ['company'],
        user: { account_type: 'user' },
      }),
    ).toBe('company')
  })

  it('resolves user from user role', () => {
    expect(
      getPublicUserKind({
        roles: ['user'],
        user: { account_type: 'company' },
      }),
    ).toBe('user')
  })

  it('falls back to account_type when roles are missing', () => {
    expect(
      getPublicUserKind({
        roles: [],
        user: { account_type: 'company' },
      }),
    ).toBe('company')
  })
})

describe('getPublicHomeRoute', () => {
  it('returns company dashboard for company users', () => {
    expect(
      getPublicHomeRoute({
        roles: ['company'],
        user: { account_type: 'user' },
      }),
    ).toBe('/empresa/dashboard')
  })

  it('returns null when user kind is unknown', () => {
    expect(
      getPublicHomeRoute({
        roles: [],
        user: {},
      }),
    ).toBeNull()
  })
})
