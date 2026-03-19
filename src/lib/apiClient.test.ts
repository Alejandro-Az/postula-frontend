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
