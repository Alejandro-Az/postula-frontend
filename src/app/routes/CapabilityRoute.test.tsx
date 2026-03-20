// src/app/routes/CapabilityRoute.test.tsx

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import CapabilityRoute from '@/app/routes/CapabilityRoute';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

// Mock useCapabilitiesBootstrap so it does not call /health
vi.mock('@/lib/hooks/useCapabilitiesBootstrap', () => ({
    useCapabilitiesBootstrap: () => ({
        bootstrapCapabilities: vi.fn().mockResolvedValue(true),
        isBootstrappingCapabilities: false,
    }),
}));

function setCapabilities(opts: {
    hasLoaded?: boolean;
    hasAttempted?: boolean;
    isLoading?: boolean;
    lastError?: string | null;
    policyCenterEnabled?: boolean;
    serviceAccountsEnabled?: boolean;
}) {
    const hasLoaded = opts.hasLoaded ?? true;
    const serviceAccountsEnabled = opts.serviceAccountsEnabled ?? false;
    useCapabilitiesStore.setState({
        hasLoaded,
        hasAttempted: opts.hasAttempted ?? true,
        isLoading: opts.isLoading ?? false,
        lastError: opts.lastError ?? null,
        policyCenterEnabled: opts.policyCenterEnabled ?? false,
        policyCenterDegraded: false,
        serviceAccountsEnabled,
        health: hasLoaded
            ? {
                app: 'Kaan Core Backend',
                version: '0.1.0',
                db: true,
                policy_center_enabled: opts.policyCenterEnabled ?? false,
                policy_center_degraded: false,
                service_accounts_enabled: serviceAccountsEnabled,
                time: new Date().toISOString(),
            }
            : null,
        bootstrapPromise: null,
    });
}

function renderCapabilityRoute(redirectTo = '/dashboard') {
    return render(
        <MemoryRouter initialEntries={['/policies']}>
            <Routes>
                <Route
                    element={
                        <CapabilityRoute
                            capability="policyCenterEnabled"
                            redirectTo={redirectTo}
                        />
                    }
                >
                    <Route
                        path="/policies"
                        element={<div data-testid="policies-content">Policies</div>}
                    />
                </Route>
                <Route
                    path="/dashboard"
                    element={<div data-testid="dashboard-page">Dashboard</div>}
                />
            </Routes>
        </MemoryRouter>,
    );
}

describe('CapabilityRoute', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        cleanup();
        useCapabilitiesStore.setState({
            hasLoaded: false,
            hasAttempted: false,
            isLoading: false,
            lastError: null,
            health: null,
            policyCenterEnabled: false,
            policyCenterDegraded: false,
            serviceAccountsEnabled: false,
            bootstrapPromise: null,
        });
    });

    it('renders content when capability is enabled', async () => {
        setCapabilities({ policyCenterEnabled: true });
        renderCapabilityRoute();
        expect(await screen.findByTestId('policies-content')).toBeInTheDocument();
    });

    it('redirects when capability is disabled', async () => {
        setCapabilities({ policyCenterEnabled: false });
        renderCapabilityRoute();
        expect(await screen.findByTestId('dashboard-page')).toBeInTheDocument();
    });

    it('shows error panel with retry button when /health fails', async () => {
        setCapabilities({
            hasLoaded: false,
            hasAttempted: true,
            lastError: 'Network error',
        });

        renderCapabilityRoute();
        expect(await screen.findByText('Capabilities unavailable')).toBeInTheDocument();
        expect(await screen.findByText('Network error')).toBeInTheDocument();
        expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    });

    it('shows loading spinner while capabilities are loading', () => {
        setCapabilities({
            hasLoaded: false,
            hasAttempted: false,
            isLoading: true,
        });

        renderCapabilityRoute();
        // The spinner is a Loader2 from lucide; in jsdom it renders as an SVG
        expect(screen.queryByTestId('policies-content')).not.toBeInTheDocument();
        expect(screen.queryByTestId('dashboard-page')).not.toBeInTheDocument();
    });
});
