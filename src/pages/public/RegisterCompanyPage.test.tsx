// src/pages/public/RegisterCompanyPage.test.tsx

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as companyApi from '@/lib/api/companyApi'
import RegisterCompanyPage from './RegisterCompanyPage'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api/companyApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const mockSetAuth = vi.fn()

vi.mock('@/lib/store/authStore', () => ({
  default: (selector: (s: { setAuth: typeof mockSetAuth }) => unknown) =>
    selector({ setAuth: mockSetAuth }),
}))

const successResponse = {
  ok: true as const,
  data: {
    user: { id: '01USER001', name: 'Pablo Azuara', email: 'pablo@empresa.com', account_type: 'company' as const },
    company: { id: '01COMPANY001', name: 'Acme Corp', is_verified: false },
    access_token: 'tok123',
    token_type: 'bearer' as const,
    expires_in: 3600,
  },
  error: null,
  retryAfter: null,
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/register-company']}>
      <Routes>
        <Route path="/register-company" element={<RegisterCompanyPage />} />
        <Route path="/empresa/perfil" element={<div>Perfil empresa</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

function fillForm() {
  fireEvent.change(screen.getByLabelText(/Nombre del representante/i), {
    target: { value: 'Pablo Azuara' },
  })
  fireEvent.change(screen.getByLabelText(/Email corporativo/i), {
    target: { value: 'pablo@empresa.com' },
  })
  fireEvent.change(screen.getByLabelText(/Nombre de la empresa/i), {
    target: { value: 'Acme Corp' },
  })
  fireEvent.change(screen.getByLabelText(/^Contraseña$/i), {
    target: { value: 'SecurePassword123!' },
  })
  fireEvent.change(screen.getByLabelText(/Confirmar contraseña/i), {
    target: { value: 'SecurePassword123!' },
  })
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('RegisterCompanyPage', () => {
  beforeEach(() => {
    vi.mocked(companyApi.registerCompany).mockResolvedValue(successResponse)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders the company registration form', () => {
    renderPage()
    expect(screen.getByLabelText(/Nombre del representante/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email corporativo/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Nombre de la empresa/i)).toBeInTheDocument()
  })

  it('calls registerCompany with correct payload on submit', async () => {
    renderPage()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta de empresa/i }))

    await waitFor(() =>
      expect(companyApi.registerCompany).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Pablo Azuara',
          email: 'pablo@empresa.com',
          company_name: 'Acme Corp',
          password: 'SecurePassword123!',
          password_confirmation: 'SecurePassword123!',
        }),
      ),
    )
  })

  it('calls setAuth with account_type company on success', async () => {
    renderPage()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta de empresa/i }))

    await waitFor(() =>
      expect(mockSetAuth).toHaveBeenCalledWith(
        expect.objectContaining({ account_type: 'company' }),
        'tok123',
        3600,
      ),
    )
  })

  it('navigates to /empresa/perfil on success', async () => {
    renderPage()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta de empresa/i }))

    await waitFor(() =>
      expect(screen.getByText('Perfil empresa')).toBeInTheDocument(),
    )
  })

  it('shows password mismatch error when passwords do not match', async () => {
    renderPage()

    fireEvent.change(screen.getByLabelText(/Nombre del representante/i), {
      target: { value: 'Pablo' },
    })
    fireEvent.change(screen.getByLabelText(/Email corporativo/i), {
      target: { value: 'p@e.com' },
    })
    fireEvent.change(screen.getByLabelText(/Nombre de la empresa/i), {
      target: { value: 'Corp' },
    })
    fireEvent.change(screen.getByLabelText(/^Contraseña$/i), {
      target: { value: 'SecurePassword123!' },
    })
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/i), {
      target: { value: 'Different123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta de empresa/i }))

    await waitFor(() =>
      expect(screen.getByText(/Las contraseñas no coinciden/i)).toBeInTheDocument(),
    )
    expect(companyApi.registerCompany).not.toHaveBeenCalled()
  })
})
