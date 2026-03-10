// src/app/routes/ProtectedRoute.tsx

import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import AppBootScreen from '@/components/feedback/AppBootScreen';
import { useAuthBootstrap } from '@/lib/hooks/useAuthBootstrap';
import useAuthStore from '@/lib/store/authStore';

const ProtectedRoute: React.FC = () => {
    const location = useLocation();

    const hasHydrated = useAuthStore((state) => state.hasHydrated);
    const user = useAuthStore((state) => state.user);
    const token = useAuthStore((state) => state.token);
    const clearAuth = useAuthStore((state) => state.clearAuth);
    const isTokenExpired = useAuthStore((state) => state.isTokenExpired);

    const expired = isTokenExpired();
    const { isBootstrapping } = useAuthBootstrap({ auto: true });

    useEffect(() => {
        if (hasHydrated && expired && (user || token)) {
            clearAuth();
        }
    }, [hasHydrated, expired, user, token, clearAuth]);

    if (!hasHydrated) {
        return <AppBootScreen message="Validando acceso..." />;
    }

    if (!user || !token || expired) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location.pathname }}
            />
        );
    }

    if (isBootstrapping) {
        return <AppBootScreen message="Validando sesión..." />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
