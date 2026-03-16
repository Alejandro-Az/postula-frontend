import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';

import ProfilePage from '@/pages/ProfilePage';
import {
    getSessions,
    revokeAllSessions,
    revokeSession,
} from '@/lib/api/sessionsApi';
import useAuthStore from '@/lib/store/authStore';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useNavigate: () => navigateMock,
    };
});

const tMock = (key: string, options?: { count?: number }) => {
    if (options?.count !== undefined) return `${key}_${options.count}`;
    return key;
};

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: tMock,
    }),
    Trans: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</>,
}));

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@/lib/api/sessionsApi', () => ({
    getSessions: vi.fn(),
    revokeSession: vi.fn(),
    revokeOtherSessions: vi.fn(),
    revokeAllSessions: vi.fn(),
}));

const mockSessions = [
    {
        id: '01TESTSESSIONID00000000000001',
        ip_address: '127.0.0.1',
        user_agent: 'Chrome',
        last_seen_at: '2026-03-16T12:00:00Z',
        created_at: '2026-03-16T10:00:00Z',
        expires_at: '2026-03-16T14:00:00Z',
        revoked_at: null,
        is_current: true,
    },
    {
        id: '01TESTSESSIONID00000000000002',
        ip_address: '192.168.1.1',
        user_agent: 'Firefox',
        last_seen_at: '2026-03-15T12:00:00Z',
        created_at: '2026-03-15T10:00:00Z',
        expires_at: '2026-03-22T10:00:00Z',
        revoked_at: null,
        is_current: false,
    },
];

const sessionsResponse = {
    ok: true as const,
    data: {
        data: mockSessions,
        links: {},
        meta: { current_page: 1, per_page: 50, total: 2, last_page: 1, from: 1, to: 2 },
    },
    error: null,
    retryAfter: null,
};

describe('ProfilePage Integration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        
        useAuthStore.setState({
            user: {
                id: '01TESTUSERID00000000000000',
                name: 'Test User',
                email: 'test@example.com',
            },
            roles: ['admin'],
            permissions: ['*'],
        });

        vi.mocked(getSessions).mockResolvedValue(sessionsResponse);
    });

    it('loads and displays sessions on mount', async () => {
        render(
            <MemoryRouter>
                <ProfilePage />
            </MemoryRouter>
        );

        expect(getSessions).toHaveBeenCalled();
        
        await waitFor(() => {
            expect(screen.getByText(/Chrome/)).toBeDefined();
            expect(screen.getByText(/Firefox/)).toBeDefined();
        });
    });

    it('handles individual session revocation successfully', async () => {
        vi.mocked(revokeSession).mockResolvedValue({
            ok: true as const,
            data: { revoked: true, was_already_revoked: false },
            error: null,
            retryAfter: null,
        });

        render(
            <MemoryRouter>
                <ProfilePage />
            </MemoryRouter>
        );

        await waitFor(() => screen.getByText(/Firefox/));

        const revokeButton = screen.getByText('sessions.actions.revoke');
        const initialGetSessionsCallCount = vi.mocked(getSessions).mock.calls.length;
        fireEvent.click(revokeButton);

        await waitFor(() => {
            expect(revokeSession).toHaveBeenCalledWith('01TESTSESSIONID00000000000002');
            expect(toast.success).toHaveBeenCalledWith('sessions.toast.revokeSuccess');
            expect(vi.mocked(getSessions).mock.calls.length).toBeGreaterThanOrEqual(
                initialGetSessionsCallCount + 1,
            );
        });
    });

    it('handles revoke all with confirmation and logout', async () => {
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        vi.mocked(revokeAllSessions).mockResolvedValue({
            ok: true as const,
            data: { revoked_count: 2 },
            error: null,
            retryAfter: null,
        });

        render(
            <MemoryRouter>
                <ProfilePage />
            </MemoryRouter>
        );

        await waitFor(() => screen.getByText('sessions.title'));

        const revokeAllButton = screen.getByText('sessions.actions.revokeAll');
        fireEvent.click(revokeAllButton);

        await waitFor(() => {
            expect(window.confirm).toHaveBeenCalled();
            expect(revokeAllSessions).toHaveBeenCalled();
            expect(toast.success).toHaveBeenCalledWith('sessions.toast.revokeAllSuccess_2');
            expect(navigateMock).toHaveBeenCalledWith('/login', { replace: true });
        });
    });
});
