import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as companyRequestsApi from '@/lib/api/companyRequestsApi'
import type { CompanyCvRequest, CvContent } from '@/lib/api/types'
import CompanyCvRequestsPage from './CompanyCvRequestsPage'

vi.mock('@/lib/api/companyRequestsApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))

const baseRequest: CompanyCvRequest = {
  public_id: '01REQ000001',
  status: 'accepted',
  compatibility_score: 0.88,
  candidate_response_at: '2026-03-25T10:00:00Z',
  created_at: '2026-03-20T08:00:00Z',
  job: { id: '01JOB000001', title: 'Backend Engineer', modality: 'Remoto', location: null },
}

const pendingRequest: CompanyCvRequest = {
  ...baseRequest,
  public_id: '01REQ000002',
  status: 'pending',
}

const rejectedRequest: CompanyCvRequest = {
  ...baseRequest,
  public_id: '01REQ000003',
  status: 'rejected',
}

const cvContent: CvContent = {
  candidate_name: 'Candidato A',
  candidate_email: 'candidato@example.com',
  cv_text: 'CV de Candidato A\nExperiencia en Python.',
}

function ok<T>(data: T) {
  return { ok: true as const, data, error: null, retryAfter: null }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <CompanyCvRequestsPage />
    </MemoryRouter>,
  )
}

describe('CompanyCvRequestsPage', () => {
  beforeEach(() => {
    vi.mocked(companyRequestsApi.getCompanyCvRequests).mockResolvedValue(ok([baseRequest]))
    vi.mocked(companyRequestsApi.getCvContent).mockResolvedValue(ok(cvContent))
    vi.mocked(companyRequestsApi.createInterviewProposal).mockResolvedValue(
      ok({
        public_id: '01PROP0001',
        cv_access_request_id: '01REQ000001',
        status: 'pending',
        proposed_slots: [],
        candidate_slots: null,
        confirmed_slot: null,
        candidate_outcome: null,
        candidate_outcome_at: null,
        company_outcome: null,
        company_outcome_at: null,
        created_at: '2026-03-20T08:00:00Z',
      }),
    )
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows CV button only for accepted requests', async () => {
    vi.mocked(companyRequestsApi.getCompanyCvRequests).mockResolvedValue(
      ok([baseRequest, pendingRequest, rejectedRequest]),
    )

    renderPage()

    await waitFor(() => screen.getAllByText(/Solicitud #/))
    expect(screen.getByTestId('ver-cv-btn')).toBeInTheDocument()
    expect(screen.getByText('Esperando respuesta del candidato')).toBeInTheDocument()
    expect(screen.getByText('El candidato ha decidido no continuar.')).toBeInTheDocument()
  })

  it('opens CV modal and renders cv_text', async () => {
    renderPage()

    await waitFor(() => screen.getByTestId('ver-cv-btn'))
    fireEvent.click(screen.getByTestId('ver-cv-btn'))

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'CV del candidato' })).toBeInTheDocument()
    })
    expect(screen.getByText(/CV de Candidato A/)).toBeInTheDocument()
    expect(screen.getByText('candidato@example.com')).toBeInTheDocument()
  })

  it('sends interview proposal with selected slot', async () => {
    renderPage()

    await waitFor(() => screen.getByTestId('ver-cv-btn'))
    fireEvent.click(screen.getByTestId('ver-cv-btn'))
    await waitFor(() => screen.getByRole('dialog', { name: 'CV del candidato' }))

    fireEvent.click(screen.getByText('Proponer entrevista'))
    fireEvent.change(screen.getByLabelText('Horario 1'), {
      target: { value: '2026-04-10T10:00' },
    })
    fireEvent.click(screen.getByText('Enviar propuesta'))

    await waitFor(() => {
      expect(companyRequestsApi.createInterviewProposal).toHaveBeenCalledWith({
        cv_access_request_id: '01REQ000001',
        proposed_slots: ['2026-04-10T10:00'],
      })
    })
  })

  it('groups requests by job title', async () => {
    const secondJobRequest: CompanyCvRequest = {
      ...baseRequest,
      public_id: '01REQ000099',
      job: { id: '01JOB000099', title: 'Frontend Engineer', modality: 'Hibrido', location: 'CDMX' },
    }
    vi.mocked(companyRequestsApi.getCompanyCvRequests).mockResolvedValue(
      ok([baseRequest, secondJobRequest]),
    )

    renderPage()

    await waitFor(() => screen.getByText('Backend Engineer'))
    expect(screen.getByText('Frontend Engineer')).toBeInTheDocument()
  })

  it('shows empty state when no requests exist', async () => {
    vi.mocked(companyRequestsApi.getCompanyCvRequests).mockResolvedValue(ok([]))

    renderPage()

    await waitFor(() => {
      expect(screen.getByText(/Aun no has enviado solicitudes de CV/)).toBeInTheDocument()
    })
  })
})
