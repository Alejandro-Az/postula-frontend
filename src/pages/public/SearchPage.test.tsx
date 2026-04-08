import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import SearchPage from '@/pages/public/SearchPage'
import { useJobSearch } from '@/lib/hooks/useJobSearch'
import type { UseJobSearchReturn } from '@/lib/hooks/useJobSearch'
import type { JobListing } from '@/lib/api/types'
import { toast } from 'sonner'
import * as jobsApi from '@/lib/api/jobsApi'

// ── Mocks ────────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: Record<string, unknown>) => {
    if (opts && Object.keys(opts).length > 0) return `${key}:${JSON.stringify(opts)}`
    return key
  }}),
}))

vi.mock('@/lib/hooks/useJobSearch')

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/api/jobsApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api/jobsApi')>()
  return { ...actual, submitJob: vi.fn() }
})

// Mock savedJobsApi — getSavedJobs is called on mount to pre-populate savedMap
vi.mock('@/lib/api/savedJobsApi', () => ({
  getSavedJobs: vi.fn().mockResolvedValue({ ok: true, data: { data: [], meta: null }, error: null }),
  saveJob: vi.fn(),
}))

// ── Fixtures ─────────────────────────────────────────────────────────────────

const makeHookState = (overrides: Partial<UseJobSearchReturn> = {}): UseJobSearchReturn => ({
  results: [],
  links: null,
  meta: null,
  isLoading: false,
  error: null,
  lastQuery: '',
  isCoolingDown: false,
  cooldownSeconds: 0,
  search: vi.fn(),
  clearError: vi.fn(),
  reset: vi.fn(),
  ...overrides,
})

const makeMeta = (overrides: Record<string, unknown> = {}) => ({
  query: 'laravel',
  limit: 20,
  count: 10,
  current_page: 1,
  per_page: 20,
  total: 37,
  last_page: 2,
  location: null,
  is_remote: null,
  source: null,
  ...overrides,
})

const sampleJob: JobListing = {
  id: '01JOB00000000000000000001',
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
  match_score: 0.91,
  description_excerpt: 'Buscamos desarrollador Laravel con experiencia en APIs REST.',
}

const makeJob = (index: number, overrides: Partial<JobListing> = {}): JobListing => ({
  ...sampleJob,
  id: `01JOB${String(index).padStart(20, '0')}`,
  title: `Vacante ${index}`,
  apply_url: `https://example.com/apply/${index}`,
  ...overrides,
})

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderPage(initialEntries: string[] = ['/buscar']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <SearchPage />
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('SearchPage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.mocked(useJobSearch).mockReturnValue(makeHookState())
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  it('renders search input and button in initial state', () => {
    renderPage()
    expect(screen.getByRole('search')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'postula.search.button' })).toBeInTheDocument()
  })

  it('shows title and subtitle before first search', () => {
    renderPage()
    expect(screen.getByText('postula.search.title')).toBeInTheDocument()
    expect(screen.getByText('postula.search.subtitleAlt')).toBeInTheDocument()
  })

  it('calls search when form is submitted', async () => {
    const searchMock = vi.fn()
    vi.mocked(useJobSearch).mockReturnValue(makeHookState({ search: searchMock }))

    renderPage()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'developer PHP' } })
    fireEvent.submit(screen.getByRole('search'))

    await waitFor(() => {
      expect(searchMock).toHaveBeenCalledWith(
        'developer PHP',
        expect.objectContaining({ page: 1, per_page: 20 }),
      )
    })
  })

  it('does not call search when query is empty', async () => {
    const searchMock = vi.fn()
    vi.mocked(useJobSearch).mockReturnValue(makeHookState({ search: searchMock }))

    renderPage()
    fireEvent.submit(screen.getByRole('search'))

    await waitFor(() => {
      expect(searchMock).not.toHaveBeenCalled()
    })
  })

  it('does not auto-search while typing', async () => {
    const searchMock = vi.fn()
    vi.mocked(useJobSearch).mockReturnValue(makeHookState({ search: searchMock }))

    renderPage()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'abogado' } })

    await waitFor(() => {
      expect(searchMock).not.toHaveBeenCalled()
    })
  })

  it('renders skeletons while loading', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({ isLoading: true, lastQuery: 'php' }),
    )
    renderPage()
    // 4 skeletons — each has aria-hidden="true"
    const skeletons = document.querySelectorAll('[aria-hidden="true"]')
    expect(skeletons.length).toBeGreaterThanOrEqual(4)
  })

  it('renders job cards when results are present', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({ results: [sampleJob], lastQuery: 'laravel' }),
    )
    renderPage()
    expect(screen.getByRole('heading', { name: 'Desarrollador Laravel' })).toBeInTheDocument()
  })

  it('changes per_page and triggers a new search automatically', async () => {
    const searchMock = vi.fn()
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({
        search: searchMock,
        lastQuery: 'laravel',
        meta: makeMeta(),
      }),
    )

    renderPage(['/buscar?q=laravel'])

    fireEvent.change(screen.getByLabelText('Resultados por página'), { target: { value: '10' } })

    await waitFor(() => {
      expect(searchMock).toHaveBeenLastCalledWith(
        'laravel',
        expect.objectContaining({ page: 1, per_page: 10 }),
      )
    })
  })

  it('uses backend pagination when going to the next page', async () => {
    const searchMock = vi.fn()
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({
        results: Array.from({ length: 10 }, (_, index) => makeJob(index + 1)),
        search: searchMock,
        links: { first: '?page=1', last: '?page=4', prev: null, next: '?page=2' },
        lastQuery: 'laravel',
        meta: makeMeta({ total: 37, last_page: 4 }),
      }),
    )

    renderPage(['/buscar?q=laravel'])
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))

    await waitFor(() => {
      expect(searchMock).toHaveBeenLastCalledWith(
        'laravel',
        expect.objectContaining({ page: 2, per_page: 20 }),
      )
    })
  })

  it('shows empty state after search with no results', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({ results: [], lastQuery: 'cobol' }),
    )
    renderPage()
    // The t() mock renders key + JSON opts, e.g. "postula.search.noResults:{\"query\":\"cobol\"}"
    expect(
      screen.getByText(/postula\.search\.noResults:/),
    ).toBeInTheDocument()
  })

  it('shows SEARCH_UNAVAILABLE alert on 503', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({ error: { code: 'SEARCH_UNAVAILABLE' }, lastQuery: 'java' }),
    )
    renderPage()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.getByText('postula.search.errors.unavailableTitle'),
    ).toBeInTheDocument()
  })

  it('shows RATE_LIMIT_EXCEEDED alert on 429', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({
        error: { code: 'RATE_LIMIT_EXCEEDED', retryAfter: 30 },
        isCoolingDown: true,
        cooldownSeconds: 30,
        lastQuery: 'java',
      }),
    )
    renderPage()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(
      screen.getByText('postula.search.errors.rateLimitTitle'),
    ).toBeInTheDocument()
  })

  it('shows UNKNOWN error alert', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({
        error: { code: 'UNKNOWN', message: 'Server exploded' },
        lastQuery: 'java',
      }),
    )
    renderPage()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('postula.search.errors.unknownTitle')).toBeInTheDocument()
  })

  it('shows fallback banner when fallback_applied=true and exact_total=0', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({
        results: [
          makeJob(1, { match_type: 'related' }),
          makeJob(2, { match_type: 'related' }),
        ],
        lastQuery: 'abogado',
        meta: makeMeta({ query: 'abogado', count: 2, total: 2, last_page: 1, fallback_applied: true, exact_total: 0 }),
      }),
    )

    renderPage()
    expect(screen.getByText('postula.search.fallbackTitle')).toBeInTheDocument()
  })

  it('disables the search button while cooling down', () => {
    vi.mocked(useJobSearch).mockReturnValue(
      makeHookState({ isCoolingDown: true, cooldownSeconds: 45, lastQuery: 'php' }),
    )
    renderPage()
    // Button shows the countdown (compact post-search bar)
    expect(screen.getByRole('button', { name: '45s' })).toBeDisabled()
  })

  it('renders "Tengo una vacante" button', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'postula.search.haveJobButton' })).toBeInTheDocument()
  })

  it('opens submit modal on "Tengo una vacante" click', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'postula.search.haveJobButton' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cerrar modal' })).toBeInTheDocument()
    })
  })

  it('shows the new multi-field form fields inside the modal', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'postula.search.haveJobButton' }))
    await waitFor(() => {
      expect(screen.getByLabelText('URL de la vacante')).toBeInTheDocument()
      expect(screen.getByLabelText('Nombre del puesto')).toBeInTheDocument()
      expect(screen.getByLabelText('Empresa')).toBeInTheDocument()
      expect(screen.getByLabelText('Ubicación de la vacante')).toBeInTheDocument()
      expect(screen.getByLabelText('Descripción de la vacante')).toBeInTheDocument()
    })
  })

  it('shows success toast on successful form submit', async () => {
    vi.mocked(jobsApi.submitJob).mockResolvedValue({
      ok: true,
      data: {
        job: {
          id: '01JOB99',
          title: 'Dev PHP',
          company_name: 'Startup',
          company_logo_url: null,
          location: null,
          is_remote: false,
          seniority_level: null,
          contract_type: null,
          salary_range: null,
          source: 'user_submitted',
          apply_url: 'https://example.com',
          published_at: null,
          scraped_at: '2026-03-26T00:00:00Z',
          match_score: null,
          description_excerpt: '',
        },
        saved_job: { id: 'SJ001' },
      },
      error: null,
      retryAfter: null,
    })

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'postula.search.haveJobButton' }))

    await waitFor(() => expect(screen.getByLabelText('URL de la vacante')).toBeInTheDocument())

    // Fill required fields
    fireEvent.change(screen.getByLabelText('URL de la vacante'), { target: { value: 'https://example.com/job' } })
    fireEvent.change(screen.getByLabelText('Nombre del puesto'), { target: { value: 'Dev PHP' } })
    fireEvent.change(screen.getByLabelText('Empresa'), { target: { value: 'Startup' } })
    fireEvent.change(screen.getByLabelText('Ubicación de la vacante'), { target: { value: 'Remoto' } })
    fireEvent.change(screen.getByLabelText('Descripción de la vacante'), { target: { value: 'Buscamos dev PHP con 3 años de experiencia.' } })

    fireEvent.click(screen.getByRole('button', { name: 'Agregar vacante' }))

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('¡Vacante agregada! Ya quedó guardada en tu perfil.')
    })
  })

  it('shows error message when submit returns URL_NOT_ALLOWED', async () => {
    vi.mocked(jobsApi.submitJob).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'URL_NOT_ALLOWED', message: 'URL not allowed', details: null },
      retryAfter: null,
    })

    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'postula.search.haveJobButton' }))

    await waitFor(() => expect(screen.getByLabelText('URL de la vacante')).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText('URL de la vacante'), { target: { value: 'https://localhost/job' } })
    fireEvent.change(screen.getByLabelText('Nombre del puesto'), { target: { value: 'Dev PHP' } })
    fireEvent.change(screen.getByLabelText('Empresa'), { target: { value: 'Startup' } })
    fireEvent.change(screen.getByLabelText('Ubicación de la vacante'), { target: { value: 'CDMX' } })
    fireEvent.change(screen.getByLabelText('Descripción de la vacante'), { target: { value: 'Descripción.' } })

    fireEvent.click(screen.getByRole('button', { name: 'Agregar vacante' }))

    await waitFor(() => {
      expect(screen.getByText(/URL no está permitida/)).toBeInTheDocument()
    })
  })
})
