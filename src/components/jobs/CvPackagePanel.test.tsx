import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import CvPackagePanel from '@/components/jobs/CvPackagePanel'
import type { CvPackage } from '@/lib/api/types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const markdownCvPackage: CvPackage = {
  adapted_cv: '## Experiencia\n\nDesarrollador con **5 años** de experiencia.\n\n- Laravel\n- Vue.js',
  cover_letter: 'Estimado reclutador...',
  why_apply: {
    why_apply_paragraph: 'Me interesa porque...',
    match_percentage: 75,
    verdict: 'Buena compatibilidad.',
    strong_points: [],
    areas_to_improve: [],
    reasons_in_favor: [],
    points_to_investigate: [],
    key_tips: { for_this_vacancy: [], for_future_search: [] },
  },
  interview_questions: '1. ¿Cuál es tu mayor fortaleza?\n\n2. ¿Dónde te ves en 5 años?',
  study_plan: { topics: [] },
}

const sampleCvPackage: CvPackage = {
  adapted_cv: 'Tu CV adaptado aquí.',
  cover_letter: 'Estimado reclutador...',
  why_apply: {
    why_apply_paragraph: 'Me interesa porque...',
    match_percentage: 75,
    verdict: 'Buena compatibilidad.',
    strong_points: [],
    areas_to_improve: [],
    reasons_in_favor: [],
    points_to_investigate: [],
    key_tips: { for_this_vacancy: [], for_future_search: [] },
  },
  interview_questions: '1. ¿Cuál es tu mayor fortaleza?',
  study_plan: { topics: [] },
}

describe('CvPackagePanel', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders all tab buttons', () => {
    render(<CvPackagePanel cvPackage={sampleCvPackage} />)
    expect(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.adapted_cv' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.cover_letter' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.why_apply' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.interview_questions' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.study_plan' })).toBeInTheDocument()
  })

  it('shows adapted_cv content by default', () => {
    render(<CvPackagePanel cvPackage={sampleCvPackage} />)
    expect(screen.getByText('Tu CV adaptado aquí.')).toBeInTheDocument()
  })

  it('switches to cover_letter tab on click', () => {
    render(<CvPackagePanel cvPackage={sampleCvPackage} />)
    fireEvent.click(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.cover_letter' }))
    expect(screen.getByText('Estimado reclutador...')).toBeInTheDocument()
  })

  it('switches to why_apply tab on click', () => {
    render(<CvPackagePanel cvPackage={sampleCvPackage} />)
    fireEvent.click(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.why_apply' }))
    expect(screen.getByText('Me interesa porque...')).toBeInTheDocument()
  })

  it('marks active tab with aria-selected="true"', () => {
    render(<CvPackagePanel cvPackage={sampleCvPackage} />)
    const adaptedCvTab = screen.getByRole('tab', { name: 'postula.cvPackage.tabs.adapted_cv' })
    expect(adaptedCvTab).toHaveAttribute('aria-selected', 'true')
  })

  it('updates aria-selected when switching tabs', () => {
    render(<CvPackagePanel cvPackage={sampleCvPackage} />)
    fireEvent.click(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.study_plan' }))
    expect(
      screen.getByRole('tab', { name: 'postula.cvPackage.tabs.study_plan' }),
    ).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByRole('tab', { name: 'postula.cvPackage.tabs.adapted_cv' }),
    ).toHaveAttribute('aria-selected', 'false')
  })

  it('renders bold markdown as <strong>', () => {
    render(<CvPackagePanel cvPackage={markdownCvPackage} />)
    expect(screen.getByText('5 años').tagName).toBe('STRONG')
  })

  it('renders heading markdown as <h2>', () => {
    render(<CvPackagePanel cvPackage={markdownCvPackage} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Experiencia' })).toBeInTheDocument()
  })

  it('renders bullet list markdown as <ul>', () => {
    render(<CvPackagePanel cvPackage={markdownCvPackage} />)
    const list = document.querySelector('ul')
    expect(list).toBeInTheDocument()
    expect(list?.querySelector('li')?.textContent).toBe('Laravel')
  })

  it('renders numbered list items with correct numbers', () => {
    render(<CvPackagePanel cvPackage={markdownCvPackage} />)
    fireEvent.click(screen.getByRole('tab', { name: 'postula.cvPackage.tabs.interview_questions' }))
    const items = document.querySelectorAll('ol li')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toContain('mayor fortaleza')
    expect(items[1].textContent).toContain('5 años')
  })
})
