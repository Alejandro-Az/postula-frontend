import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import StatusBadge from '@/components/jobs/StatusBadge'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

describe('StatusBadge', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders the translated status key', () => {
    render(<StatusBadge status="saved" />)
    expect(screen.getByText('postula.status.saved')).toBeInTheDocument()
  })

  it('renders applied status', () => {
    render(<StatusBadge status="applied" />)
    expect(screen.getByText('postula.status.applied')).toBeInTheDocument()
  })

  it('renders interviewing status', () => {
    render(<StatusBadge status="interviewing" />)
    expect(screen.getByText('postula.status.interviewing')).toBeInTheDocument()
  })

  it('renders rejected status', () => {
    render(<StatusBadge status="rejected" />)
    expect(screen.getByText('postula.status.rejected')).toBeInTheDocument()
  })

  it('renders accepted status', () => {
    render(<StatusBadge status="accepted" />)
    expect(screen.getByText('postula.status.accepted')).toBeInTheDocument()
  })
})
