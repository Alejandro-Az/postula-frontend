import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import CompanyRoute from '@/app/routes/CompanyRoute'
import useAuthStore from '@/lib/store/authStore'

function renderWithRouter(initialEntry = '/empresa/dashboard') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route element={<CompanyRoute />}>
          <Route path="/empresa/dashboard" element={<div data-testid="company-screen">Dashboard</div>} />
        </Route>
        <Route path="/inicio" element={<div data-testid="candidate-screen">Inicio</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CompanyRoute', () => {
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

  it('allows company users when roles mark the account as company', async () => {
    useAuthStore.setState({
      hasHydrated: true,
      user: {
        id: '01COMPANY',
        name: 'Empresa Demo',
        email: 'empresa@test.com',
        account_type: 'user',
      },
      token: 'valid-token',
      expiresAt: Date.now() + 3600_000,
      permissions: [],
      roles: ['company'],
    })

    renderWithRouter()
    expect(await screen.findByTestId('company-screen')).toBeInTheDocument()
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
    expect(await screen.findByTestId('candidate-screen')).toBeInTheDocument()
  })
})
