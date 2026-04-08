import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import RegisterInvitedPage from '@/pages/public/RegisterInvitedPage'
import { registerInvited } from '@/lib/api/postulaApi'
import useAuthStore from '@/lib/store/authStore'

// ── Mocks ────────────────────────────────────────────────────────────────────

const navigateMock = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => navigateMock }
})

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

vi.mock('@/lib/api/postulaApi', () => ({
  registerInvited: vi.fn(),
}))

// ── Fixtures ─────────────────────────────────────────────────────────────────

const VALID_CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ123456' // 32 chars

const registerOk = {
  ok: true as const,
  data: {
    access_token: 'tok_new123',
    expires_in: 3600,
    token_type: 'bearer' as const,
    user: { id: '01NEWUSER00000000000000001', name: 'Carlos López', email: 'carlos@test.com' },
  },
  error: null,
  retryAfter: null,
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderPage(initialEntry = '/register') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <RegisterInvitedPage />
    </MemoryRouter>,
  )
}

function fillForm(overrides: Partial<Record<string, string>> = {}) {
  const fields = {
    name: 'Carlos López',
    email: 'carlos@test.com',
    password: 'Password1',
    password_confirmation: 'Password1',
    invitation_code: VALID_CODE,
    ...overrides,
  }

  fireEvent.change(screen.getByLabelText('postula.auth.register.name'), {
    target: { value: fields.name },
  })
  fireEvent.change(screen.getByLabelText('postula.auth.register.email'), {
    target: { value: fields.email },
  })
  fireEvent.change(screen.getByLabelText('postula.auth.register.password'), {
    target: { value: fields.password },
  })
  fireEvent.change(screen.getByLabelText('postula.auth.register.passwordConfirmation'), {
    target: { value: fields.password_confirmation },
  })
  fireEvent.change(screen.getByLabelText('postula.auth.register.invitationCode'), {
    target: { value: fields.invitation_code },
  })
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('RegisterInvitedPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({
      hasHydrated: true,
      user: null,
      token: null,
      expiresAt: null,
      permissions: [],
      roles: [],
    })
  })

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

  it('renders all form fields and submit button', () => {
    renderPage()
    expect(screen.getByLabelText('postula.auth.register.name')).toBeInTheDocument()
    expect(screen.getByLabelText('postula.auth.register.email')).toBeInTheDocument()
    expect(screen.getByLabelText('postula.auth.register.password')).toBeInTheDocument()
    expect(screen.getByLabelText('postula.auth.register.passwordConfirmation')).toBeInTheDocument()
    expect(screen.getByLabelText('postula.auth.register.invitationCode')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'postula.auth.register.submit' })).toBeInTheDocument()
  })

  it('pre-fills invitation_code from ?code= URL param', () => {
    renderPage(`/register?code=${VALID_CODE}`)
    expect(screen.getByLabelText('postula.auth.register.invitationCode')).toHaveValue(VALID_CODE)
  })

  it('does not call API on empty submit', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'postula.auth.register.submit' }))
    await waitFor(() => {
      expect(registerInvited).not.toHaveBeenCalled()
    })
  })

  it('shows INVITATION_INVALID error', async () => {
    vi.mocked(registerInvited).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'INVITATION_INVALID', message: 'Invalid code', details: null },
      retryAfter: null,
    })

    renderPage()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'postula.auth.register.submit' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'postula.auth.errors.invitationInvalid',
      )
    })
  })

  it('calls setAuth and navigates to /mi-perfil on success', async () => {
    vi.mocked(registerInvited).mockResolvedValue(registerOk)
    const setAuthSpy = vi.spyOn(useAuthStore.getState(), 'setAuth')

    renderPage()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'postula.auth.register.submit' }))

    await waitFor(() => {
      expect(setAuthSpy).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'carlos@test.com' }),
        'tok_new123',
        3600,
      )
      expect(navigateMock).toHaveBeenCalledWith('/mi-perfil', { replace: true })
    })
  })

  it('shows loading state while submitting', async () => {
    // Use a promise that never resolves so isLoading stays true long enough to assert
    vi.mocked(registerInvited).mockReturnValue(new Promise(() => {}))

    renderPage()
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: 'postula.auth.register.submit' }))

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'postula.auth.register.submitting' }),
      ).toBeDisabled()
    })
  })
})
