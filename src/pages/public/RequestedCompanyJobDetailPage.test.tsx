import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import * as candidateCompanyJobsApi from '@/lib/api/candidateCompanyJobsApi'
import type { CandidateCompanyJobDetail, CandidateCvRequest } from '@/lib/api/types'
import RequestedCompanyJobDetailPage from './RequestedCompanyJobDetailPage'

vi.mock('@/lib/api/candidateCompanyJobsApi')

const requestCompany: CandidateCvRequest['company'] = {
  id: '01COMPANY01',
  name: 'Acme Labs',
  logo_url: null,
  industry: 'Tecnologia',
}

const jobDetail: CandidateCompanyJobDetail = {
  id: '01JOBREQUEST01',
  title: 'Backend Laravel Senior',
  description: 'Implementar APIs, mejorar performance y colaborar con producto.',
  location: 'Ciudad de Mexico',
  modality: 'hybrid',
  salary_min: 35000,
  salary_max: 50000,
  is_featured: true,
  is_active: true,
  required_hard_skills: ['Laravel', 'PHP', 'MySQL'],
  required_soft_skills: ['Comunicacion'],
  min_compatibility: 70,
  created_at: '2026-03-28T10:00:00Z',
  updated_at: '2026-03-28T10:00:00Z',
}

function renderPage(state?: { company?: CandidateCvRequest['company']; jobPreview?: CandidateCvRequest['job'] }) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: '/mis-propuestas/vacantes/01JOBREQUEST01', state }]}> 
      <Routes>
        <Route path="/mis-propuestas/vacantes/:id" element={<RequestedCompanyJobDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequestedCompanyJobDetailPage', () => {
  beforeEach(() => {
    vi.mocked(candidateCompanyJobsApi.getCandidateCompanyJobDetail).mockResolvedValue({
      ok: true,
      data: jobDetail,
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders the requested company job detail', async () => {
    renderPage({
      company: requestCompany,
      jobPreview: {
        id: '01JOBREQUEST01',
        title: 'Backend Laravel Senior',
        modality: 'hybrid',
        location: 'Ciudad de Mexico',
      },
    })

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Backend Laravel Senior' })).toBeInTheDocument()
    })

    expect(screen.getByText('Acme Labs')).toBeInTheDocument()
    expect(screen.getByText('Vacante destacada')).toBeInTheDocument()
    expect(screen.getByText('Laravel')).toBeInTheDocument()
    expect(screen.getByText('Comunicacion')).toBeInTheDocument()
    expect(screen.getByText(/Implementar APIs/)).toBeInTheDocument()
  })

  it('shows error alert when endpoint fails', async () => {
    vi.mocked(candidateCompanyJobsApi.getCandidateCompanyJobDetail).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'NOT_FOUND', message: 'Vacante no encontrada', details: null },
      retryAfter: null,
    })

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('No pudimos abrir esta vacante')).toBeInTheDocument()
    })

    expect(screen.getByText('Vacante no encontrada')).toBeInTheDocument()
  })
})