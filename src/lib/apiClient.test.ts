import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { apiRequest } from '@/lib/apiClient';
import * as clearAuthModule from '@/lib/auth/clearAllAuthState';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

function unauthorizedResponse(): Response {
    return new Response(
        JSON.stringify({
            ok: false,
            error: {
                code: 'AUTH_UNAUTHENTICATED',
                message: 'Unauthenticated.',
                details: null,
            },
        }),
        {
            status: 401,
            headers: {
                'Content-Type': 'application/json',
            },
        },
    );
}

describe('apiClient 401 handling', () => {
    const originalLocation = window.location;

    beforeEach(() => {
        vi.restoreAllMocks();
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: {
                pathname: '/dashboard',
                href: 'http://localhost/dashboard',
            },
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
            permissions: ['admin.users.manage'],
            roles: ['admin'],
        });

        useCapabilitiesStore.setState({
            hasLoaded: true,
            hasAttempted: true,
            isLoading: false,
            lastError: null,
            health: {
                app: 'Kaan Core Backend',
                version: '0.1.0',
                db: true,
                policy_center_enabled: true,
                policy_center_degraded: false,
                service_accounts_enabled: false,
                time: new Date().toISOString(),
            },
            policyCenterEnabled: true,
            policyCenterDegraded: false,
            bootstrapPromise: null,
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: originalLocation,
        });
    });

    it('cleans auth/capabilities and redirects to /login on 401 from protected routes', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(unauthorizedResponse());

        await apiRequest('/admin/users');

        const auth = useAuthStore.getState();
        expect(auth.user).toBeNull();
        expect(auth.token).toBeNull();
        expect(auth.permissions).toEqual([]);
        expect(auth.roles).toEqual([]);

        const capabilities = useCapabilitiesStore.getState();
        expect(capabilities.hasLoaded).toBe(false);
        expect(capabilities.hasAttempted).toBe(false);
        expect(capabilities.health).toBeNull();
        expect(capabilities.policyCenterEnabled).toBe(false);
        expect(capabilities.policyCenterDegraded).toBe(false);

        expect(window.location.href).toBe('/login');
    });

    it('cleans state but does not force an extra redirect on public auth routes', async () => {
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: {
                pathname: '/login',
                href: 'http://localhost/login',
            },
        });

        const clearSpy = vi.spyOn(clearAuthModule, 'clearAllAuthState');
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(unauthorizedResponse());

        await apiRequest('/auth/me');

        expect(clearSpy).toHaveBeenCalledOnce();
        expect(window.location.href).toBe('http://localhost/login');
    });
});

describe('apiClient AUTH_TOKEN_EXPIRED refresh logic', () => {
    const originalLocation = window.location;

    function expiredResponse(): Response {
        return new Response(
            JSON.stringify({
                ok: false,
                error: { code: 'AUTH_TOKEN_EXPIRED', message: 'Token expired.', details: null },
            }),
            { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
    }

    function refreshOkResponse(): Response {
        return new Response(
            JSON.stringify({ ok: true, data: { access_token: 'refreshed-token', expires_in: 3600 } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
    }

    function refreshFailResponse(): Response {
        return new Response(
            JSON.stringify({ ok: false, error: { code: 'AUTH_TOKEN_REVOKED', message: 'Revoked.', details: null } }),
            { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
    }

    function dataResponse(): Response {
        return new Response(
            JSON.stringify({ ok: true, data: [{ id: '1' }] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
    }

    beforeEach(() => {
        vi.restoreAllMocks();
        Object.defineProperty(window, 'location', {
            configurable: true,
            value: { pathname: '/dashboard', href: 'http://localhost/dashboard' },
        });
        useAuthStore.setState({
            hasHydrated: true,
            token: 'old-token',
            expiresAt: Date.now() + 60_000,
            user: { id: 'u1', name: 'User', email: 'u@e.com' },
            permissions: [],
            roles: [],
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
    });

    it('retries the request with the new token after a successful refresh', async () => {
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(expiredResponse())   // original request → 401 expired
            .mockResolvedValueOnce(refreshOkResponse()) // POST /auth/refresh → ok
            .mockResolvedValueOnce(dataResponse());     // retry → 200

        const result = await apiRequest('/admin/users', { method: 'POST', body: '{}' });

        expect(result.ok).toBe(true);
        expect(globalThis.fetch).toHaveBeenCalledTimes(3);
        expect(useAuthStore.getState().token).toBe('refreshed-token');
    });

    it('falls back to clearAllAuthState and redirect when refresh fails', async () => {
        const clearSpy = vi.spyOn(clearAuthModule, 'clearAllAuthState');
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(expiredResponse())    // original → 401 expired
            .mockResolvedValueOnce(refreshFailResponse()); // POST /auth/refresh → fail

        await apiRequest('/admin/users', { method: 'POST', body: '{}' });

        expect(clearSpy).toHaveBeenCalledOnce();
        expect(window.location.href).toBe('/login');
    });

    it('issues only one refresh call when concurrent requests all get AUTH_TOKEN_EXPIRED', async () => {
        vi.spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(expiredResponse())   // req1 → 401 expired
            .mockResolvedValueOnce(expiredResponse())   // req2 → 401 expired
            .mockResolvedValueOnce(refreshOkResponse()) // one shared refresh
            .mockResolvedValueOnce(dataResponse())      // req1 retry
            .mockResolvedValueOnce(dataResponse());     // req2 retry

        const [r1, r2] = await Promise.all([
            apiRequest('/admin/users', { method: 'POST', body: '{}' }),
            apiRequest('/admin/roles', { method: 'POST', body: '{}' }),
        ]);

        const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
        const refreshCalls = (fetchMock.mock.calls as [string][]).filter(([url]) =>
            String(url).includes('/auth/refresh'),
        );

        expect(refreshCalls).toHaveLength(1);
        expect(r1.ok).toBe(true);
        expect(r2.ok).toBe(true);
    });
});
