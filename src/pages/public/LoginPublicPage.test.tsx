import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import LoginPublicPage from '@/pages/public/LoginPublicPage'
import { getMe, login } from '@/lib/api/authApi'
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

vi.mock('@/lib/api/authApi', () => ({
  login: vi.fn(),
  getMe: vi.fn(),
}))

// ── Fixtures ─────────────────────────────────────────────────────────────────

const loginOk = {
  ok: true as const,
  data: {
    access_token: 'tok_abc123',
    expires_in: 3600,
    token_type: 'bearer' as const,
    user: { id: '01TESTUSER0000000000000001', name: 'Ana García', email: 'ana@test.com', username: null },
  },
  error: null,
  retryAfter: null,
}

const meOk = {
  ok: true as const,
  data: {
    id: '01TESTUSER0000000000000001',
    name: 'Ana García',
    email: 'ana@test.com',
    username: null,
    account_type: 'user' as const,
    roles: ['user'],
    permissions: [],
  },
  error: null,
  retryAfter: null,
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderPage() {
  return render(
    <MemoryRouter>
      <LoginPublicPage />
    </MemoryRouter>,
  )
}

function fillAndSubmit(email = 'ana@test.com', password = 'Password1') {
  fireEvent.change(screen.getByLabelText('postula.auth.login.email'), {
    target: { value: email },
  })
  fireEvent.change(screen.getByLabelText('postula.auth.login.password'), {
    target: { value: password },
  })
  fireEvent.click(screen.getByRole('button', { name: 'postula.auth.login.submit' }))
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('LoginPublicPage', () => {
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

  it('renders email input, password input and submit button', () => {
    renderPage()
    expect(screen.getByLabelText('postula.auth.login.email')).toBeInTheDocument()
    expect(screen.getByLabelText('postula.auth.login.password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'postula.auth.login.submit' })).toBeInTheDocument()
  })

  it('renders link to register page', () => {
    renderPage()
    expect(screen.getByRole('link', { name: 'postula.auth.login.registerLink' })).toBeInTheDocument()
  })

  it('does not call login on empty form submit', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'postula.auth.login.submit' }))
    await waitFor(() => {
      expect(login).not.toHaveBeenCalled()
    })
  })

  it('shows invalid credentials error on AUTH_INVALID', async () => {
    vi.mocked(login).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'AUTH_INVALID', message: 'Bad credentials', details: null },
      retryAfter: null,
    })

    renderPage()
    fillAndSubmit()

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'postula.auth.errors.invalidCredentials',
      )
    })
  })

  it('calls setAuth and navigates to /inicio on success', async () => {
    vi.mocked(login).mockResolvedValue(loginOk)
    vi.mocked(getMe).mockResolvedValue(meOk)
    const setAuthSpy = vi.spyOn(useAuthStore.getState(), 'setAuth')

    renderPage()
    fillAndSubmit()

    await waitFor(() => {
      expect(setAuthSpy).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'ana@test.com' }),
        'tok_abc123',
        3600,
      )
      expect(navigateMock).toHaveBeenCalledWith('/inicio', { replace: true })
    })
  })

  it('shows loading state while submitting', async () => {
    // Use a promise that never resolves so isLoading stays true long enough to assert
    vi.mocked(login).mockReturnValue(new Promise(() => {}))

    renderPage()
    fillAndSubmit()

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'postula.auth.login.submitting' }),
      ).toBeDisabled()
    })
  })

  it('navigates company users to /empresa/dashboard on success', async () => {
    vi.mocked(login).mockResolvedValue({
      ...loginOk,
      data: {
        ...loginOk.data,
        user: {
          ...loginOk.data.user,
          account_type: 'user' as const,
        },
      },
    })
    vi.mocked(getMe).mockResolvedValue({
      ...meOk,
      data: {
        ...meOk.data,
        account_type: 'user',
        roles: ['company'],
      },
    })

    renderPage()
    fillAndSubmit()

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/empresa/dashboard', { replace: true })
    })
  })

  it('uses login account_type as fallback when /auth/me fails', async () => {
    vi.mocked(login).mockResolvedValue({
      ...loginOk,
      data: {
        ...loginOk.data,
        user: {
          ...loginOk.data.user,
          account_type: 'company' as const,
        },
      },
    })
    vi.mocked(getMe).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Temporary error', details: null },
      retryAfter: null,
    })

    renderPage()
    fillAndSubmit()

    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/empresa/dashboard', { replace: true })
    })
  })
})
