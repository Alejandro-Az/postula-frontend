import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import LandingPage from '@/pages/public/LandingPage'
import * as reviewsApi from '@/lib/api/reviewsApi'
import * as contactApi from '@/lib/api/contactApi'
import type { FeaturedReview } from '@/lib/api/reviewsApi'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api/reviewsApi')
vi.mock('@/lib/api/contactApi')
const authState: {
  user: null | { id: string; name: string; email: string; account_type?: 'company' | 'user' | null }
  roles: string[]
} = {
  user: null,
  roles: [],
}

vi.mock('@/lib/store/authStore', () => ({
  default: Object.assign(
    (selector: (s: typeof authState) => unknown) => selector(authState),
    { getState: () => ({ ...authState, token: null }) },
  ),
}))

// ── Fixtures ──────────────────────────────────────────────────────────────────

const sampleReviews: FeaturedReview[] = [
  {
    public_id: '01REVIEW0000000000000001',
    rating: 5,
    content: 'Encontré trabajo en dos semanas gracias a esta plataforma.',
    created_at: '2026-03-01T00:00:00Z',
  },
  {
    public_id: '01REVIEW0000000000000002',
    rating: 4,
    content: 'El match score es muy preciso y el paquete de CV me ahorró horas.',
    created_at: '2026-03-05T00:00:00Z',
  },
]

function renderPage() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('LandingPage — ReviewsSection (FE-17)', () => {
  beforeEach(() => {
    authState.user = null
    authState.roles = []
    vi.mocked(reviewsApi.getFeaturedReviews).mockResolvedValue({
      ok: true,
      data: sampleReviews,
      error: null,
      retryAfter: null,
    })
    vi.mocked(contactApi.submitContact).mockResolvedValue({
      ok: true,
      data: { message: 'Tu mensaje fue enviado. Te respondemos en menos de 48 horas.' },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    authState.user = null
    authState.roles = []
  })

  it('shows reviews when API returns data', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Lo que dicen nuestros usuarios')).toBeInTheDocument()
      expect(screen.getByText(/"Encontré trabajo en dos semanas/)).toBeInTheDocument()
      expect(screen.getByText(/"El match score es muy preciso/)).toBeInTheDocument()
    })
  })

  it('hides reviews section when API returns empty array', async () => {
    vi.mocked(reviewsApi.getFeaturedReviews).mockResolvedValue({
      ok: true,
      data: [],
      error: null,
      retryAfter: null,
    })
    renderPage()
    // Give it time to resolve
    await waitFor(() => {
      expect(screen.queryByText('Lo que dicen nuestros usuarios')).not.toBeInTheDocument()
    })
  })

  it('hides reviews section on API failure', async () => {
    vi.mocked(reviewsApi.getFeaturedReviews).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Error', details: null },
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.queryByText('Lo que dicen nuestros usuarios')).not.toBeInTheDocument()
    })
  })
})

describe('LandingPage — ContactSection (FE-16)', () => {
  beforeEach(() => {
    authState.user = null
    authState.roles = []
    vi.mocked(reviewsApi.getFeaturedReviews).mockResolvedValue({
      ok: true,
      data: [],
      error: null,
      retryAfter: null,
    })
    vi.mocked(contactApi.submitContact).mockResolvedValue({
      ok: true,
      data: { message: 'Tu mensaje fue enviado. Te respondemos en menos de 48 horas.' },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    authState.user = null
    authState.roles = []
  })

  it('renders contact form', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByLabelText('Nombre')).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInTheDocument()
      expect(screen.getByLabelText('Asunto')).toBeInTheDocument()
      expect(screen.getByLabelText('Mensaje')).toBeInTheDocument()
    })
  })

  it('submits form and shows success message', async () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana García' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } })
    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: 'Consulta general' } })
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Hola, tengo una pregunta.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    await waitFor(() => {
      expect(contactApi.submitContact).toHaveBeenCalledWith({
        name: 'Ana García',
        email: 'ana@example.com',
        subject: 'Consulta general',
        message: 'Hola, tengo una pregunta.',
      })
      expect(screen.getByText('Tu mensaje fue enviado.')).toBeInTheDocument()
      expect(screen.getByText('Te respondemos en menos de 48 horas.')).toBeInTheDocument()
    })
  })

  it('shows rate limit error on 429', async () => {
    vi.mocked(contactApi.submitContact).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests', details: null },
      retryAfter: null,
    })
    renderPage()
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana García' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ana@example.com' } })
    fireEvent.change(screen.getByLabelText('Asunto'), { target: { value: 'Consulta' } })
    fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Mensaje de prueba.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
  })

  it('does not submit when required fields are empty', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    await waitFor(() => {
      expect(contactApi.submitContact).not.toHaveBeenCalled()
    })
  })
})

describe('LandingPage — authenticated CTA', () => {
  beforeEach(() => {
    authState.user = {
      id: '01COMPANY',
      name: 'Empresa Demo',
      email: 'empresa@test.com',
      account_type: 'user',
    }
    authState.roles = ['company']
    vi.mocked(reviewsApi.getFeaturedReviews).mockResolvedValue({
      ok: true,
      data: [],
      error: null,
      retryAfter: null,
    })
    vi.mocked(contactApi.submitContact).mockResolvedValue({
      ok: true,
      data: { message: 'Tu mensaje fue enviado. Te respondemos en menos de 48 horas.' },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    authState.user = null
    authState.roles = []
  })

  it('sends company users to the company dashboard', async () => {
    renderPage()

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Ir a mi panel/i })).toHaveAttribute(
        'href',
        '/empresa/dashboard',
      )
    })
  })
})
