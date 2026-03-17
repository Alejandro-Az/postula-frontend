// src/app/routes/ProtectedRoute.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ProtectedRoute from '@/app/routes/ProtectedRoute';
import useAuthStore from '@/lib/store/authStore';

// Mock useAuthBootstrap to avoid real API calls
vi.mock('@/lib/hooks/useAuthBootstrap', () => ({
    useAuthBootstrap: () => ({
        isBootstrapping: false,
        bootstrapAuth: vi.fn().mockResolvedValue(true),
    }),
}));

// Mock AppBootScreen to a simple testable element
vi.mock('@/components/feedback/AppBootScreen', () => ({
    default: ({ message }: { message: string }) => (
        <div data-testid="boot-screen">{message}</div>
    ),
}));

function renderWithRouter(initialEntry = '/protected') {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
                <Route element={<ProtectedRoute />}>
                    <Route
                        path="/protected"
                        element={<div data-testid="protected-content">Protected</div>}
                    />
                </Route>
                <Route
                    path="/login"
                    element={<div data-testid="login-page">Login</div>}
                />
            </Routes>
        </MemoryRouter>,
    );
}

describe('ProtectedRoute', () => {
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

    it('renders protected content when user is authenticated', () => {
        useAuthStore.setState({
            hasHydrated: true,
            user: { id: '01TEST', name: 'Test User', email: 'test@example.com' },
            token: 'valid-token',
            expiresAt: Date.now() + 3600_000,
            permissions: [],
            roles: [],
        });

        renderWithRouter();
        expect(screen.getByTestId('protected-content')).toBeInTheDocument();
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

        renderWithRouter();
        expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    it('redirects to /login when token is expired', () => {
        useAuthStore.setState({
            hasHydrated: true,
            user: { id: '01TEST', name: 'Test User', email: 'test@example.com' },
            token: 'expired-token',
            expiresAt: Date.now() - 1000, // expired
            permissions: [],
            roles: [],
        });

        renderWithRouter();
        expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    it('shows boot screen while store is hydrating', () => {
        useAuthStore.setState({
            hasHydrated: false,
            user: null,
            token: null,
            expiresAt: null,
            permissions: [],
            roles: [],
        });

        renderWithRouter();
        expect(screen.getByTestId('boot-screen')).toBeInTheDocument();
    });
});
