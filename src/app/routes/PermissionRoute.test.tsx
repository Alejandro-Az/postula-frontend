// src/app/routes/PermissionRoute.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import PermissionRoute from '@/app/routes/PermissionRoute';
import useAuthStore from '@/lib/store/authStore';

// Mock AppBootScreen
vi.mock('@/components/feedback/AppBootScreen', () => ({
    default: ({ message }: { message: string }) => (
        <div data-testid="boot-screen">{message}</div>
    ),
}));

function setAuth(permissions: string[] = [], roles: string[] = []) {
    useAuthStore.setState({
        hasHydrated: true,
        user: { id: '01TEST', name: 'Test User', email: 'test@example.com' },
        token: 'valid-token',
        expiresAt: Date.now() + 3600_000,
        permissions,
        roles,
    });
}

function renderWithPermission(
    permission: string,
    initialEntry = '/guarded',
    redirectTo = '/forbidden',
) {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
                <Route
                    element={
                        <PermissionRoute
                            permission={permission}
                            redirectTo={redirectTo}
                        />
                    }
                >
                    <Route
                        path="/guarded"
                        element={<div data-testid="guarded-content">Guarded</div>}
                    />
                </Route>
                <Route
                    path="/forbidden"
                    element={<div data-testid="forbidden-page">Forbidden</div>}
                />
                <Route
                    path="/login"
                    element={<div data-testid="login-page">Login</div>}
                />
            </Routes>
        </MemoryRouter>,
    );
}

function renderWithAnyOf(
    anyOf: string[],
    initialEntry = '/guarded',
    redirectTo = '/forbidden',
) {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
                <Route
                    element={
                        <PermissionRoute
                            anyOf={anyOf}
                            redirectTo={redirectTo}
                        />
                    }
                >
                    <Route
                        path="/guarded"
                        element={<div data-testid="guarded-content">Guarded</div>}
                    />
                </Route>
                <Route
                    path="/forbidden"
                    element={<div data-testid="forbidden-page">Forbidden</div>}
                />
            </Routes>
        </MemoryRouter>,
    );
}

describe('PermissionRoute', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        useAuthStore.setState({
            hasHydrated: false,
            user: null,
            token: null,
            expiresAt: null,
            permissions: [],
            roles: [],
        });
    });

    it('renders content when user has the required permission', () => {
        setAuth(['admin.users.manage']);
        renderWithPermission('admin.users.manage');
        expect(screen.getByTestId('guarded-content')).toBeInTheDocument();
    });

    it('redirects to forbidden when user lacks the required permission', () => {
        setAuth(['admin.audit.view']);
        renderWithPermission('admin.users.manage');
        expect(screen.getByTestId('forbidden-page')).toBeInTheDocument();
    });

    it('renders content when user has any of the required permissions (anyOf)', () => {
        setAuth(['admin.roles.manage']);
        renderWithAnyOf(['admin.users.manage', 'admin.roles.manage']);
        expect(screen.getByTestId('guarded-content')).toBeInTheDocument();
    });

    it('redirects when user has none of the required permissions (anyOf)', () => {
        setAuth(['admin.audit.view']);
        renderWithAnyOf(['admin.users.manage', 'admin.roles.manage']);
        expect(screen.getByTestId('forbidden-page')).toBeInTheDocument();
    });

    it('redirects to /login when user is not authenticated', () => {
        useAuthStore.setState({
            hasHydrated: true,
            user: null,
            token: null,
            expiresAt: null,
            permissions: [],
            roles: [],
        });

        renderWithPermission('admin.users.manage');
        expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    it('renders content when no permission nor anyOf is specified (passthrough)', () => {
        setAuth([]);

        render(
            <MemoryRouter initialEntries={['/open']}>
                <Routes>
                    <Route element={<PermissionRoute />}>
                        <Route
                            path="/open"
                            element={<div data-testid="open-content">Open</div>}
                        />
                    </Route>
                </Routes>
            </MemoryRouter>,
        );

        expect(screen.getByTestId('open-content')).toBeInTheDocument();
    });
});
