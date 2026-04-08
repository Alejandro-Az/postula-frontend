// src/pages/CompanyJobsAdminPage.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import CompanyJobsAdminPage from '@/pages/CompanyJobsAdminPage';
import {
    getCompanyJobsAdmin,
    updateCompanyJobAdmin,
    featureCompanyJob,
    deleteCompanyJobAdmin,
} from '@/lib/api/admin/companyJobsAdminApi';

vi.mock('@/lib/api/admin/companyJobsAdminApi', () => ({
    getCompanyJobsAdmin: vi.fn(),
    updateCompanyJobAdmin: vi.fn(),
    featureCompanyJob: vi.fn(),
    deleteCompanyJobAdmin: vi.fn(),
}));

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@/lib/store/authStore', () => ({
    default: (selector: (s: { permissions: string[] }) => unknown) =>
        selector({
            permissions: [
                'postula.company_jobs.view',
                'postula.company_jobs.edit',
                'postula.company_jobs.feature',
                'postula.company_jobs.delete',
            ],
        }),
}));

vi.mock('@/lib/permissions', () => ({ hasPermission: () => true }));

const mockJob = {
    id: 'cjob-001',
    title: 'Frontend Developer React',
    company_name: 'Startup Digital S.L.',
    modality: 'remoto',
    is_featured: false,
    is_active: true,
    created_at: '2026-02-20T12:00:00Z',
    description: 'Buscamos desarrollador frontend con experiencia en React y TypeScript.',
    location: 'Madrid, España',
    salary_min: 30000,
    salary_max: 50000,
};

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
    };
}

describe('CompanyJobsAdminPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getCompanyJobsAdmin).mockResolvedValue(paginatedOk([mockJob]));
        vi.mocked(updateCompanyJobAdmin).mockResolvedValue({
            ok: true as const,
            data: { ...mockJob },
            error: null,
            retryAfter: null,
        });
        vi.mocked(featureCompanyJob).mockResolvedValue({
            ok: true as const,
            data: { ...mockJob, is_featured: true },
            error: null,
            retryAfter: null,
        });
        vi.mocked(deleteCompanyJobAdmin).mockResolvedValue({
            ok: true as const,
            data: { message: 'deleted' },
            error: null,
            retryAfter: null,
        });
        vi.spyOn(window, 'confirm').mockReturnValue(true);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
    });

    it('renders job title and company_name in table', async () => {
        render(
            <MemoryRouter>
                <CompanyJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Frontend Developer React');
        expect(screen.getByText('Frontend Developer React')).toBeInTheDocument();
        expect(screen.getByText('Startup Digital S.L.')).toBeInTheDocument();
    });

    it('is_featured filter triggers fetch with is_featured param', async () => {
        render(
            <MemoryRouter>
                <CompanyJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Frontend Developer React');

        const selects = screen.getAllByRole('combobox');
        // First select is is_featured filter
        fireEvent.change(selects[0], { target: { value: 'true' } });

        await waitFor(() => {
            expect(getCompanyJobsAdmin).toHaveBeenCalledWith(
                expect.objectContaining({ is_featured: true }),
            );
        });
    });

    it('"Ver detalle" modal opens and shows title and company', async () => {
        render(
            <MemoryRouter>
                <CompanyJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Frontend Developer React');

        const eyeButton = screen.getByRole('button', { name: 'Ver detalle' });
        fireEvent.click(eyeButton);

        await waitFor(() => {
            // Title appears in both table and modal
            const titleNodes = screen.getAllByText('Frontend Developer React');
            expect(titleNodes.length).toBeGreaterThanOrEqual(2);
        });
    });

    it('feature toggle calls featureCompanyJob and updates badge optimistically', async () => {
        render(
            <MemoryRouter>
                <CompanyJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Frontend Developer React');

        // is_featured is false → button label is "Destacar"
        const featureButton = screen.getByRole('button', { name: 'Destacar' });
        fireEvent.click(featureButton);

        await waitFor(() => {
            expect(featureCompanyJob).toHaveBeenCalledWith('cjob-001');
        });

        // After optimistic update, "Destacada" badge should appear (header + badge)
        await waitFor(() => {
            const destacadaNodes = screen.getAllByText('Destacada');
            // At least 2: the column header and the badge in the row
            expect(destacadaNodes.length).toBeGreaterThanOrEqual(2);
        });
    });

    it('delete calls deleteCompanyJobAdmin after confirm', async () => {
        render(
            <MemoryRouter>
                <CompanyJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Frontend Developer React');

        const deleteButton = screen.getByRole('button', { name: 'Eliminar' });
        fireEvent.click(deleteButton);

        await waitFor(() => {
            expect(window.confirm).toHaveBeenCalledWith(
                '¿Eliminar esta vacante de empresa?',
            );
            expect(deleteCompanyJobAdmin).toHaveBeenCalledWith('cjob-001');
        });
    });
});
