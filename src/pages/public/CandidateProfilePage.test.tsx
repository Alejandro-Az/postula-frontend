import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import CandidateProfilePage from '@/pages/public/CandidateProfilePage'
import * as candidateProfileApi from '@/lib/api/candidateProfileApi'
import * as careerApi from '@/lib/api/careerApi'
import type { CandidateProfile } from '@/lib/api/types'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (opts && Object.keys(opts).length > 0) return `${key}:${JSON.stringify(opts)}`
      return key
    },
  }),
}))

vi.mock('@/lib/api/candidateProfileApi')
vi.mock('@/lib/api/careerApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/lib/store/authStore', () => ({
  default: Object.assign(
    (selector: (s: { user: { email: string } | null }) => unknown) =>
      selector({ user: { email: 'test@example.com' } }),
    { getState: () => ({ user: { email: 'test@example.com' }, token: null }) },
  ),
}))

// Mock career sub-components to avoid deep dependency chains in these tests
vi.mock('@/components/profile/PreferredPositionsCard', () => ({
  default: () => <div data-testid="preferred-positions-card" />,
}))
vi.mock('@/components/profile/SatelliteJobsCard', () => ({
  default: () => <div data-testid="satellite-jobs-card" />,
}))

// ── Fixtures ──────────────────────────────────────────────────────────────────

const emptyProfile: CandidateProfile = {
  id: '01PROFILE000000000000001',
  desired_title: null,
  desired_location: null,
  open_to_remote: false,
  seniority_level: null,
  has_cv: false,
  cv_word_count: null,
  cv_updated_at: null,
  has_embedding: false,
  is_open_to_work: false,
  created_at: '2026-03-01T00:00:00Z',
  updated_at: '2026-03-01T00:00:00Z',
}

const profileWithCv: CandidateProfile = {
  ...emptyProfile,
  desired_title: 'Desarrollador Laravel',
  desired_location: 'Buenos Aires',
  open_to_remote: true,
  seniority_level: 'mid',
  has_cv: true,
  cv_word_count: 450,
  cv_updated_at: '2026-03-15T12:00:00Z',
  has_embedding: true,
}

const careerCacheEmpty = {
  ok: true as const,
  data: { satellite_jobs: null, aspirations_analysis: null, preferred_positions: null, is_stale: false },
  error: null,
  retryAfter: null,
}

function renderPage() {
  return render(
    <MemoryRouter>
      <CandidateProfilePage />
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('CandidateProfilePage', () => {
  beforeEach(() => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: true,
      data: emptyProfile,
      error: null,
      retryAfter: null,
    })
    vi.mocked(careerApi.getCareerAnalysis).mockResolvedValue(careerCacheEmpty)
    vi.mocked(candidateProfileApi.updateVisibility).mockResolvedValue({
      ok: true,
      data: { is_open_to_work: true },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows skeleton while loading', () => {
    vi.mocked(candidateProfileApi.getProfile).mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(document.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('shows page title after successful load', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'postula.profile.title' })).toBeInTheDocument()
    })
  })

  it('shows onboarding banner when has_cv is false', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('postula.profile.noCvTitle')).toBeInTheDocument()
    })
  })

  it('does not show onboarding banner when has_cv is true', async () => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: true,
      data: profileWithCv,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.queryByText('postula.profile.noCvTitle')).not.toBeInTheDocument()
    })
  })

  it('shows CV summary in the hero when has_cv is true', async () => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: true,
      data: profileWithCv,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('CV cargado')).toBeInTheDocument()
      expect(screen.getAllByText(/postula\.profile\.cvUpdatedAt/).length).toBeGreaterThan(0)
    })
  })

  it('shows error state on load failure', async () => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Error', details: null },
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('postula.profile.loadError')).toBeInTheDocument()
    })
  })

  it('pre-fills form with desired_location from profile data', async () => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: true,
      data: profileWithCv,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      const locInput = screen.getByLabelText('postula.profile.desiredLocation') as HTMLInputElement
      expect(locInput.value).toBe('Buenos Aires')
    })
  })

  it('calls updateProfile on form submit', async () => {
    vi.mocked(candidateProfileApi.updateProfile).mockResolvedValue({
      ok: true,
      data: emptyProfile,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'postula.profile.save' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'postula.profile.save' }))
    await waitFor(() => {
      expect(candidateProfileApi.updateProfile).toHaveBeenCalled()
    })
  })

  it('shows success message after successful save', async () => {
    vi.mocked(candidateProfileApi.updateProfile).mockResolvedValue({
      ok: true,
      data: emptyProfile,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'postula.profile.save' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'postula.profile.save' }))
    await waitFor(() => {
      expect(screen.getByText('postula.profile.saveSuccess')).toBeInTheDocument()
    })
  })

  it('shows save error alert on API failure', async () => {
    vi.mocked(candidateProfileApi.updateProfile).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Internal server error', details: null },
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'postula.profile.save' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'postula.profile.save' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('postula.profile.saveError')).toBeInTheDocument()
    })
  })

  it('shows cv_text textarea after clicking Pegar CV', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Pegar CV/i })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Pegar CV/i }))
    expect(screen.getByLabelText('postula.profile.cvPlaceholder')).toBeInTheDocument()
  })

  it('calls updateProfile with cv_text when Guardar CV is clicked', async () => {
    vi.mocked(candidateProfileApi.updateProfile).mockResolvedValue({
      ok: true,
      data: emptyProfile,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Pegar CV/i })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /Pegar CV/i }))
    fireEvent.change(screen.getByLabelText('postula.profile.cvPlaceholder'), {
      target: { value: 'Mi experiencia profesional...' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Guardar CV/i }))
    await waitFor(() => {
      expect(candidateProfileApi.updateProfile).toHaveBeenCalledWith(
        expect.objectContaining({ cv_text: 'Mi experiencia profesional...' }),
      )
    })
  })

  it('renders career cards', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByTestId('preferred-positions-card')).toBeInTheDocument()
      expect(screen.getByTestId('satellite-jobs-card')).toBeInTheDocument()
    })
  })

  it('shows link to configuracion', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Configuración de cuenta/i })).toBeInTheDocument()
    })
  })

  // ── FE-E01: Visibility toggle ────────────────────────────────────────────────

  it('shows visibility toggle in the profile page', async () => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: true,
      data: { ...emptyProfile, is_open_to_work: false },
      error: null,
      retryAfter: null,
    })
    render(<MemoryRouter><CandidateProfilePage /></MemoryRouter>)
    await waitFor(() =>
      expect(screen.getByText(/Visibilidad para empresas/i)).toBeInTheDocument(),
    )
    expect(screen.getByRole('switch')).toBeInTheDocument()
  })

  it('calls updateVisibility when toggle is clicked', async () => {
    vi.mocked(candidateProfileApi.getProfile).mockResolvedValue({
      ok: true,
      data: { ...emptyProfile, is_open_to_work: false },
      error: null,
      retryAfter: null,
    })
    vi.mocked(candidateProfileApi.updateVisibility).mockResolvedValue({
      ok: true,
      data: { is_open_to_work: true },
      error: null,
      retryAfter: null,
    })

    render(<MemoryRouter><CandidateProfilePage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByRole('switch')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('switch'))

    await waitFor(() =>
      expect(candidateProfileApi.updateVisibility).toHaveBeenCalledWith(true),
    )
  })
})
