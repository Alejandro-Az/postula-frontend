import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import SavedJobsPage from '@/pages/public/SavedJobsPage'
import * as savedJobsApi from '@/lib/api/savedJobsApi'
import type { SavedJob } from '@/lib/api/types'
import type { PaginatedData, PaginatedMeta } from '@/lib/types/api'

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (opts && Object.keys(opts).length > 0) return `${key}:${JSON.stringify(opts)}`
      return key
    },
  }),
}))

vi.mock('@/lib/api/savedJobsApi')

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeMeta = (overrides: Partial<PaginatedMeta> = {}): PaginatedMeta => ({
  current_page: 1,
  per_page: 15,
  total: 1,
  last_page: 1,
  from: 1,
  to: 1,
  ...overrides,
})

const sampleSavedJob: SavedJob = {
  id: '01SAVED00000000000000001',
  status: 'saved',
  applied_at: null,
  notes: null,
  cv_generated_at: null,
  cv_package: null,
  created_at: '2026-03-01T00:00:00Z',
  updated_at: '2026-03-01T00:00:00Z',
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

const sampleSavedJob2: SavedJob = {
  ...sampleSavedJob,
  id: '01SAVED00000000000000002',
  status: 'applied',
  job: {
    ...sampleSavedJob.job,
    id: '01JOB00000000000000002',
    title: 'Diseñador UX',
    company_name: 'DesignCo',
  },
}

function makePaginatedResponse(jobs: SavedJob[], metaOverrides: Partial<PaginatedMeta> = {}): PaginatedData<SavedJob> {
  return {
    data: jobs,
    meta: makeMeta({ total: jobs.length, ...metaOverrides }),
    links: {},
  }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <SavedJobsPage />
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('SavedJobsPage', () => {
  beforeEach(() => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: makePaginatedResponse([sampleSavedJob]),
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows skeletons while loading', () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockReturnValue(new Promise(() => {}))
    renderPage()
    const skeletons = document.querySelectorAll('[aria-hidden="true"]')
    expect(skeletons.length).toBeGreaterThanOrEqual(1)
  })

  it('renders job title after successful load', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Desarrollador Laravel')).toBeInTheDocument()
    })
  })

  it('shows empty state when no saved jobs', async () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: makePaginatedResponse([]),
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('postula.savedJobs.empty')).toBeInTheDocument()
    })
  })

  it('shows error state on fetch failure', async () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Error', details: null },
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
  })

  it('removes job from list after delete', async () => {
    vi.mocked(savedJobsApi.deleteSavedJob).mockResolvedValue({
      ok: true,
      data: { message: 'Deleted' },
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Desarrollador Laravel')).toBeInTheDocument()
    })
    // delete button aria-label: "postula.savedJobs.delete <title>"
    const deleteBtn = screen.getByRole('button', { name: /postula\.savedJobs\.delete/ })
    fireEvent.click(deleteBtn)
    await waitFor(() => {
      expect(screen.queryByText('Desarrollador Laravel')).not.toBeInTheDocument()
    })
  })

  it('renders kanban columns for all statuses', async () => {
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('postula.status.saved')).toBeInTheDocument()
      expect(screen.getByText('postula.status.applied')).toBeInTheDocument()
      expect(screen.getByText('postula.status.interviewing')).toBeInTheDocument()
    })
  })

  it('search input filters jobs by title', async () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: makePaginatedResponse([sampleSavedJob, sampleSavedJob2]),
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Desarrollador Laravel')).toBeInTheDocument()
      expect(screen.getByText('Diseñador UX')).toBeInTheDocument()
    })
    fireEvent.change(screen.getByLabelText('Buscar vacantes guardadas'), {
      target: { value: 'Diseñador' },
    })
    await waitFor(() => {
      expect(screen.queryByText('Desarrollador Laravel')).not.toBeInTheDocument()
      expect(screen.getByText('Diseñador UX')).toBeInTheDocument()
    })
  })

  it('status filter shows only matching jobs', async () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: makePaginatedResponse([sampleSavedJob, sampleSavedJob2]),
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Desarrollador Laravel')).toBeInTheDocument()
    })
    fireEvent.change(screen.getByLabelText('Filtrar por estado'), {
      target: { value: 'applied' },
    })
    await waitFor(() => {
      expect(screen.queryByText('Desarrollador Laravel')).not.toBeInTheDocument()
      expect(screen.getByText('Diseñador UX')).toBeInTheDocument()
    })
  })

  it('clear filters button restores all jobs', async () => {
    vi.mocked(savedJobsApi.getSavedJobs).mockResolvedValue({
      ok: true,
      data: makePaginatedResponse([sampleSavedJob, sampleSavedJob2]),
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Desarrollador Laravel')).toBeInTheDocument()
    })
    fireEvent.change(screen.getByLabelText('Buscar vacantes guardadas'), {
      target: { value: 'zzz' },
    })
    await waitFor(() => {
      expect(screen.getByText('No encontramos vacantes guardadas con esos filtros')).toBeInTheDocument()
    })
    fireEvent.click(screen.getAllByText('Limpiar filtros')[0])
    await waitFor(() => {
      expect(screen.getByText('Desarrollador Laravel')).toBeInTheDocument()
      expect(screen.getByText('Diseñador UX')).toBeInTheDocument()
    })
  })
})
