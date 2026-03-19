import { describe, expect, it } from 'vitest';

import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

describe('clearAllAuthState', () => {
    it('clears auth and capabilities stores together', () => {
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

        clearAllAuthState();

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
    });

    it('does not keep stale access context or capabilities after relogin with a different user', () => {
        useAuthStore.setState({
            hasHydrated: true,
            user: {
                id: '01OLDUSERID0000000000000000',
                name: 'Old User',
                email: 'old@example.com',
            },
            token: 'old-token',
            expiresAt: Date.now() + 60_000,
            permissions: ['admin.roles.manage'],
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

        clearAllAuthState();

        useAuthStore.getState().setAuth(
            {
                id: '01NEWUSERID0000000000000000',
                name: 'New User',
                email: 'new@example.com',
            },
            'new-token',
            3600,
        );

        const auth = useAuthStore.getState();
        expect(auth.user?.id).toBe('01NEWUSERID0000000000000000');
        expect(auth.token).toBe('new-token');
        expect(auth.permissions).toEqual([]);
        expect(auth.roles).toEqual([]);

        const capabilities = useCapabilitiesStore.getState();
        expect(capabilities.hasLoaded).toBe(false);
        expect(capabilities.hasAttempted).toBe(false);
        expect(capabilities.health).toBeNull();
        expect(capabilities.policyCenterEnabled).toBe(false);
        expect(capabilities.policyCenterDegraded).toBe(false);
    });
});
