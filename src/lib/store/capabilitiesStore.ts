// src/lib/store/capabilitiesStore.ts

import { create } from 'zustand';
import type { HealthResponse } from '@/lib/api/healthApi';

interface CapabilitiesState {
    hasLoaded: boolean;
    hasAttempted: boolean;
    isLoading: boolean;
    lastError: string | null;

    health: HealthResponse | null;
    policyCenterEnabled: boolean;
    policyCenterDegraded: boolean;
    serviceAccountsEnabled: boolean;

    bootstrapPromise: Promise<boolean> | null;

    setLoading: (value: boolean) => void;
    setHealth: (health: HealthResponse | null) => void;
    setError: (message: string | null) => void;
    resetCapabilities: () => void;
    setBootstrapPromise: (promise: Promise<boolean> | null) => void;
}

const initialState = {
    hasLoaded: false,
    hasAttempted: false,
    isLoading: false,
    lastError: null,
    health: null,
    policyCenterEnabled: false,
    policyCenterDegraded: false,
    serviceAccountsEnabled: false,
    bootstrapPromise: null,
};

const useCapabilitiesStore = create<CapabilitiesState>((set) => ({
    ...initialState,

    setLoading: (value) =>
        set({
            isLoading: value,
        }),

    setHealth: (health) =>
        set({
            hasLoaded: true,
            hasAttempted: true,
            isLoading: false,
            lastError: null,
            health,
            policyCenterEnabled: health?.policy_center_enabled ?? false,
            policyCenterDegraded: health?.policy_center_degraded ?? false,
            serviceAccountsEnabled: health?.service_accounts_enabled ?? false,
            bootstrapPromise: null,
        }),

    setError: (message) =>
        set({
            hasLoaded: false,
            hasAttempted: true,
            isLoading: false,
            lastError: message,
            health: null,
            policyCenterEnabled: false,
            policyCenterDegraded: false,
            serviceAccountsEnabled: false,
            bootstrapPromise: null,
        }),

    resetCapabilities: () =>
        set({
            ...initialState,
        }),

    setBootstrapPromise: (promise) =>
        set({
            bootstrapPromise: promise,
        }),
}));

export default useCapabilitiesStore;
