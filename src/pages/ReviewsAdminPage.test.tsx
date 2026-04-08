import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import ReviewsAdminPage from '@/pages/ReviewsAdminPage'
import {
    getReviewsAdmin,
    toggleFeatureReview,
    deleteReview,
} from '@/lib/api/admin/reviewsAdminApi'

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}))

vi.mock('@/lib/api/admin/reviewsAdminApi', () => ({
    getReviewsAdmin: vi.fn(),
    toggleFeatureReview: vi.fn(),
    deleteReview: vi.fn(),
}))

vi.mock('@/lib/store/authStore', () => ({
    default: (selector: (s: { permissions: string[] }) => unknown) =>
        selector({ permissions: ['postula.reviews.view', 'postula.reviews.feature', 'postula.reviews.delete'] }),
}))

vi.mock('@/lib/permissions', () => ({ hasPermission: () => true }))

const mockReview = {
    public_id: 'rev-001',
    rating: 4,
    content: 'Excelente plataforma, muy facil de usar y encontre trabajo rapidamente.',
    is_featured: false,
    created_at: '2026-02-10T08:30:00Z',
    user: {
        public_id: 'usr-001',
        name: 'Maria Garcia',
        email: 'maria@example.com',
    },
}

function makePaginatedResponse(items: typeof mockReview[]) {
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

describe('ReviewsAdminPage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(getReviewsAdmin).mockResolvedValue(makePaginatedResponse([mockReview]))
        vi.mocked(toggleFeatureReview).mockResolvedValue({
            ok: true as const,
            data: { ...mockReview, is_featured: true },
            error: null,
            retryAfter: null,
        })
        vi.mocked(deleteReview).mockResolvedValue({
            ok: true as const,
            data: { message: 'deleted' },
            error: null,
            retryAfter: null,
        })
        vi.spyOn(window, 'confirm').mockReturnValue(true)
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('renders table with review data', async () => {
        render(
            <MemoryRouter>
                <ReviewsAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Maria Garcia')
        expect(screen.getByText('Maria Garcia')).toBeInTheDocument()
        expect(screen.getByText('★★★★☆')).toBeInTheDocument()
    })

    it('rating filter triggers fetch', async () => {
        render(
            <MemoryRouter>
                <ReviewsAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Maria Garcia')

        fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: '4' } })

        await waitFor(() => {
            expect(getReviewsAdmin).toHaveBeenCalledWith(
                expect.objectContaining({ rating: 4 }),
            )
        })
    })

    it('view modal opens and shows full content', async () => {
        render(
            <MemoryRouter>
                <ReviewsAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Maria Garcia')
        fireEvent.click(screen.getByRole('button', { name: 'Ver completa' }))

        await waitFor(() => {
            expect(screen.getAllByText(mockReview.content).length).toBeGreaterThanOrEqual(1)
        })
    })

    it('feature toggle calls toggleFeatureReview with public id', async () => {
        render(
            <MemoryRouter>
                <ReviewsAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Maria Garcia')
        fireEvent.click(screen.getByRole('button', { name: 'Destacar' }))

        await waitFor(() => {
            expect(toggleFeatureReview).toHaveBeenCalledWith('rev-001', true)
        })
    })

    it('delete calls deleteReview after confirm', async () => {
        render(
            <MemoryRouter>
                <ReviewsAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('Maria Garcia')
        fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

        await waitFor(() => {
            expect(window.confirm).toHaveBeenCalledWith('Eliminar esta review?')
            expect(deleteReview).toHaveBeenCalledWith('rev-001')
        })
    })
})
