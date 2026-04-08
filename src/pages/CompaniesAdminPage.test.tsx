import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import CompaniesAdminPage from '@/pages/CompaniesAdminPage'
import {
    getCompanies,
    verifyCompany,
    deleteCompany,
} from '@/lib/api/admin/companiesAdminApi'

vi.mock('@/lib/api/admin/companiesAdminApi', () => ({
    getCompanies: vi.fn(),
    updateCompany: vi.fn(),
    verifyCompany: vi.fn(),
    toggleCompanyStatus: vi.fn(),
    deleteCompany: vi.fn(),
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
                'postula.companies.view',
                'postula.companies.edit',
                'postula.companies.verify',
                'postula.companies.suspend',
                'postula.companies.delete',
            ],
        }),
}))

vi.mock('@/lib/permissions', () => ({ hasPermission: () => true }))

const mockCompany = {
    id: 'comp-001',
    name: 'TechCorp S.A.',
    industry: 'Tecnologia',
    size: '51-200',
    is_verified: false,
    user: {
        id: 'user-001',
        email: 'contacto@techcorp.com',
        status: 'active' as const,
        registered_at: '2026-01-15T09:00:00Z',
    },
    description: 'Empresa lider en desarrollo de software empresarial.',
    website: 'https://techcorp.com',
    mission: 'Transformar negocios con tecnologia.',
    vision: 'Ser el referente tecnologico en Latinoamerica.',
    logo_url: null,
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

describe('CompaniesAdminPage', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(getCompanies).mockResolvedValue(paginatedOk([mockCompany]))
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('renders company name and user email in table', async () => {
        render(
            <MemoryRouter>
                <CompaniesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('TechCorp S.A.')
        expect(screen.getByText('TechCorp S.A.')).toBeInTheDocument()
        expect(screen.getByText('contacto@techcorp.com')).toBeInTheDocument()
    })

    it('is_verified filter triggers fetch with is_verified param', async () => {
        render(
            <MemoryRouter>
                <CompaniesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('TechCorp S.A.')

        fireEvent.change(screen.getByRole('combobox'), { target: { value: 'true' } })

        await waitFor(() => {
            expect(getCompanies).toHaveBeenCalledWith(
                expect.objectContaining({ is_verified: true }),
            )
        })
    })

    it('view modal opens and shows company name from row data', async () => {
        render(
            <MemoryRouter>
                <CompaniesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('TechCorp S.A.')

        fireEvent.click(screen.getByRole('button', { name: 'Ver perfil' }))

        await waitFor(() => {
            expect(screen.getByText('Perfil de empresa')).toBeInTheDocument()
        })

        expect(screen.getAllByText('TechCorp S.A.').length).toBeGreaterThanOrEqual(2)
    })

    it('verify toggle calls verifyCompany with correct id', async () => {
        vi.mocked(verifyCompany).mockResolvedValue({
            ok: true as const,
            data: { ...mockCompany, is_verified: true },
            error: null,
            retryAfter: null,
        })

        render(
            <MemoryRouter>
                <CompaniesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('TechCorp S.A.')

        fireEvent.click(screen.getByRole('button', { name: 'Verificar' }))

        await waitFor(() => {
            expect(verifyCompany).toHaveBeenCalledWith('comp-001')
        })
    })

    it('delete calls deleteCompany after confirm', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true)
        vi.mocked(deleteCompany).mockResolvedValue({
            ok: true as const,
            data: { message: 'deleted' },
            error: null,
            retryAfter: null,
        })

        render(
            <MemoryRouter>
                <CompaniesAdminPage />
            </MemoryRouter>,
        )

        await screen.findByText('TechCorp S.A.')

        fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

        await waitFor(() => {
            expect(window.confirm).toHaveBeenCalledWith(
                '¿Eliminar esta empresa? Esta accion no se puede deshacer.',
            )
            expect(deleteCompany).toHaveBeenCalledWith('comp-001')
        })
    })
})
