import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import CandidateRoute from '@/app/routes/CandidateRoute'
import useAuthStore from '@/lib/store/authStore'

function renderWithRouter(initialEntry = '/inicio') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<CandidateRoute />}>
          <Route path="/inicio" element={<div data-testid="candidate-screen">Inicio</div>} />
        </Route>
        <Route path="/empresa/dashboard" element={<div data-testid="company-screen">Dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CandidateRoute', () => {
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

  it('redirects company users away from candidate routes', async () => {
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
    expect(await screen.findByTestId('company-screen')).toBeInTheDocument()
  })

  it('allows candidate users to stay on candidate routes', async () => {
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
    expect(await screen.findByTestId('candidate-screen')).toBeInTheDocument()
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
    expect(await screen.findByTestId('company-screen')).toBeInTheDocument()
  })
})
