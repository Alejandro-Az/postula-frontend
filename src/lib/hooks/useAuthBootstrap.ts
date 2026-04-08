// src/lib/hooks/useAuthBootstrap.ts
//
// NOTA ARQUITECTÓNICA: Este hook usa clearAllAuthState() para limpiar
// auth + capabilities de manera unificada. En contraste, authStore.onRehydrateStorage
// sigue usando clearAuth() porque ejecuta durante la rehidratación individual del
// store (antes de mount) donde un acceso cruzado entre stores no es determinista.
// Capabilities tienen su propio ciclo de rehidratación.

import { useCallback, useEffect, useRef, useState } from 'react';
import { getMe } from '@/lib/api/authApi';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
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
    const hasHydrated = useAuthStore((state) => state.hasHydrated);
    const isTokenExpired = useAuthStore((state) => state.isTokenExpired);
    const setProfile = useAuthStore((state) => state.setProfile);

    const [isBootstrapping, setIsBootstrapping] = useState(false);
    const hasRunRef = useRef(false);

    const bootstrapAuth = useCallback(async (): Promise<boolean> => {
        if (!token) {
            return false;
        }

        if (isTokenExpired()) {
            clearAllAuthState();
            return false;
        }

        setIsBootstrapping(true);

        try {
            const result = await getMe();

            if (!result.ok) {
                if (FAIL_CLOSED_CODES.has(result.error.code)) {
                    clearAllAuthState();
                }

                return false;
            }

            setProfile(
                {
                    id: result.data.id,
                    name: result.data.name,
                    email: result.data.email,
                    phone: result.data.phone ?? null,
                    username: result.data.username,
                    account_type: result.data.account_type,
                },
                result.data.roles,
                result.data.permissions,
            );

            return true;
        } finally {
            setIsBootstrapping(false);
        }
    }, [token, isTokenExpired, setProfile]);

    useEffect(() => {
        if (!auto || !hasHydrated || hasRunRef.current) {
            return;
        }

        if (!token) {
            return;
        }

        hasRunRef.current = true;
        void (async () => {
            const success = await bootstrapAuth();
            // On transient failures (network, server error) allow a retry on the
            // next render cycle. Auth failures (FAIL_CLOSED_CODES) already call
            // clearAllAuthState() which nulls the token, so the token guard above
            // prevents re-running without needing to reset the ref.
            if (!success) {
                hasRunRef.current = false;
            }
        })();
    }, [auto, hasHydrated, token, bootstrapAuth]);

    return {
        isBootstrapping,
        bootstrapAuth,
    };
}
