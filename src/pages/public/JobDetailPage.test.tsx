import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import JobDetailPage from '@/pages/public/JobDetailPage'
import * as savedJobsApi from '@/lib/api/savedJobsApi'
import * as useCvGenerationModule from '@/lib/hooks/useCvGeneration'
import type { SavedJob } from '@/lib/api/types'
import type { UseCvGenerationReturn } from '@/lib/hooks/useCvGeneration'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@/lib/api/savedJobsApi')
vi.mock('@/lib/hooks/useCvGeneration')
vi.mock('@/lib/api/jobsApi')
import * as jobsApi from '@/lib/api/jobsApi'
import type { JobDetail } from '@/lib/api/types'

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeCvHookState = (overrides: Partial<UseCvGenerationReturn> = {}): UseCvGenerationReturn => ({
  status: 'idle',
  error: null,
  start: vi.fn(),
  reset: vi.fn(),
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
    match_score: 0.85,
    description_excerpt: 'Buscamos dev Laravel.',
  },
}

const savedJobWithCv: SavedJob = {
  ...sampleSavedJob,
  cv_generated_at: '2026-03-02T00:00:00Z',
  cv_package: {
    adapted_cv: 'CV adaptado',
    cover_letter: 'Carta',
    why_apply: {
      why_apply_paragraph: 'Motivo',
      match_percentage: 80,
      verdict: 'Buena compatibilidad.',
      strong_points: [],
      areas_to_improve: [],
      reasons_in_favor: [],
      points_to_investigate: [],
      key_tips: { for_this_vacancy: [], for_future_search: [] },
    },
    interview_questions: 'Preguntas',
    study_plan: { topics: [] },
  },
}

const sampleJobDetail: JobDetail = {
  ...sampleSavedJob.job,
  description: 'Descripción completa de la vacante de Laravel.',
  description_structured: null,
  match_with_profile: null,
}

const jobDetailWithMatch: JobDetail = {
  ...sampleSavedJob.job,
  description: 'Descripción completa.',
  description_structured: {
    descripcion_puesto: 'Rol backend enfocado en Laravel.',
    responsabilidades: ['Desarrollar APIs REST', 'Revisar código'],
    requisitos: ['3+ años PHP', 'Conocimiento MySQL'],
    beneficios: ['Trabajo remoto', 'Seguro médico'],
  },
  match_with_profile: 0.87,
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function renderPage(id = '01SAVED00000000000000001') {
  return render(
    <MemoryRouter initialEntries={[`/vacantes/${id}`]}>
      <Routes>
        <Route path="/vacantes/:id" element={<JobDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('JobDetailPage', () => {
  beforeEach(() => {
    vi.mocked(useCvGenerationModule.useCvGeneration).mockReturnValue(makeCvHookState())
    vi.mocked(savedJobsApi.downloadCvDocx).mockResolvedValue(undefined)
    vi.mocked(jobsApi.getJobDetail).mockResolvedValue({
      ok: true, data: sampleJobDetail, error: null, retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows skeleton while loading', () => {
    vi.mocked(savedJobsApi.getSavedJob).mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(document.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('renders job title after successful load', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Desarrollador Laravel' })).toBeInTheDocument()
    })
  })

  it('shows error state on fetch failure', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Not found', details: null },
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('postula.jobDetail.loadError')).toBeInTheDocument()
    })
  })

  it('shows generate CV button when no cv_package', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'postula.jobDetail.generateCvButton' })).toBeInTheDocument()
    })
  })

  it('calls start when generate CV button is clicked', async () => {
    const startMock = vi.fn()
    vi.mocked(useCvGenerationModule.useCvGeneration).mockReturnValue(makeCvHookState({ start: startMock }))
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'postula.jobDetail.generateCvButton' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'postula.jobDetail.generateCvButton' }))
    expect(startMock).toHaveBeenCalled()
  })

  it('shows CvPackagePanel when cv_package exists', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: savedJobWithCv,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      // CvPackagePanel tab buttons should be present
      expect(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.adapted_cv' })).toBeInTheDocument()
    })
  })

  it('shows CvGenerationScreen when CV generation is in progress', async () => {
    vi.mocked(useCvGenerationModule.useCvGeneration).mockReturnValue(
      makeCvHookState({ status: 'generating' }),
    )
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Generando tu paquete con IA' }),
      ).toBeInTheDocument()
    })
  })

  it('shows first active step in CvGenerationScreen immediately', async () => {
    vi.mocked(useCvGenerationModule.useCvGeneration).mockReturnValue(
      makeCvHookState({ status: 'generating' }),
    )
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      // The first step must be visible without advancing any timers
      const step = screen.getByText('Analizando la vacante')
      expect(step).toBeInTheDocument()
      expect(step.closest('li')).not.toHaveAttribute('aria-hidden', 'true')
    })
  })

  it('calls updateSavedJob when status selector changes', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    vi.mocked(savedJobsApi.updateSavedJob).mockResolvedValue({
      ok: true,
      data: { ...sampleSavedJob, status: 'applied' },
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('combobox')).toBeInTheDocument()
    })
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'applied' } })
    await waitFor(() => {
      expect(savedJobsApi.updateSavedJob).toHaveBeenCalledWith('01SAVED00000000000000001', { status: 'applied' })
    })
  })

  it('shows PROFILE_INCOMPLETE warning with CTA link', async () => {
    vi.mocked(useCvGenerationModule.useCvGeneration).mockReturnValue(
      makeCvHookState({ status: 'error', error: { code: 'PROFILE_INCOMPLETE' } }),
    )
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true,
      data: sampleSavedJob,
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('postula.jobDetail.profileIncompleteTitle')).toBeInTheDocument()
      expect(screen.getByText('postula.jobDetail.profileIncompleteCta')).toBeInTheDocument()
    })
  })

  it('shows DOCX download button when cv_package exists', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true, data: savedJobWithCv, error: null, retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Descargar DOCX' })).toBeInTheDocument()
    })
  })

  it('calls downloadCvDocx when DOCX button is clicked', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true, data: savedJobWithCv, error: null, retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Descargar DOCX' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Descargar DOCX' }))
    await waitFor(() => {
      expect(savedJobsApi.downloadCvDocx).toHaveBeenCalledWith('01SAVED00000000000000001')
    })
  })

  it('shows "Genera tu CV" CTA when match_with_profile is null', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true, data: sampleSavedJob, error: null, retryAfter: null,
    })
    vi.mocked(jobsApi.getJobDetail).mockResolvedValue({
      ok: true, data: sampleJobDetail, error: null, retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText(/Genera tu CV para ver tu compatibilidad/)).toBeInTheDocument()
    })
  })

  it('shows match percentage when match_with_profile is not null', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true, data: sampleSavedJob, error: null, retryAfter: null,
    })
    vi.mocked(jobsApi.getJobDetail).mockResolvedValue({
      ok: true, data: jobDetailWithMatch, error: null, retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getAllByText(/87%/).length).toBeGreaterThan(0)
    })
  })

  it('shows structured description sections', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true, data: sampleSavedJob, error: null, retryAfter: null,
    })
    vi.mocked(jobsApi.getJobDetail).mockResolvedValue({
      ok: true, data: jobDetailWithMatch, error: null, retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Requisitos')).toBeInTheDocument()
      expect(screen.getByText('3+ años PHP')).toBeInTheDocument()
      expect(screen.getByText('Beneficios')).toBeInTheDocument()
      expect(screen.getByText('Trabajo remoto')).toBeInTheDocument()
    })
  })

  it('shows fallback full description when description_structured is null', async () => {
    vi.mocked(savedJobsApi.getSavedJob).mockResolvedValue({
      ok: true, data: sampleSavedJob, error: null, retryAfter: null,
    })
    vi.mocked(jobsApi.getJobDetail).mockResolvedValue({
      ok: true,
      data: { ...sampleJobDetail, description: 'Texto completo de la vacante.', description_structured: null },
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() => {
      expect(screen.getByText('Descripción de la vacante')).toBeInTheDocument()
      expect(screen.getByText('Texto completo de la vacante.')).toBeInTheDocument()
    })
  })
})
