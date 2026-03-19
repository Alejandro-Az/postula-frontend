// src/app/routes/CapabilityRoute.tsx

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';
import { useCapabilitiesBootstrap } from '@/lib/hooks/useCapabilitiesBootstrap';

import { Loader2 } from 'lucide-react';

interface CapabilityRouteProps {
    capability: 'policyCenterEnabled' | 'serviceAccountsEnabled';
    redirectTo?: string;
}

const CapabilityRoute: React.FC<CapabilityRouteProps> = ({
    capability,
    redirectTo = '/dashboard/forbidden',
}) => {
    const isEnabled = useCapabilitiesStore((state) => state[capability]);
    const hasAttempted = useCapabilitiesStore((state) => state.hasAttempted);
    const hasLoaded = useCapabilitiesStore((state) => state.hasLoaded);
    const isLoading = useCapabilitiesStore((state) => state.isLoading);
    const lastError = useCapabilitiesStore((state) => state.lastError);
    const { bootstrapCapabilities, isBootstrappingCapabilities } = useCapabilitiesBootstrap();

    if (!hasAttempted || isLoading || isBootstrappingCapabilities) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#05080B]">
                <Loader2 className="h-8 w-8 animate-spin text-[#C9A84C]" />
            </div>
        );
    }

    if (!hasLoaded) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#05080B] p-6">
                <div className="w-full max-w-lg rounded-2xl border border-[#C9A84C]/20 bg-[#080C10]/95 p-6 text-center">
                    <h2 className="text-lg font-semibold text-[#F0EDE6]">Capabilities unavailable</h2>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        {lastError || 'Unable to validate system capabilities right now.'}
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            void bootstrapCapabilities();
                        }}
                        className="mt-5 inline-flex items-center justify-center rounded-lg border border-[#C9A84C]/40 px-4 py-2 text-sm font-medium text-[#F0EDE6] transition-colors hover:bg-[#C9A84C]/10"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (!isEnabled) {
        return <Navigate to={redirectTo} replace />;
    }

    return <Outlet />;
};

export default CapabilityRoute;
