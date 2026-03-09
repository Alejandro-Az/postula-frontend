// src/app/routes/PermissionRoute.tsx

import React, { useEffect, useMemo } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import AppBootScreen from '@/components/feedback/AppBootScreen';
import { hasAnyPermission, hasPermission } from '@/lib/permissions';
import useAuthStore from '@/lib/store/authStore';

interface PermissionRouteProps {
    permission?: string;
    anyOf?: string[];
    redirectTo?: string;
}

const PermissionRoute: React.FC<PermissionRouteProps> = ({
    permission,
    anyOf = [],
    redirectTo = '/dashboard',
}) => {
    const location = useLocation();

    const hasHydrated = useAuthStore((state) => state.hasHydrated);
    const user = useAuthStore((state) => state.user);
    const token = useAuthStore((state) => state.token);
    const permissions = useAuthStore((state) => state.permissions);
    const clearAuth = useAuthStore((state) => state.clearAuth);
    const isTokenExpired = useAuthStore((state) => state.isTokenExpired);

    const expired = isTokenExpired();

    useEffect(() => {
        if (hasHydrated && expired && (user || token)) {
            clearAuth();
        }
    }, [hasHydrated, expired, user, token, clearAuth]);

    const hasRequiredPermission = useMemo(() => {
        if (permission) {
            return hasPermission(permissions, permission);
        }

        if (anyOf.length > 0) {
            return hasAnyPermission(permissions, anyOf);
        }

        return true;
    }, [permission, anyOf, permissions]);

    if (!hasHydrated) {
        return <AppBootScreen message="Verificando permisos..." />;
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

    if (!hasRequiredPermission) {
        return (
            <Navigate
                to={redirectTo}
                replace
                state={{ deniedFrom: location.pathname }}
            />
        );
    }

    return <Outlet />;
};

export default PermissionRoute;
