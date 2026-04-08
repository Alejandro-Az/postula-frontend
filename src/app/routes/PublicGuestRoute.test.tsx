import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import PublicGuestRoute from '@/app/routes/PublicGuestRoute'
import useAuthStore from '@/lib/store/authStore'

vi.mock('@/components/feedback/AppBootScreen', () => ({
  default: ({ message }: { message: string }) => <div data-testid="boot-screen">{message}</div>,
}))

vi.mock('@/lib/hooks/useAuthBootstrap', () => ({
  useAuthBootstrap: () => ({
    isBootstrapping: false,
    bootstrapAuth: vi.fn().mockResolvedValue(true),
  }),
}))

function renderWithRouter(initialEntry = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<PublicGuestRoute />}>
          <Route path="/login" element={<div data-testid="guest-page">Guest</div>} />
        </Route>
        <Route path="/inicio" element={<div data-testid="candidate-home">Inicio</div>} />
        <Route path="/empresa/dashboard" element={<div data-testid="company-home">Dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PublicGuestRoute', () => {
  afterEach(() => {
    cleanup()
    useAuthStore.setState({
      hasHydrated: false,
      user: null,
      token: null,
      expiresAt: null,
      permissions: [],
      roles: [],
    })
  })

  it('redirects company users to the company dashboard', async () => {
    useAuthStore.setState({
      hasHydrated: true,
      user: {
        id: '01COMPANY',
        name: 'Empresa Demo',
        email: 'empresa@test.com',
        account_type: 'company',
      },
      token: 'valid-token',
      expiresAt: Date.now() + 3600_000,
      permissions: [],
      roles: ['company'],
    })

    renderWithRouter()
    expect(await screen.findByTestId('company-home')).toBeInTheDocument()
  })

  it('redirects candidate users to /inicio', async () => {
    useAuthStore.setState({
      hasHydrated: true,
      user: {
        id: '01CANDIDATE',
        name: 'Ana',
        email: 'ana@test.com',
        account_type: 'user',
      },
      token: 'valid-token',
      expiresAt: Date.now() + 3600_000,
      permissions: [],
      roles: ['user'],
    })

    renderWithRouter()
    expect(await screen.findByTestId('candidate-home')).toBeInTheDocument()
  })

  it('falls back to account_type when roles are unavailable', async () => {
    useAuthStore.setState({
      hasHydrated: true,
      user: {
        id: '01COMPANY',
        name: 'Empresa Demo',
        email: 'empresa@test.com',
        account_type: 'company',
      },
      token: 'valid-token',
      expiresAt: Date.now() + 3600_000,
      permissions: [],
      roles: [],
    })

    renderWithRouter()
    expect(await screen.findByTestId('company-home')).toBeInTheDocument()
  })
})
