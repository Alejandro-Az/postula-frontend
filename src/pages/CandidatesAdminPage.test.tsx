import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import CandidatesAdminPage from '@/pages/CandidatesAdminPage'
import {
    getCandidates,
    getCandidate,
    toggleCandidateStatus,
    deleteCandidate,
} from '@/lib/api/admin/candidatesAdminApi'

vi.mock('@/lib/api/admin/candidatesAdminApi', () => ({
    getCandidates: vi.fn(),
    getCandidate: vi.fn(),
    updateCandidate: vi.fn(),
    toggleCandidateStatus: vi.fn(),
    deleteCandidate: vi.fn(),
}))

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}))

vi.mock('@/lib/store/authStore', () => ({
    default: (selector: (s: { permissions: string[] }) => unknown) =>
        selector({
            permissions: [
                'postula.candidates.view',
                'postula.candidates.edit',
                'postula.candidates.suspend',
                'postula.candidates.delete',
            ],
        }),
}))

vi.mock('@/lib/permissions', () => ({ hasPermission: () => true }))

const mockCandidate = {
    id: 'cand-001',
    name: 'Ana Torres',
    email: 'ana.torres@example.com',
    status: 'active' as const,
    account_type: 'user' as const,
    registered_at: '2026-01-10T12:00:00Z',
    suspended_at: null,
    profile: {
        seniority_level: 'senior',
        is_open_to_work: true,
        has_cv: true,
        cv_word_count: 350,
    },
}

function paginatedOk<T>(items: T[]) {
    return {
        ok: true as const,
        data: {
            data: items,
            meta: {
                current_page: 1,
                last_page: 1,
                total: items.length,
                per_page: 15,
                from: 1,
                to: items.length,
            },
            links: {},
        },
        error: null,
        retryAfter: null,
    }
}

describe('CandidatesAdminPage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(getCandidates).mockResolvedValue(paginatedOk([mockCandidate]))
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('renders candidate name and email in table', async () => {
        render(
            <MemoryRouter>
                <CandidatesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Ana Torres')
        expect(screen.getByText('Ana Torres')).toBeInTheDocument()
        expect(screen.getByText('ana.torres@example.com')).toBeInTheDocument()
    })

    it('search input triggers fetch with q param after 300ms debounce', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })

        render(
            <MemoryRouter>
                <CandidatesAdminPage />
            </MemoryRouter>,
        )

        await act(async () => {
            vi.runAllTimers()
        })

        await screen.findByText('Ana Torres')

        const searchInput = screen.getByPlaceholderText('Buscar por nombre o email...')
        fireEvent.change(searchInput, { target: { value: 'Ana' } })

        await act(async () => {
            vi.advanceTimersByTime(300)
        })

        await waitFor(() => {
            expect(getCandidates).toHaveBeenCalledWith(
                expect.objectContaining({ q: 'Ana' }),
            )
        })

        vi.useRealTimers()
    })

    it('view button opens modal with candidate details', async () => {
        vi.mocked(getCandidate).mockResolvedValue({
            ok: true as const,
            data: mockCandidate,
            error: null,
            retryAfter: null,
        })

        render(
            <MemoryRouter>
                <CandidatesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Ana Torres')

        fireEvent.click(screen.getByRole('button', { name: 'Ver perfil' }))

        await waitFor(() => {
            expect(getCandidate).toHaveBeenCalledWith('cand-001')
        })

        await waitFor(() => {
            expect(screen.getByText('Perfil del candidato')).toBeInTheDocument()
        })
    })

    it('suspend button calls toggleCandidateStatus with correct id', async () => {
        vi.mocked(toggleCandidateStatus).mockResolvedValue({
            ok: true as const,
            data: { ...mockCandidate, status: 'suspended' as const },
            error: null,
            retryAfter: null,
        })

        render(
            <MemoryRouter>
                <CandidatesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Ana Torres')

        fireEvent.click(screen.getByRole('button', { name: 'Suspender' }))

        await waitFor(() => {
            expect(toggleCandidateStatus).toHaveBeenCalledWith('cand-001')
        })
    })

    it('delete button calls deleteCandidate after confirm', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        vi.mocked(deleteCandidate).mockResolvedValue({
            ok: true as const,
            data: { message: 'deleted' },
            error: null,
            retryAfter: null,
        })

        render(
            <MemoryRouter>
                <CandidatesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Ana Torres')

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

        await waitFor(() => {
            expect(window.confirm).toHaveBeenCalledWith(
                'Eliminar la cuenta de este candidato? Esta accion no se puede deshacer.',
            )
            expect(deleteCandidate).toHaveBeenCalledWith('cand-001')
        })
    })
})
