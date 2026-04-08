// src/lib/hooks/useAuthBootstrap.test.ts
// Tests for clearAllAuthState integration in bootstrap auth flow.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';

import { useAuthBootstrap } from '@/lib/hooks/useAuthBootstrap';
import useAuthStore from '@/lib/store/authStore';
import * as clearAuthModule from '@/lib/auth/clearAllAuthState';

// Mock authApi to avoid real API calls
vi.mock('@/lib/api/authApi', () => ({
    getMe: vi.fn(),
}));

async function getMockedGetMe() {
    const mod = await import('@/lib/api/authApi');
    return mod.getMe as ReturnType<typeof vi.fn>;
}

function resetStore() {
    useAuthStore.setState({
        hasHydrated: true,
        user: { id: '01TEST', name: 'Test', email: 'test@test.com' },
        token: 'valid-token',
        expiresAt: Date.now() + 3600_000,
        permissions: [],
        roles: [],
    });
}

describe('useAuthBootstrap — clearAllAuthState integration', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        cleanup();
        resetStore();
    });

    afterEach(() => {
        cleanup();
        useAuthStore.setState({
            hasHydrated: false,
            user: null,
            token: null,
            expiresAt: null,
            permissions: [],
            roles: [],
        });
    });

    it('calls clearAllAuthState when token is expired', async () => {
        const clearSpy = vi.spyOn(clearAuthModule, 'clearAllAuthState');

        // Set expired token
        useAuthStore.setState({
            expiresAt: Date.now() - 1000,
        });

        const { result } = renderHook(() => useAuthBootstrap());

        let success: boolean | undefined;
        await act(async () => {
            success = await result.current.bootstrapAuth();
        });

        expect(success).toBe(false);
        expect(clearSpy).toHaveBeenCalledTimes(1);
    });

    it('calls clearAllAuthState on fail-closed error code', async () => {
        const clearSpy = vi.spyOn(clearAuthModule, 'clearAllAuthState');
        const getMe = await getMockedGetMe();
        getMe.mockResolvedValue({
            ok: false,
            data: null,
            error: {
                code: 'AUTH_TOKEN_REVOKED',
                message: 'Token was revoked',
                details: null,
            },
            retryAfter: null,
        });

        const { result } = renderHook(() => useAuthBootstrap());

        let success: boolean | undefined;
        await act(async () => {
            success = await result.current.bootstrapAuth();
        });

        expect(success).toBe(false);
        expect(clearSpy).toHaveBeenCalledTimes(1);
    });

    it('does NOT call clearAllAuthState on non-fail-closed error', async () => {
        const clearSpy = vi.spyOn(clearAuthModule, 'clearAllAuthState');
        const getMe = await getMockedGetMe();
        getMe.mockResolvedValue({
            ok: false,
            data: null,
            error: {
                code: 'SERVER_ERROR',
                message: 'Internal error',
                details: null,
            },
            retryAfter: null,
        });

        const { result } = renderHook(() => useAuthBootstrap());

        let success: boolean | undefined;
        await act(async () => {
            success = await result.current.bootstrapAuth();
        });

        expect(success).toBe(false);
        expect(clearSpy).not.toHaveBeenCalled();
    });

    it('allows a second bootstrap attempt after a transient failure', async () => {
        const getMe = await getMockedGetMe();
        getMe
            .mockResolvedValueOnce({
                ok: false,
                data: null,
                error: { code: 'NETWORK_ERROR', message: 'Network error', details: null },
                retryAfter: null,
            })
            .mockResolvedValue({
                ok: true,
                data: {
                    id: 'USR-RETRY',
                    name: 'Retry User',
                    email: 'retry@test.com',
                    account_type: 'company',
                    roles: ['company'],
                    permissions: [],
                },
                error: null,
                retryAfter: null,
            });

        const { result } = renderHook(() => useAuthBootstrap());
        const setProfileSpy = vi.spyOn(useAuthStore.getState(), 'setProfile');

        // First call: transient failure
        let first: boolean | undefined;
        await act(async () => {
            first = await result.current.bootstrapAuth();
        });
        expect(first).toBe(false);

        // Second call: succeeds — hasRunRef reset allows this
        let second: boolean | undefined;
        await act(async () => {
            second = await result.current.bootstrapAuth();
        });
        expect(second).toBe(true);
        expect(setProfileSpy).toHaveBeenCalledWith(
            expect.objectContaining({ id: 'USR-RETRY', account_type: 'company' }),
            ['company'],
            [],
        );
    });

    it('triggers auto-bootstrap when token is present even if user is missing (session healing)', async () => {
        const getMe = await getMockedGetMe();
        getMe.mockResolvedValue({
            ok: true,
            data: {
                id: 'USR-RECOVERED',
                name: 'Healed User',
                email: 'healed@test.com',
                account_type: 'company',
                roles: ['company'],
                permissions: ['*'],
            },
            error: null,
            retryAfter: null,
        });

        const setProfileSpy = vi.spyOn(useAuthStore.getState(), 'setProfile');

        // Initial state: token exists, but user is null
        useAuthStore.setState({
            token: 'valid-token',
            user: null,
            hasHydrated: true,
        });

        renderHook(() => useAuthBootstrap({ auto: true }));

        await waitFor(() => {
            expect(setProfileSpy).toHaveBeenCalledWith(
                expect.objectContaining({ id: 'USR-RECOVERED', account_type: 'company' }),
                ['company'],
                ['*'],
            );
        });
    });
});
