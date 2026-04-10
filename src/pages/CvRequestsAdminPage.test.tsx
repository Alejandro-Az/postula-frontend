// src/pages/CvRequestsAdminPage.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import CvRequestsAdminPage from '@/pages/CvRequestsAdminPage';
import { getCvRequestsAdmin } from '@/lib/api/admin/cvRequestsAdminApi';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@/lib/api/admin/cvRequestsAdminApi', () => ({
    getCvRequestsAdmin: vi.fn(),
}));

const mockRequest = {
    id: 'cvreq-001',
    company: { id: 'co-001', name: 'Acme Corp' },
    candidate: { id: 'cand-001', name: 'Juan Pérez', email: 'juan@ejemplo.com' },
    job: { id: 'job-001', title: 'Desarrollador PHP' },
    status: 'pending' as const,
    compatibility_score: 0.87,
    created_at: '2026-01-15T10:00:00Z',
    candidate_response_at: null,
};

function makePaginatedResponse(items: typeof mockRequest[]) {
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

describe('CvRequestsAdminPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getCvRequestsAdmin).mockResolvedValue(
            makePaginatedResponse([mockRequest]),
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('renders table with cv request data', async () => {
        render(
            <MemoryRouter>
                <CvRequestsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Acme Corp');
        expect(screen.getByText('Acme Corp')).toBeInTheDocument();
    });

    it('status filter select changes trigger fetch with status param', async () => {
        render(
            <MemoryRouter>
                <CvRequestsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Acme Corp');

        const select = screen.getByRole('combobox');
        fireEvent.change(select, { target: { value: 'accepted' } });

        await waitFor(() => {
            expect(getCvRequestsAdmin).toHaveBeenCalledWith(
                expect.objectContaining({ status: 'accepted' }),
            );
        });
    });

    it('search input triggers fetch with q param', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });

        render(
            <MemoryRouter>
                <CvRequestsAdminPage />
            </MemoryRouter>,
        );

        // Flush initial load
        await act(async () => {
            vi.runAllTimers();
        });

        await screen.findByText('Acme Corp');

        const searchInput = screen.getByPlaceholderText('Buscar por empresa o vacante…');
        fireEvent.change(searchInput, { target: { value: 'Acme' } });

        await act(async () => {
            vi.advanceTimersByTime(300);
        });

        await waitFor(() => {
            expect(getCvRequestsAdmin).toHaveBeenCalledWith(
                expect.objectContaining({ q: 'Acme' }),
            );
        });

        vi.useRealTimers();
    });

    it('view detail modal opens and shows candidate_alias and company_name', async () => {
        render(
            <MemoryRouter>
                <CvRequestsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Acme Corp');

        const eyeButton = screen.getByRole('button', { name: 'Ver detalle' });
        fireEvent.click(eyeButton);

        // Both table and modal show the values — use getAllByText
        await waitFor(() => {
            expect(screen.getAllByText('candidato_42').length).toBeGreaterThanOrEqual(2);
        });

        // Company name appears in both table row and modal detail
        const companyNames = screen.getAllByText('Acme Corp');
        expect(companyNames.length).toBeGreaterThanOrEqual(2);
    });

    it('shows "—" for null candidate_response_at', async () => {
        render(
            <MemoryRouter>
                <CvRequestsAdminPage />
            </MemoryRouter>,
        );

        await screen.findByText('Acme Corp');

        // null candidate_response_at should render as "—"
        const dashes = screen.getAllByText('—');
        expect(dashes.length).toBeGreaterThanOrEqual(1);
    });
});
