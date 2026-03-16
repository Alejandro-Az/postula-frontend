import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Sidebar from '@/components/layout/Sidebar';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';
import useUiStore from '@/lib/store/uiStore';
import { logout } from '@/lib/api/authApi';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => navigateMock,
    };
});

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => key,
    }),
}));

vi.mock('@/lib/api/authApi', () => ({
    logout: vi.fn(),
}));

vi.mock('@/lib/auth/clearAllAuthState', () => ({
    clearAllAuthState: vi.fn(),
}));

describe('Sidebar logout', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        useUiStore.setState({
            isSidebarCollapsed: false,
        });

        useAuthStore.setState({
            hasHydrated: true,
            user: {
                id: '01TESTUSERID00000000000000',
                name: 'User A',
                email: 'usera@example.com',
            },
            token: 'token-a',
            expiresAt: Date.now() + 60_000,
            permissions: ['admin.users.manage', 'admin.roles.manage'],
            roles: ['admin'],
        });

        useCapabilitiesStore.setState({
            hasLoaded: true,
            hasAttempted: true,
            isLoading: false,
            lastError: null,
            health: null,
            policyCenterEnabled: true,
            policyCenterDegraded: false,
            bootstrapPromise: null,
        });
    });

    it('clears state and redirects to /login after logout', async () => {
        vi.mocked(logout).mockResolvedValue({
            ok: true,
            data: { message: 'ok' },
            error: null,
            retryAfter: null,
        });

        render(
            <MemoryRouter initialEntries={['/dashboard']}>
                <Sidebar />
            </MemoryRouter>,
        );

        fireEvent.click(screen.getByText('shell.actions.logout'));

        await waitFor(() => {
            expect(logout).toHaveBeenCalledOnce();
            expect(clearAllAuthState).toHaveBeenCalledOnce();
            expect(navigateMock).toHaveBeenCalledWith('/login', { replace: true });
        });
    });
});
