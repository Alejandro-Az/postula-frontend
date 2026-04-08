import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

import MatchScore from '@/components/jobs/MatchScore'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe('MatchScore', () => {
  it('renders the percentage derived from the score', () => {
    render(<MatchScore score={0.87} />)
    expect(screen.getByText(/87%/)).toBeInTheDocument()
  })

  it('renders the i18n label', () => {
    render(<MatchScore score={0.5} />)
    expect(screen.getByText(/postula\.matchScore\.label/)).toBeInTheDocument()
  })

  it('renders the progress bar by default', () => {
    render(<MatchScore score={0.6} />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('hides the progress bar when showBar=false', () => {
    render(<MatchScore score={0.6} showBar={false} />)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('clamps scores above 1 to 100%', () => {
    render(<MatchScore score={1.5} />)
    expect(screen.getByText(/100%/)).toBeInTheDocument()
  })

  it('clamps negative scores to 0%', () => {
    render(<MatchScore score={-0.2} />)
    expect(screen.getByText(/0%/)).toBeInTheDocument()
  })
})
