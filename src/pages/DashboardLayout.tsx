// src/pages/DashboardLayout.tsx

import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';
import ModuleErrorBoundary from '@/components/feedback/ModuleErrorBoundary';
import { useCapabilitiesBootstrap } from '@/lib/hooks/useCapabilitiesBootstrap';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';
import useUiStore from '@/lib/store/uiStore';
import { Loader2 } from 'lucide-react';

const DashboardLayout: React.FC = () => {
    const location = useLocation();
    const isSidebarCollapsed = useUiStore((state) => state.isSidebarCollapsed);
    const { isBootstrappingCapabilities } = useCapabilitiesBootstrap({ auto: true });
    const hasAttempted = useCapabilitiesStore((state) => state.hasAttempted);

    if (isBootstrappingCapabilities || !hasAttempted) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#05080B]">
                <Loader2 className="h-8 w-8 animate-spin text-[#C9A84C]" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#05080B] text-[#F0EDE6]">
            <Sidebar />

            <div
                className={`transition-[padding] duration-300 ease-in-out ${isSidebarCollapsed ? 'pl-20' : 'pl-[280px]'
                    }`}
            >
                <Topbar />

                <main className="p-6 md:p-8">
                    <ModuleErrorBoundary resetKeys={[location.pathname]}>
                        <Outlet />
                    </ModuleErrorBoundary>
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
