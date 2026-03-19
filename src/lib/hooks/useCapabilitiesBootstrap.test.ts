// src/lib/hooks/useCapabilitiesBootstrap.test.ts

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';

import { useCapabilitiesBootstrap } from '@/lib/hooks/useCapabilitiesBootstrap';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';
import type { HealthResponse } from '@/lib/api/healthApi';

const HEALTH_OK: HealthResponse = {
    app: 'Kaan Core Backend',
    version: '0.1.0',
    db: true,
    policy_center_enabled: true,
    policy_center_degraded: false,
    service_accounts_enabled: false,
    time: new Date().toISOString(),
};

// Mock the healthApi module
vi.mock('@/lib/api/healthApi', () => ({
    getHealth: vi.fn(),
}));

// Dynamically import the mocked module
async function getMockedGetHealth() {
    const mod = await import('@/lib/api/healthApi');
    return mod.getHealth as ReturnType<typeof vi.fn>;
}

function resetStore() {
    useCapabilitiesStore.setState({
        hasLoaded: false,
        hasAttempted: false,
        isLoading: false,
        lastError: null,
        health: null,
        policyCenterEnabled: false,
        policyCenterDegraded: false,
        bootstrapPromise: null,
    });
}

describe('useCapabilitiesBootstrap', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
        cleanup();
        resetStore();
    });

    afterEach(() => {
        cleanup();
        resetStore();
    });

    it('hydrates capabilities store on successful /health response', async () => {
        const getHealth = await getMockedGetHealth();
        getHealth.mockResolvedValue({
            ok: true,
            data: HEALTH_OK,
            error: null,
            retryAfter: null,
        });

        const { result } = renderHook(() => useCapabilitiesBootstrap());

        await act(async () => {
            await result.current.bootstrapCapabilities();
        });

        await waitFor(() => {
            const state = useCapabilitiesStore.getState();
            expect(state.hasLoaded).toBe(true);
            expect(state.hasAttempted).toBe(true);
            expect(state.policyCenterEnabled).toBe(true);
            expect(state.health).toEqual(HEALTH_OK);
            expect(state.lastError).toBeNull();
        });
    });

    it('sets error state when /health returns an API error', async () => {
        const getHealth = await getMockedGetHealth();
        getHealth.mockResolvedValue({
            ok: false,
            data: null,
            error: {
                code: 'SERVICE_UNAVAILABLE',
                message: 'Backend is down',
                details: null,
            },
            retryAfter: null,
        });

        const { result } = renderHook(() => useCapabilitiesBootstrap());

        await act(async () => {
            await result.current.bootstrapCapabilities();
        });

        await waitFor(() => {
            const state = useCapabilitiesStore.getState();
            expect(state.hasLoaded).toBe(false);
            expect(state.hasAttempted).toBe(true);
            expect(state.lastError).toBe('Backend is down');
            expect(state.policyCenterEnabled).toBe(false);
        });
    });

    it('sets error state when /health throws a network exception', async () => {
        const getHealth = await getMockedGetHealth();
        getHealth.mockRejectedValue(new Error('fetch failed'));

        const { result } = renderHook(() => useCapabilitiesBootstrap());

        await act(async () => {
            await result.current.bootstrapCapabilities();
        });

        await waitFor(() => {
            const state = useCapabilitiesStore.getState();
            expect(state.hasLoaded).toBe(false);
            expect(state.hasAttempted).toBe(true);
            expect(state.lastError).toBe('Unable to load system capabilities.');
        });
    });

    it('deduplicates concurrent bootstrap calls via bootstrapPromise', async () => {
        const getHealth = await getMockedGetHealth();
        getHealth.mockResolvedValue({
            ok: true,
            data: HEALTH_OK,
            error: null,
            retryAfter: null,
        });
        getHealth.mockClear(); // Reset call count from previous tests

        const { result } = renderHook(() => useCapabilitiesBootstrap());

        await act(async () => {
            const p1 = result.current.bootstrapCapabilities();
            const p2 = result.current.bootstrapCapabilities();
            await Promise.all([p1, p2]);
        });

        // /health should have been called only once due to deduplication
        expect(getHealth).toHaveBeenCalledTimes(1);
    });
});
