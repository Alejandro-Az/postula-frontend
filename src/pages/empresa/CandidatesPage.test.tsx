import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as companyJobsApi from '@/lib/api/companyJobsApi'
import * as companyRequestsApi from '@/lib/api/companyRequestsApi'
import type { CandidateMatch, CompanyCvRequest } from '@/lib/api/types'
import CandidatesPage from './CandidatesPage'

vi.mock('@/lib/api/companyJobsApi')
vi.mock('@/lib/api/companyRequestsApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))

const candidate1: CandidateMatch = {
  candidate_id: '01CAND000001',
  compatibility: 0.92,
  hard_skills: ['PHP', 'Laravel', 'MySQL'],
  soft_skills: ['Trabajo en equipo'],
  seniority_level: 'senior',
  desired_title: 'Desarrollador Backend',
  open_to_remote: true,
  cv_access_status: 'none',
}

const candidate2: CandidateMatch = {
  candidate_id: '01CAND000002',
  compatibility: 0.75,
  hard_skills: ['React', 'TypeScript'],
  soft_skills: [],
  seniority_level: 'mid',
  desired_title: 'Frontend Developer',
  open_to_remote: false,
  cv_access_status: 'none',
}

const cvRequest: CompanyCvRequest = {
  public_id: '01CAND000001',
  status: 'pending',
  compatibility_score: 0.92,
  candidate_response_at: null,
  created_at: '2026-03-27T10:00:00Z',
  job: { id: '01JOB000001', title: 'Backend Engineer', modality: 'Remoto', location: null },
}

const emptyCvRequests = {
  ok: true as const,
  data: [] as CompanyCvRequest[],
  error: null,
  retryAfter: null,
}

function renderPage(jobId = '01JOB000001') {
  return render(
    <MemoryRouter initialEntries={[`/empresa/vacantes/${jobId}/candidatos`]}>
      <Routes>
        <Route path="/empresa/vacantes/:id/candidatos" element={<CandidatesPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('CandidatesPage', () => {
  beforeEach(() => {
    vi.mocked(companyJobsApi.getJobCandidates).mockResolvedValue({
      ok: true,
      data: { candidates: [candidate1, candidate2] },
      error: null,
      retryAfter: null,
    })
    vi.mocked(companyRequestsApi.getCompanyCvRequests).mockResolvedValue(emptyCvRequests)
    vi.mocked(companyJobsApi.requestCv).mockResolvedValue({
      ok: true,
      data: cvRequest,
      error: null,
      retryAfter: null,
    })
    vi.mocked(companyJobsApi.dismissCandidate).mockResolvedValue({
      ok: true,
      data: { message: 'ok' },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders candidates in grid view by default', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Desarrollador Backend')).toBeInTheDocument())
    expect(screen.getByText('Frontend Developer')).toBeInTheDocument()
    expect(screen.getAllByText('Solicitar CV')).toHaveLength(2)
  })

  it('switches to list view when list button is clicked', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Desarrollador Backend')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Vista en lista/i }))

    expect(screen.getByText('Desarrollador Backend')).toBeInTheDocument()
    expect(screen.getByText('Frontend Developer')).toBeInTheDocument()
  })

  it('switches back to grid view when grid button is clicked', async () => {
    renderPage()
    await waitFor(() => expect(screen.getByText('Desarrollador Backend')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: /Vista en lista/i }))
    fireEvent.click(screen.getByRole('button', { name: /Vista en tarjetas/i }))

    expect(screen.getByText('Desarrollador Backend')).toBeInTheDocument()
  })

  it('calls requestCv and changes button state to pending after requesting', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByText('Solicitar CV')).toHaveLength(2))

    fireEvent.click(screen.getAllByText('Solicitar CV')[0])

    await waitFor(() =>
      expect(companyJobsApi.requestCv).toHaveBeenCalledWith({
        candidate_id: candidate1.candidate_id,
        job_listing_id: '01JOB000001',
      }),
    )

    await waitFor(() => expect(screen.getByText('Pendiente')).toBeInTheDocument())
  })

  it('shows empty state when no candidates returned', async () => {
    vi.mocked(companyJobsApi.getJobCandidates).mockResolvedValue({
      ok: true,
      data: { candidates: [] },
      error: null,
      retryAfter: null,
    })
    renderPage()
    await waitFor(() =>
      expect(screen.getByText(/No hay candidatos compatibles/i)).toBeInTheDocument(),
    )
  })

  it('removes candidate from list after dismiss', async () => {
    renderPage()
    await waitFor(() => expect(screen.getAllByRole('button', { name: /descartar/i })).toHaveLength(2))

    fireEvent.click(screen.getAllByRole('button', { name: /descartar/i })[0])

    await waitFor(() => expect(screen.queryByText('Desarrollador Backend')).not.toBeInTheDocument())
    expect(screen.getByText('Frontend Developer')).toBeInTheDocument()
    expect(companyJobsApi.dismissCandidate).toHaveBeenCalledWith('01JOB000001', candidate1.candidate_id)
  })

  it('shows embedding not ready message on EMBEDDING_NOT_READY error', async () => {
    vi.mocked(companyJobsApi.getJobCandidates).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'EMBEDDING_NOT_READY', message: 'Embedding not ready', details: {} },
      retryAfter: null,
    })
    renderPage()
    await waitFor(() =>
      expect(
        screen.getByText(/compatibilidad.*disponible/i),
      ).toBeInTheDocument(),
    )
  })
})



