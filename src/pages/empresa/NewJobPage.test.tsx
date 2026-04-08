// src/pages/empresa/NewJobPage.test.tsx

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as companyJobsApi from '@/lib/api/companyJobsApi'
import type { CompanyJobListing } from '@/lib/api/types'
import NewJobPage from './NewJobPage'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api/companyJobsApi')
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const createdJob: CompanyJobListing = {
  id: '01JOB000001',
  title: 'Senior Laravel Developer',
  description: 'Buscamos desarrollador backend.',
  location: 'Ciudad de México',
  modality: 'remote',
  salary_min: 30000,
  salary_max: 50000,
  is_featured: false,
  is_active: true,
  required_hard_skills: ['PHP', 'Laravel'],
  required_soft_skills: null,
  min_compatibility: 70,
  created_at: '2026-03-27T10:00:00Z',
  updated_at: '2026-03-27T10:00:00Z',
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/empresa/vacantes/nueva']}>
      <Routes>
        <Route path="/empresa/vacantes/nueva" element={<NewJobPage />} />
        <Route path="/empresa/vacantes" element={<div>Lista de vacantes</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('NewJobPage', () => {
  beforeEach(() => {
    vi.mocked(companyJobsApi.createCompanyJob).mockResolvedValue({
      ok: true,
      data: createdJob,
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders the job creation form', () => {
    renderPage()
    expect(screen.getByLabelText(/Título del puesto/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Descripción/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Modalidad/i)).toBeInTheDocument()
  })

  it('submits the form with title and description and calls createCompanyJob', async () => {
    renderPage()

    fireEvent.change(screen.getByLabelText(/Título del puesto/i), {
      target: { value: 'Senior Laravel Developer' },
    })
    fireEvent.change(screen.getByLabelText(/Descripción/i), {
      target: { value: 'Buscamos desarrollador backend con experiencia.' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Publicar vacante/i }))

    await waitFor(() =>
      expect(companyJobsApi.createCompanyJob).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Senior Laravel Developer',
          description: 'Buscamos desarrollador backend con experiencia.',
          modality: 'presencial',
        }),
      ),
    )
  })

  it('navigates to /empresa/vacantes on success', async () => {
    renderPage()

    fireEvent.change(screen.getByLabelText(/Título del puesto/i), { target: { value: 'Dev' } })
    fireEvent.change(screen.getByLabelText(/Descripción/i), { target: { value: 'Desc.' } })
    fireEvent.click(screen.getByRole('button', { name: /Publicar vacante/i }))

    await waitFor(() =>
      expect(screen.getByText('Lista de vacantes')).toBeInTheDocument(),
    )
  })

  it('shows validation error when title is empty', async () => {
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /Publicar vacante/i }))

    await waitFor(() =>
      expect(screen.getAllByText('Campo requerido')).toHaveLength(2),
    )
    expect(companyJobsApi.createCompanyJob).not.toHaveBeenCalled()
  })

  it('shows compatibility slider with default 70%', () => {
    renderPage()
    expect(screen.getByText('70%')).toBeInTheDocument()
  })
})
