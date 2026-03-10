// src/lib/hooks/useAuthBootstrap.ts

import { useCallback, useEffect, useRef, useState } from 'react';
import { getMe } from '@/lib/api/authApi';
import useAuthStore from '@/lib/store/authStore';

const FAIL_CLOSED_CODES = new Set([
    'AUTH_UNAUTHENTICATED',
    'AUTH_TOKEN_EXPIRED',
    'AUTH_TOKEN_INVALID',
    'AUTH_TOKEN_REVOKED',
    'AUTH_SESSION_NOT_FOUND',
    'AUTH_SESSION_EXPIRED',
    'AUTH_USER_INACTIVE',
    'AUTH_EMAIL_NOT_VERIFIED',
]);

interface UseAuthBootstrapOptions {
    auto?: boolean;
}

interface UseAuthBootstrapResult {
    isBootstrapping: boolean;
    bootstrapAuth: () => Promise<boolean>;
}

export function useAuthBootstrap(
    options: UseAuthBootstrapOptions = { auto: false },
): UseAuthBootstrapResult {
    const { auto = false } = options;

    const token = useAuthStore((state) => state.token);
    const user = useAuthStore((state) => state.user);
    const hasHydrated = useAuthStore((state) => state.hasHydrated);
    const isTokenExpired = useAuthStore((state) => state.isTokenExpired);
    const clearAuth = useAuthStore((state) => state.clearAuth);
    const setProfile = useAuthStore((state) => state.setProfile);

    const [isBootstrapping, setIsBootstrapping] = useState(false);
    const hasRunRef = useRef(false);

    const bootstrapAuth = useCallback(async (): Promise<boolean> => {
        if (!token) {
            return false;
        }

        if (isTokenExpired()) {
            clearAuth();
            return false;
        }

        setIsBootstrapping(true);

        try {
            const result = await getMe();

            if (!result.ok) {
                if (FAIL_CLOSED_CODES.has(result.error.code)) {
                    clearAuth();
                }

                return false;
            }

            setProfile(
                {
                    id: result.data.id,
                    name: result.data.name,
                    email: result.data.email,
                    username: result.data.username,
                },
                result.data.roles,
                result.data.permissions,
            );

            return true;
        } finally {
            setIsBootstrapping(false);
        }
    }, [token, isTokenExpired, clearAuth, setProfile]);

    useEffect(() => {
        if (!auto || !hasHydrated || hasRunRef.current) {
            return;
        }

        if (!token || !user) {
            return;
        }

        void bootstrapAuth().then((success) => {
            if (success) {
                hasRunRef.current = true;
            }
        });
    }, [auto, hasHydrated, token, user, bootstrapAuth]);

    return {
        isBootstrapping,
        bootstrapAuth,
    };
}
