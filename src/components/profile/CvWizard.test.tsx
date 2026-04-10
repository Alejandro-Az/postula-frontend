// src/components/profile/CvWizard.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

import CvWizard from '@/components/profile/CvWizard'
import * as wizardApi from '@/lib/api/wizardApi'
import * as candidateProfileApi from '@/lib/api/candidateProfileApi'
import type { WizardDraft } from '@/lib/api/types'

// ── Mocks ─────────────────────────────────────────────────────────────────────

vi.mock('@/lib/api/wizardApi', async (importOriginal) => {
  const original = await importOriginal<typeof wizardApi>()
  return {
    ...original,
    getWizardDraft: vi.fn(),
    saveWizardDraft: vi.fn(),
    generateCvDraft: vi.fn(),
  }
})

vi.mock('@/lib/api/candidateProfileApi', async (importOriginal) => {
  const original = await importOriginal<typeof candidateProfileApi>()
  return { ...original, updateProfile: vi.fn() }
})

vi.mock('@/components/jobs/CvGenerationScreen', () => ({
  default: ({ done }: { done: boolean }) => (
    <div data-testid="cv-generation-screen">{done ? 'Done' : 'Generating'}</div>
  ),
}))

// ── Fixtures ──────────────────────────────────────────────────────────────────

const emptyDraft: WizardDraft = {
  current_step: 0,
  data: {
    full_name: '', professional_title: '',
    years_of_experience: null, target_role: '', target_industry: '',
    languages: [], about: '',
    experiences: [], challenges: [{ challenge: '', solution: '' }, { challenge: '', solution: '' }],
    hard_skills: [], education: [], certifications: [],
    achievements: '', licenses: [], soft_skills: [],
    linkedin: '', github: '', portfolio: '', youtube: '', twitter: '', other_link: '',
  },
}

const NOT_FOUND_RESULT = {
  ok: false as const,
  data: null,
  error: { code: 'NOT_FOUND', message: 'Not found', details: null },
  retryAfter: null,
}

function renderWizard(props: Partial<React.ComponentProps<typeof CvWizard>> = {}) {
  return render(
    <CvWizard
      isOpen={true}
      onClose={vi.fn()}
      hasCv={false}
      onCvSaved={vi.fn()}
      {...props}
    />,
  )
}

// ── Step helpers ──────────────────────────────────────────────────────────────

const waitForStep0 = () => waitFor(() => screen.getByPlaceholderText(/María González/))
const waitForStep1 = () => waitFor(() => screen.getByRole('heading', { name: 'Experiencia laboral' }))
const waitForLastStep = () => waitFor(() => screen.getByText('Finalizar CV'))

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('CvWizard', () => {
  beforeEach(() => {
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: true, data: emptyDraft, error: null, retryAfter: null,
    })
    vi.mocked(wizardApi.saveWizardDraft).mockResolvedValue({
      ok: true, data: emptyDraft, error: null, retryAfter: null,
    })
    vi.mocked(wizardApi.generateCvDraft).mockResolvedValue({
      ok: true, data: { cv_text: '# Mi CV generado\n\nContenido del CV.' }, error: null, retryAfter: null,
    })
    vi.mocked(candidateProfileApi.updateProfile).mockResolvedValue({
      ok: true,
      data: {
        id: '1', desired_title: null, desired_location: null, open_to_remote: false,
        seniority_level: null, has_cv: true, cv_word_count: 100, cv_updated_at: null,
        has_embedding: true, is_open_to_work: false, created_at: '', updated_at: '',
      },
      error: null,
      retryAfter: null,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows loading spinner while fetching draft', () => {
    vi.mocked(wizardApi.getWizardDraft).mockReturnValue(new Promise(() => {}))
    renderWizard()
    expect(screen.getByLabelText('Cargando progreso...')).toBeInTheDocument()
  })

  it('renders step 0 content after loading', async () => {
    renderWizard()
    await waitForStep0()
    expect(screen.getByPlaceholderText(/Desarrolladora Full Stack/)).toBeInTheDocument()
    expect(screen.getByText('Idiomas')).toBeInTheDocument()
  })

  it('renders step 0 when draft not found', async () => {
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue(NOT_FOUND_RESULT)
    renderWizard()
    await waitForStep0()
    expect(screen.getByPlaceholderText(/María González/)).toBeInTheDocument()
  })

  it('starts at the saved step when draft exists', async () => {
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: true,
      data: { ...emptyDraft, current_step: 3 },
      error: null,
      retryAfter: null,
    })
    renderWizard()
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Hard Skills/ })).toBeInTheDocument()
    })
  })

  it('navigates to next step on Siguiente click and auto-saves', async () => {
    renderWizard()
    await waitForStep0()

    fireEvent.click(screen.getByText('Siguiente'))

    await waitForStep1()
    expect(vi.mocked(wizardApi.saveWizardDraft)).toHaveBeenCalledWith(
      expect.objectContaining({ current_step: 1 }),
    )
  })

  it('navigates back on Anterior click', async () => {
    renderWizard()
    await waitForStep0()

    fireEvent.click(screen.getByText('Siguiente'))
    await waitForStep1()

    fireEvent.click(screen.getByText('Anterior'))
    await waitForStep0()
  })

  it('saves draft and exits on back badge click', async () => {
    const onClose = vi.fn()
    renderWizard({ onClose })
    await waitForStep0()

    fireEvent.click(screen.getByLabelText('Salir del wizard'))

    expect(vi.mocked(wizardApi.saveWizardDraft)).toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('saves draft on Guardar borrador click', async () => {
    renderWizard()
    await waitForStep0()

    fireEvent.click(screen.getByText('Guardar borrador'))

    expect(vi.mocked(wizardApi.saveWizardDraft)).toHaveBeenCalled()
  })

  it('shows error alert when draft loading fails', async () => {
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Server error', details: null },
      retryAfter: null,
    })
    renderWizard()
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('No se pudo cargar el progreso guardado.')).toBeInTheDocument()
    })
  })

  it('shows CvGenerationScreen when Finalizar CV is clicked on last step', async () => {
    vi.mocked(wizardApi.generateCvDraft).mockReturnValue(new Promise(() => {}))
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: true, data: { ...emptyDraft, current_step: 8 }, error: null, retryAfter: null,
    })
    renderWizard()
    await waitForLastStep()

    fireEvent.click(screen.getByText('Finalizar CV'))

    await waitFor(() => {
      expect(screen.getByTestId('cv-generation-screen')).toBeInTheDocument()
    })
  })

  it('shows generated CV result and calls updateProfile on confirm', async () => {
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: true, data: { ...emptyDraft, current_step: 8 }, error: null, retryAfter: null,
    })
    const onCvSaved = vi.fn()
    const onClose = vi.fn()
    renderWizard({ onCvSaved, onClose })
    await waitForLastStep()

    fireEvent.click(screen.getByText('Finalizar CV'))

    await waitFor(() => {
      expect(screen.getByText(/Confirmar y guardar CV/)).toBeInTheDocument()
    }, { timeout: 3000 })

    fireEvent.click(screen.getByText(/Confirmar y guardar CV/))

    await waitFor(() => {
      expect(vi.mocked(candidateProfileApi.updateProfile)).toHaveBeenCalledWith(
        expect.objectContaining({ cv_text: expect.stringContaining('Mi CV generado') }),
      )
      expect(onCvSaved).toHaveBeenCalled()
      expect(onClose).toHaveBeenCalled()
    })
  })

  it('shows error state when generation fails', async () => {
    vi.mocked(wizardApi.generateCvDraft).mockResolvedValue({
      ok: false,
      data: null,
      error: { code: 'SERVER_ERROR', message: 'Error de generación', details: null },
      retryAfter: null,
    })
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: true, data: { ...emptyDraft, current_step: 8 }, error: null, retryAfter: null,
    })
    renderWizard()
    await waitForLastStep()

    fireEvent.click(screen.getByText('Finalizar CV'))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('No se pudo generar el CV')).toBeInTheDocument()
      expect(screen.getByText('Error de generación')).toBeInTheDocument()
    })
  })

  it('shows hasCv warning on last step', async () => {
    vi.mocked(wizardApi.getWizardDraft).mockResolvedValue({
      ok: true, data: { ...emptyDraft, current_step: 8 }, error: null, retryAfter: null,
    })
    renderWizard({ hasCv: true })
    await waitFor(() => {
      expect(screen.getByText(/reemplazado/)).toBeInTheDocument()
    })
  })

  it('does not render when isOpen is false', () => {
    render(<CvWizard isOpen={false} onClose={vi.fn()} hasCv={false} onCvSaved={vi.fn()} />)
    expect(screen.queryByTestId('cv-wizard')).not.toBeInTheDocument()
  })
})
