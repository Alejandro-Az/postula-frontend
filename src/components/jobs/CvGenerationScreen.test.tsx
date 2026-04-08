import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

import CvGenerationScreen from '@/components/jobs/CvGenerationScreen'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe('CvGenerationScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  // ── Estado: generando ──────────────────────────────────────────────────────

  it('shows generating title and subtitle when not done', () => {
    render(<CvGenerationScreen done={false} />)

    expect(
      screen.getByRole('heading', { name: 'Generando tu paquete con IA' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Esto tarda entre 30 y 60 segundos')).toBeInTheDocument()
  })

  it('renders the status role for screen readers', () => {
    render(<CvGenerationScreen done={false} />)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  // ── Estado: paso activo visible ────────────────────────────────────────────

  it('shows the first step as visible and active immediately (no timer needed)', () => {
    render(<CvGenerationScreen done={false} />)

    // Step 1 must be in the DOM right away (visibleCount starts at 1)
    const step = screen.getByText('Analizando la vacante')
    expect(step).toBeInTheDocument()

    // Its list item must not be hidden
    expect(step.closest('li')).not.toHaveAttribute('aria-hidden', 'true')
  })

  it('step 2 is hidden initially and becomes visible after its delay', () => {
    render(<CvGenerationScreen done={false} />)

    // Step 2 (index 1) starts hidden
    const step2 = screen.getByText('Leyendo tu CV y perfil')
    expect(step2.closest('li')).toHaveAttribute('aria-hidden', 'true')

    // Advance past the 4 000 ms delay for step 2 (wrapped in act — causes a state update)
    act(() => {
      vi.advanceTimersByTime(4_100)
    })

    expect(step2.closest('li')).not.toHaveAttribute('aria-hidden', 'true')
  })

  // ── Estado: completado ─────────────────────────────────────────────────────

  it('shows done title and hides subtitle when done=true', () => {
    render(<CvGenerationScreen done={true} />)

    expect(screen.getByRole('heading', { name: '¡Paquete listo!' })).toBeInTheDocument()
    expect(screen.queryByText('Esto tarda entre 30 y 60 segundos')).not.toBeInTheDocument()
  })

  it('shows all steps as visible when done=true', () => {
    render(<CvGenerationScreen done={true} />)

    const stepLabels = [
      'Analizando la vacante',
      'Leyendo tu CV y perfil',
      'Adaptando tu CV a esta posición',
      'Redactando carta de presentación',
      'Preparando preguntas de entrevista',
      'Generando plan de estudio',
      'Empaquetando todo',
    ]

    for (const label of stepLabels) {
      const li = screen.getByText(label).closest('li')
      expect(li).not.toHaveAttribute('aria-hidden', 'true')
    }
  })
})
