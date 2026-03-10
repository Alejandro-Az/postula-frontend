// src/lib/hooks/useCapabilitiesBootstrap.ts

import { useCallback, useEffect } from 'react';
import { getHealth } from '@/lib/api/healthApi';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

interface UseCapabilitiesBootstrapOptions {
    auto?: boolean;
}

interface UseCapabilitiesBootstrapResult {
    bootstrapCapabilities: () => Promise<boolean>;
    isBootstrappingCapabilities: boolean;
}

export function useCapabilitiesBootstrap(
    options: UseCapabilitiesBootstrapOptions = { auto: false },
): UseCapabilitiesBootstrapResult {
    const { auto = false } = options;

    const hasAttempted = useCapabilitiesStore((state) => state.hasAttempted);
    const isLoading = useCapabilitiesStore((state) => state.isLoading);
    const setLoading = useCapabilitiesStore((state) => state.setLoading);
    const setHealth = useCapabilitiesStore((state) => state.setHealth);
    const setError = useCapabilitiesStore((state) => state.setError);
    const bootstrapPromise = useCapabilitiesStore((state) => state.bootstrapPromise);

    const bootstrapCapabilities = useCallback(async (): Promise<boolean> => {
        const activeBootstrap = useCapabilitiesStore.getState().bootstrapPromise;
        if (activeBootstrap) {
            return activeBootstrap;
        }

        const promise = (async () => {
            setLoading(true);

            try {
                const result = await getHealth();

                if (!result.ok) {
                    setError(result.error.message || 'Unable to load system capabilities.');
                    return false;
                }

                setHealth(result.data);
                return true;
            } catch {
                setError('Unable to load system capabilities.');
                return false;
            }
        })();

        useCapabilitiesStore.getState().setBootstrapPromise(promise);
        return promise;
    }, [setLoading, setHealth, setError]);

    useEffect(() => {
        if (!auto || hasAttempted || bootstrapPromise) {
            return;
        }

        void bootstrapCapabilities();
    }, [auto, hasAttempted, bootstrapPromise, bootstrapCapabilities]);

    return {
        bootstrapCapabilities,
        isBootstrappingCapabilities: isLoading,
    };
}
