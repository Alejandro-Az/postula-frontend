// src/pages/empresa/CompanyProfilePage.test.tsx

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as companyApi from '@/lib/api/companyApi'
import type { CompanyProfile } from '@/lib/api/types'
import CompanyProfilePage from './CompanyProfilePage'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api/companyApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const baseProfile: CompanyProfile = {
  id: '01COMPANY000001',
  name: 'Acme Corp',
  logo_url: null,
  description: 'Empresa de tech',
  website: 'https://acme.com',
  size: '51-200',
  industry: 'Tecnología',
  mission: 'Empoderar a las empresas.',
  vision: 'Líderes en transformación digital.',
  is_verified: false,
  created_at: '2026-03-26T00:00:00Z',
  updated_at: '2026-03-26T00:00:00Z',
}

const okResult = (data: CompanyProfile) => ({
  ok: true as const,
  data,
  error: null,
  retryAfter: null,
})

function renderPage(locationState: Record<string, unknown> = {}) {
  return render(
    <MemoryRouter
      initialEntries={[{ pathname: '/empresa/perfil', state: locationState }]}
    >
      <Routes>
        <Route path="/empresa/perfil" element={<CompanyProfilePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('CompanyProfilePage', () => {
  beforeEach(() => {
    vi.mocked(companyApi.getCompanyProfile).mockResolvedValue(okResult(baseProfile))
    vi.mocked(companyApi.updateCompanyProfile).mockResolvedValue(okResult(baseProfile))
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('loads and displays the company profile form', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Acme Corp')).toBeInTheDocument())
    expect(screen.getByDisplayValue('Tecnología')).toBeInTheDocument()
    expect(screen.getByDisplayValue('https://acme.com')).toBeInTheDocument()
  })

  it('shows welcome banner when navigated with state { welcome: true }', async () => {
    renderPage({ welcome: true })
    await waitFor(() => expect(screen.getByDisplayValue('Acme Corp')).toBeInTheDocument())
    expect(screen.getByText(/Bienvenida tu empresa/i)).toBeInTheDocument()
  })

  it('does not show welcome banner without welcome state', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Acme Corp')).toBeInTheDocument())
    expect(screen.queryByText(/Bienvenida tu empresa/i)).not.toBeInTheDocument()
  })

  it('shows "Sin verificar" badge when is_verified is false', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Sin verificar')).toBeInTheDocument())
  })

  it('shows "Verificada" badge when is_verified is true', async () => {
    vi.mocked(companyApi.getCompanyProfile).mockResolvedValue(
      okResult({ ...baseProfile, is_verified: true }),
    )
    renderPage()
    await waitFor(() => expect(screen.getByText('Verificada')).toBeInTheDocument())
  })

  it('submits the form and calls updateCompanyProfile', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByDisplayValue('Acme Corp')).toBeInTheDocument())

    const nameInput = screen.getByDisplayValue('Acme Corp')
    fireEvent.change(nameInput, { target: { value: 'Acme Corp Updated' } })

    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() =>
      expect(companyApi.updateCompanyProfile).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Acme Corp Updated' }),
      ),
    )
  })

  it('displays RFC note about internal use only', async () => {
    renderPage()
    await waitFor(() =>
      expect(screen.getByText(/Solo para verificación interna/i)).toBeInTheDocument(),
    )
  })
})
