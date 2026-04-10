// src/pages/CatalogJobsAdminPage.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import CatalogJobsAdminPage from '@/pages/CatalogJobsAdminPage';
import {
    getCatalogJobs,
    toggleCatalogJob,
    deleteCatalogJob,
} from '@/lib/api/admin/catalogJobsAdminApi';

vi.mock('@/lib/api/admin/catalogJobsAdminApi', () => ({
    getCatalogJobs: vi.fn(),
    toggleCatalogJob: vi.fn(),
    deleteCatalogJob: vi.fn(),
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
                'postula.jobs.view',
                'postula.jobs.toggle',
                'postula.jobs.delete',
            ],
        }),
}));

vi.mock('@/lib/permissions', () => ({ hasPermission: () => true }));

const mockJob = {
    id: 'job-001',
    title: 'Desarrollador PHP Senior',
    company_name: 'TechCorp S.A.',
    source: 'computrabajo',
    location: 'Ciudad de México',
    is_active: true,
    scraped_at: '2026-03-01T09:00:00Z',
    description: 'Desarrollador con experiencia en Laravel y MySQL.',
    apply_url: 'https://computrabajo.com/apply/123',
    reports_count: 0,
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

describe('CatalogJobsAdminPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getCatalogJobs).mockResolvedValue(paginatedOk([mockJob]));
        vi.mocked(toggleCatalogJob).mockResolvedValue({
            ok: true as const,
            data: { ...mockJob, is_active: false },
            error: null,
            retryAfter: null,
        });
        vi.mocked(deleteCatalogJob).mockResolvedValue({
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
                <CatalogJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Desarrollador PHP Senior');
        expect(screen.getByText('Desarrollador PHP Senior')).toBeInTheDocument();
        expect(screen.getByText('TechCorp S.A.')).toBeInTheDocument();
    });

    it('source filter select triggers fetch with source param', async () => {
        render(
            <MemoryRouter>
                <CatalogJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Desarrollador PHP Senior');

        const selects = screen.getAllByRole('combobox');
        // First select is source filter
        fireEvent.change(selects[0], { target: { value: 'computrabajo' } });

        await waitFor(() => {
            expect(getCatalogJobs).toHaveBeenCalledWith(
                expect.objectContaining({ source: 'computrabajo' }),
            );
        });
    });

    it('"Ver detalle" modal opens and shows title', async () => {
        render(
            <MemoryRouter>
                <CatalogJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Desarrollador PHP Senior');

        const eyeButton = screen.getByRole('button', { name: 'Ver detalle' });
        fireEvent.click(eyeButton);

        await waitFor(() => {
            // Title appears in both table row and modal
            const titleNodes = screen.getAllByText('Desarrollador PHP Senior');
            expect(titleNodes.length).toBeGreaterThanOrEqual(2);
        });
    });

    it('toggle calls toggleCatalogJob and updates badge optimistically', async () => {
        render(
            <MemoryRouter>
                <CatalogJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Desarrollador PHP Senior');

        // is_active is true → button label is "Desactivar"
        const toggleButton = screen.getByRole('button', { name: 'Desactivar' });
        fireEvent.click(toggleButton);

        await waitFor(() => {
            expect(toggleCatalogJob).toHaveBeenCalledWith('job-001');
        });

        // After optimistic update + API response, badge should flip to "Inactiva"
        await waitFor(() => {
            expect(screen.getByText('Inactiva')).toBeInTheDocument();
        });
    });

    it('delete calls deleteCatalogJob after confirm', async () => {
        render(
            <MemoryRouter>
                <CatalogJobsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Desarrollador PHP Senior');

        const deleteButton = screen.getByRole('button', { name: 'Eliminar' });
        fireEvent.click(deleteButton);

        await waitFor(() => {
            expect(window.confirm).toHaveBeenCalledWith(
                '¿Eliminar esta vacante del catálogo?',
            );
            expect(deleteCatalogJob).toHaveBeenCalledWith('job-001');
        });
    });
});
