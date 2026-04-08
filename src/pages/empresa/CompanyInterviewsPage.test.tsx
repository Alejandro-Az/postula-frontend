import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as companyRequestsApi from '@/lib/api/companyRequestsApi'
import type { CompanyInterviewProposal } from '@/lib/api/types'
import CompanyInterviewsPage from './CompanyInterviewsPage'

vi.mock('@/lib/api/companyRequestsApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))

const acceptedProposal: CompanyInterviewProposal = {
  public_id: '01PROP00001',
  cv_access_request_id: '01REQ000001',
  status: 'accepted',
  proposed_slots: ['2026-04-01T10:00:00Z', '2026-04-02T14:00:00Z'],
  candidate_slots: ['2026-04-01T10:00:00Z'],
  confirmed_slot: null,
  candidate_outcome: null,
  candidate_outcome_at: null,
  company_outcome: null,
  company_outcome_at: null,
  created_at: '2026-03-21T08:00:00Z',
}

const pendingProposal: CompanyInterviewProposal = {
  ...acceptedProposal,
  public_id: '01PROP00002',
  status: 'pending',
  candidate_slots: null,
}

const rejectedProposal: CompanyInterviewProposal = {
  ...acceptedProposal,
  public_id: '01PROP00003',
  status: 'rejected',
  candidate_slots: null,
}

const confirmedProposalResponse: CompanyInterviewProposal = {
  ...acceptedProposal,
  confirmed_slot: '2026-04-01T10:00:00Z',
}

function ok<T>(data: T) {
  return { ok: true as const, data, error: null, retryAfter: null }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <CompanyInterviewsPage />
    </MemoryRouter>,
  )
}

describe('CompanyInterviewsPage', () => {
  beforeEach(() => {
    vi.mocked(companyRequestsApi.getCompanyInterviewProposals).mockResolvedValue(ok([acceptedProposal]))
    vi.mocked(companyRequestsApi.confirmInterviewSlot).mockResolvedValue(ok(confirmedProposalResponse))
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('pending proposal shows waiting message without actions', async () => {
    vi.mocked(companyRequestsApi.getCompanyInterviewProposals).mockResolvedValue(ok([pendingProposal]))

    renderPage()

    await waitFor(() => screen.getByText(/Propuesta #/))
    expect(screen.getByText('Esperando respuesta del candidato')).toBeInTheDocument()
    expect(screen.queryByText('Confirmar horario')).not.toBeInTheDocument()
  })

  it('rejected proposal shows rejection message', async () => {
    vi.mocked(companyRequestsApi.getCompanyInterviewProposals).mockResolvedValue(ok([rejectedProposal]))

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('El candidato ha decidido no continuar.')).toBeInTheDocument()
    })
    expect(screen.queryByText('Confirmar horario')).not.toBeInTheDocument()
  })

  it('accepted proposal shows candidate slots and confirm button', async () => {
    renderPage()

    await waitFor(() => screen.getByText('Confirmar horario'))
    expect(screen.getByText('Horarios disponibles del candidato')).toBeInTheDocument()
    expect(screen.getByText('Los datos de contacto fueron enviados a tu email.')).toBeInTheDocument()
  })

  it('confirmed slot message appears after selecting a slot', async () => {
    renderPage()

    await waitFor(() => screen.getByText('Confirmar horario'))
    fireEvent.click(screen.getByText('Confirmar horario'))

    await waitFor(() => screen.getByRole('dialog'))
    fireEvent.click(screen.getByRole('radio'))

    const confirmButtons = screen.getAllByText('Confirmar horario')
    fireEvent.click(confirmButtons[confirmButtons.length - 1])

    await waitFor(() => {
      expect(screen.getByText(/Entrevista confirmada:/)).toBeInTheDocument()
    })
  })

  it('shows empty state when no proposals exist', async () => {
    vi.mocked(companyRequestsApi.getCompanyInterviewProposals).mockResolvedValue(ok([]))

    renderPage()

    await waitFor(() => {
      expect(screen.getByText('No has enviado propuestas de entrevista aun.')).toBeInTheDocument()
    })
  })
})
