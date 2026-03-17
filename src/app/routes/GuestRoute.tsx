// src/app/routes/GuestRoute.tsx

import React, { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import AppBootScreen from '@/components/feedback/AppBootScreen';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
import useAuthStore from '@/lib/store/authStore';

const GuestRoute: React.FC = () => {
    const hasHydrated = useAuthStore((state) => state.hasHydrated);
    const user = useAuthStore((state) => state.user);
    const token = useAuthStore((state) => state.token);
    const isTokenExpired = useAuthStore((state) => state.isTokenExpired);

    const expired = isTokenExpired();

    useEffect(() => {
        if (hasHydrated && expired && (user || token)) {
            clearAllAuthState();
        }
    }, [hasHydrated, expired, user, token]);

    if (!hasHydrated) {
        return <AppBootScreen message="Preparando aplicación..." />;
    }

    if (user && token && !expired) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default GuestRoute;
