// src/pages/public/MyProposalsPage.test.tsx

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as cvRequestsApi from '@/lib/api/cvRequestsApi'
import * as interviewProposalsApi from '@/lib/api/interviewProposalsApi'
import type { CandidateCvRequest, InterviewProposal } from '@/lib/api/types'
import MyProposalsPage from './MyProposalsPage'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api/cvRequestsApi')
vi.mock('@/lib/api/interviewProposalsApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))

// ── Fixtures ──────────────────────────────────────────────────────────────────

const pendingCvRequest: CandidateCvRequest = {
  public_id: '01REQ000001',
  status: 'pending',
  compatibility_score: 0.87,
  candidate_response_at: null,
  created_at: '2026-03-20T10:00:00Z',
  company: {
    id: '01COMP00001',
    name: 'Acme Corp',
    logo_url: null,
    industry: 'Tecnología',
  },
  job: {
    id: '01JOB000001',
    title: 'Desarrollador Backend',
    modality: 'Remoto',
    location: null,
  },
}

const rejectedCvRequest: CandidateCvRequest = {
  ...pendingCvRequest,
  public_id: '01REQ000002',
  status: 'rejected',
  company: { ...pendingCvRequest.company, name: 'Beta Inc' },
}

const pendingProposal: InterviewProposal = {
  public_id: '01PROP00001',
  status: 'pending',
  proposed_slots: [
    '2026-04-01T10:00:00Z',
    '2026-04-02T14:00:00Z',
    '2026-04-03T09:00:00Z',
  ],
  candidate_slots: null,
  confirmed_slot: null,
  candidate_outcome: null,
  candidate_outcome_at: null,
  company_outcome: null,
  company_outcome_at: null,
  created_at: '2026-03-21T08:00:00Z',
  company: {
    id: '01COMP00002',
    name: 'Gamma Ltd',
    logo_url: null,
    industry: 'Fintech',
  },
  job: {
    id: '01JOB000002',
    title: 'Analista de Datos',
    modality: 'Híbrido',
    location: 'CDMX',
  },
}

const emptyOk = { ok: true as const, data: [], error: null, retryAfter: null }
const cvOk = { ok: true as const, data: [pendingCvRequest], error: null, retryAfter: null }
const cvWithRejected = { ok: true as const, data: [pendingCvRequest, rejectedCvRequest], error: null, retryAfter: null }
const propOk = { ok: true as const, data: [pendingProposal], error: null, retryAfter: null }

function renderPage() {
  return render(
    <MemoryRouter>
      <MyProposalsPage />
    </MemoryRouter>,
  )
}

function renderPageWithRoutes() {
  return render(
    <MemoryRouter initialEntries={['/mis-propuestas']}>
      <Routes>
        <Route path="/mis-propuestas" element={<MyProposalsPage />} />
        <Route path="/mis-propuestas/vacantes/:id" element={<div>Detalle solicitud</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('MyProposalsPage', () => {
  beforeEach(() => {
    vi.mocked(cvRequestsApi.getCvRequests).mockResolvedValue(emptyOk)
    vi.mocked(interviewProposalsApi.getInterviewProposals).mockResolvedValue(emptyOk)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders pending CV request with company name and job title', async () => {
    vi.mocked(cvRequestsApi.getCvRequests).mockResolvedValue(cvOk)

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('Acme Corp')).toBeInTheDocument()
    })
    expect(screen.getByText('Desarrollador Backend')).toBeInTheDocument()
    expect(screen.getByText(/87%/)).toBeInTheDocument()
  })

  it('navigates to requested vacancy detail from CV request', async () => {
    vi.mocked(cvRequestsApi.getCvRequests).mockResolvedValue(cvOk)

    renderPageWithRoutes()

    await waitFor(() => {
      expect(screen.getByText('Ver vacante')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByText('Ver vacante'))

    await waitFor(() => {
      expect(screen.getByText('Detalle solicitud')).toBeInTheDocument()
    })
  })

  it('accept modal shows privacy text with company name', async () => {
    vi.mocked(cvRequestsApi.getCvRequests).mockResolvedValue(cvOk)

    renderPage()

    await waitFor(() => screen.getByText('Aceptar y compartir mi CV'))
    fireEvent.click(screen.getByText('Aceptar y compartir mi CV'))

    await waitFor(() => {
      expect(screen.getByText(/datos de contacto permanecen privados/)).toBeInTheDocument()
    })
    expect(screen.getByRole('dialog')).toHaveTextContent('Acme Corp')
  })

  it('reject updates card to rejected state', async () => {
    vi.mocked(cvRequestsApi.getCvRequests).mockResolvedValue(cvOk)
    vi.mocked(cvRequestsApi.respondCvRequest).mockResolvedValue({
      ok: true,
      data: { ...pendingCvRequest, status: 'rejected' },
      error: null,
      retryAfter: null,
    })

    renderPage()

    await waitFor(() => screen.getByText('Rechazar'))
    fireEvent.click(screen.getByText('Rechazar'))

    await waitFor(() => screen.getByRole('dialog'))
    fireEvent.click(screen.getByText('Rechazar', { selector: 'button:last-of-type' }))

    await waitFor(() => {
      expect(screen.getByText('Solicitud rechazada')).toBeInTheDocument()
    })
  })

  it('interview proposal shows proposed slots', async () => {
    vi.mocked(interviewProposalsApi.getInterviewProposals).mockResolvedValue(propOk)

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('Gamma Ltd')).toBeInTheDocument()
    })
    expect(screen.getByText('Analista de Datos')).toBeInTheDocument()
    expect(screen.getByText('Horarios propuestos')).toBeInTheDocument()
    expect(screen.getByText('Aceptar y enviar disponibilidad')).toBeInTheDocument()
  })

  it('interview proposal accept modal shows slot checkboxes', async () => {
    vi.mocked(interviewProposalsApi.getInterviewProposals).mockResolvedValue(propOk)

    renderPage()

    await waitFor(() => screen.getByText('Aceptar y enviar disponibilidad'))
    fireEvent.click(screen.getByText('Aceptar y enviar disponibilidad'))

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes.length).toBe(3)
    expect(screen.getByPlaceholderText(/Martes 7 de abril/)).toBeInTheDocument()
  })

  it('shows history section when rejected items exist', async () => {
    vi.mocked(cvRequestsApi.getCvRequests).mockResolvedValue(cvWithRejected)

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('Historial')).toBeInTheDocument()
    })
    expect(screen.getByText('Beta Inc')).toBeInTheDocument()
  })

  it('empty state shows no pending message for both sections', async () => {
    renderPage()

    await waitFor(() => {
      expect(screen.getByText('No tienes solicitudes de CV pendientes.')).toBeInTheDocument()
    })
    expect(screen.getByText('No tienes propuestas de entrevista pendientes.')).toBeInTheDocument()
  })
})
