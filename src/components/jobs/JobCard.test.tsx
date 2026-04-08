import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

import JobCard from '@/components/jobs/JobCard'
import type { JobListing } from '@/lib/api/types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// MatchScore uses useTranslation too — covered by the mock above.

const baseJob: JobListing = {
  id: '01JOBABC0000000000000000001',
  title: 'Senior PHP Developer',
  company_name: 'Acme Corp',
  company_logo_url: null,
  location: 'Buenos Aires',
  is_remote: true,
  seniority_level: 'senior',
  contract_type: 'full-time',
  salary_range: '$3000–$4000 USD',
  source: 'linkedin',
  apply_url: 'https://example.com/apply',
  published_at: '2026-03-01T00:00:00Z',
  scraped_at: '2026-03-01T00:00:00Z',
  match_score: 0.82,
  description_excerpt: 'We are looking for a senior PHP developer with Laravel experience.',
}

describe('JobCard', () => {
  it('renders job title and company name', () => {
    render(<JobCard job={baseJob} />)
    expect(screen.getByRole('heading', { name: 'Senior PHP Developer' })).toBeInTheDocument()
    expect(screen.getByText('Acme Corp')).toBeInTheDocument()
  })

  it('renders location', () => {
    render(<JobCard job={baseJob} />)
    expect(screen.getByText('Buenos Aires')).toBeInTheDocument()
  })

  it('renders "Remoto" badge when is_remote=true and no modality', () => {
    render(<JobCard job={baseJob} />)
    expect(screen.getByText('Remoto')).toBeInTheDocument()
  })

  it('does not render modality badge when is_remote=false and no modality', () => {
    render(<JobCard job={{ ...baseJob, is_remote: false }} />)
    expect(screen.queryByText('Remoto')).not.toBeInTheDocument()
    expect(screen.queryByText('Híbrido')).not.toBeInTheDocument()
    expect(screen.queryByText('Presencial')).not.toBeInTheDocument()
  })

  it('renders "Híbrido" badge when modality=hybrid', () => {
    render(<JobCard job={{ ...baseJob, modality: 'hybrid' }} />)
    expect(screen.getByText('Híbrido')).toBeInTheDocument()
  })

  it('renders "Presencial" badge when modality=onsite', () => {
    render(<JobCard job={{ ...baseJob, modality: 'onsite' }} />)
    expect(screen.getByText('Presencial')).toBeInTheDocument()
  })

  it('shows "Resultado relacionado" badge when match_type=related', () => {
    render(<JobCard job={{ ...baseJob, match_type: 'related' }} />)
    expect(screen.getByText('Resultado relacionado')).toBeInTheDocument()
  })

  it('does not show "Resultado relacionado" badge for exact matches', () => {
    render(<JobCard job={{ ...baseJob, match_type: 'exact' }} />)
    expect(screen.queryByText('Resultado relacionado')).not.toBeInTheDocument()
  })

  it('renders description excerpt', () => {
    render(<JobCard job={baseJob} />)
    expect(
      screen.getByText('We are looking for a senior PHP developer with Laravel experience.'),
    ).toBeInTheDocument()
  })

  it('renders the company initial as fallback when no logo url', () => {
    render(<JobCard job={baseJob} />)
    expect(screen.getByText('A')).toBeInTheDocument() // "Acme Corp" → 'A'
  })

  it('renders company logo when company_logo_url is set', () => {
    render(<JobCard job={{ ...baseJob, company_logo_url: 'https://example.com/logo.png' }} />)
    expect(screen.getByRole('img', { name: 'Acme Corp' })).toBeInTheDocument()
  })

  it('calls onSave with the job id when save button is clicked', () => {
    const onSave = vi.fn()
    render(<JobCard job={baseJob} onSave={onSave} />)
    fireEvent.click(screen.getByRole('button', { name: 'postula.search.saveJob' }))
    expect(onSave).toHaveBeenCalledWith(baseJob.id)
  })

  it('renders the apply link pointing to apply_url', () => {
    render(<JobCard job={baseJob} />)
    const link = screen.getByRole('link', { name: /visitar vacante/i })
    expect(link).toHaveAttribute('href', 'https://example.com/apply')
  })
})
