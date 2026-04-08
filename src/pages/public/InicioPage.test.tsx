import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import InicioPage from '@/pages/public/InicioPage'
import * as postulaApi from '@/lib/api/postulaApi'
import * as savedJobsApi from '@/lib/api/savedJobsApi'
import useAuthStore from '@/lib/store/authStore'
import type { DashboardData, SavedJob } from '@/lib/api/types'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (opts && Object.keys(opts).length > 0) return `${key}:${JSON.stringify(opts)}`
      return key
    },
  }),
}))

vi.mock('@/lib/api/postulaApi', async (importOriginal) => {
  const original = await importOriginal<typeof postulaApi>()
  return { ...original, getDashboard: vi.fn() }
})

vi.mock('@/lib/api/savedJobsApi', async (importOriginal) => {
  const original = await importOriginal<typeof savedJobsApi>()
  return { ...original, getSavedJobs: vi.fn() }
})

// ── Fixtures ──────────────────────────────────────────────────────────────────

const emptySavedJobsByStatus = {
  saved: 0,
  applied: 0,
  interviewing: 0,
  accepted: 0,
  rejected: 0,
}

const sampleRecentJob: SavedJob = {
  id: '01SAVED00000000000000001',
  status: 'applied',
  applied_at: '2026-03-10T00:00:00Z',
  notes: null,
  cv_generated_at: null,
  cv_package: null,
  created_at: '2026-03-10T00:00:00Z',
  updated_at: '2026-03-10T00:00:00Z',
  job: {
    id: '01JOB00000000000000001',
    title: 'Desarrollador Laravel',
    company_name: 'TechCo',
    company_logo_url: null,
    location: 'Remoto',
    is_remote: true,
    seniority_level: 'mid',
    contract_type: null,
    salary_range: null,
    source: 'bumeran',
    apply_url: 'https://example.com/apply',
    published_at: null,
    scraped_at: '2026-03-01T00:00:00Z',
    match_score: null,
    description_excerpt: '',
  },
}

const makeData = (overrides: Partial<DashboardData> = {}): DashboardData => ({
  profile: {
    has_cv: true,
    has_embedding: true,
    desired_title: 'Dev Laravel',
    seniority_level: 'mid',
    cv_word_count: 400,
  },
  saved_jobs: {
    total: 3,
    by_status: { ...emptySavedJobsByStatus, applied: 2, interviewing: 1 },
    with_cv_package: 1,
    recent: [sampleRecentJob],
  },
  platform: {
    active_job_listings: 142,
  },
  ...overrides,
})

function renderPage() {
  return render(
    <MemoryRouter>
      <InicioPage />
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('InicioPage', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: '1', name: 'Ana García', email: 'ana@example.com' } })
    vi.mocked(postulaApi.getDashboard).mockResolvedValue({
      ok: true,
      data: makeData(),
      error: null,
      retryAfter: null,
    })
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: {
        data: [{ ...sampleRecentJob, id: 'saved1', status: 'saved' }, sampleRecentJob],
        links: {},
        meta: {
          current_page: 1,
          total: 2,
          per_page: 50,
          last_page: 1,
          from: 1,
          to: 2,
        }
      },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    useAuthStore.setState({ user: null, token: null, expiresAt: null })
  })

  it('shows loading skeletons while fetching', () => {
    vi.mocked(postulaApi.getDashboard).mockReturnValue(new Promise(() => {}))
    vi.mocked(savedJobsApi.getSavedJobs).mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(document.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('renders greeting with user first name', async () => {
    renderPage()
    await waitFor(() => {
      expect(
        screen.getByText(/postula\.inicio\.greetingNamed/),
      ).toBeInTheDocument()
    })
  })

  it('renders stat cards after load', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('postula.inicio.statTotalSaved')).toBeInTheDocument()
      expect(screen.getByText('postula.inicio.statCvPackages')).toBeInTheDocument()
      expect(screen.getByText('postula.inicio.statActiveListings')).toBeInTheDocument()
    })
  })

  it('shows onboarding card when has_cv is false', async () => {
    vi.mocked(postulaApi.getDashboard).mockResolvedValue({
      ok: true,
      data: makeData({ profile: { has_cv: false, has_embedding: false, desired_title: null, seniority_level: null, cv_word_count: null } }),
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('postula.inicio.onboardingTitle')).toBeInTheDocument()
    })
  })

  it('does not show onboarding card when has_cv is true', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.queryByText('postula.inicio.onboardingTitle')).not.toBeInTheDocument()
    })
  })

  it('renders recent saved job titles', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getAllByText('Desarrollador Laravel').length).toBeGreaterThan(0)
    })
  })

  it('shows empty recent state when no recent jobs', async () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: {
        data: [],
        links: {},
        meta: {
          current_page: 1,
          total: 0,
          per_page: 50,
          last_page: 1,
          from: null,
          to: null,
        }
      },
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Sin vacantes guardadas.')).toBeInTheDocument()
      expect(screen.getByText('Sin vacantes aplicadas.')).toBeInTheDocument()
    })
  })

  it('shows error alert on fetch failure', async () => {
    vi.mocked(postulaApi.getDashboard).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Internal error', details: null },
      retryAfter: null,
    })
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: {
        data: [],
        links: {},
        meta: { current_page: 1, total: 0, per_page: 50, last_page: 1, from: null, to: null }
      },
      error: null, retryAfter: null
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('postula.inicio.loadError')).toBeInTheDocument()
    })
  })

  it('renders status badge on recent saved jobs', async () => {
    renderPage()
    await waitFor(() => {
      // StatusBadge appears on the recent saved job (status: 'applied')
      expect(screen.getAllByText('postula.status.applied').length).toBeGreaterThan(0)
    })
  })

  it('renders quick action links', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'postula.inicio.searchAction' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'postula.inicio.savedAction' })).toBeInTheDocument()
    })
  })
})
