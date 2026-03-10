// src/components/layout/Sidebar.tsx

import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    ChevronLeft,
    ChevronRight,
    FileText,
    LayoutDashboard,
    LogOut,
    Settings2,
    Shield,
    ShieldAlert,
    User,
    Users,
} from 'lucide-react';

import { logout } from '@/lib/api/authApi';
import { hasPermission } from '@/lib/permissions';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';
import useUiStore from '@/lib/store/uiStore';

interface NavItem {
    icon: React.ElementType;
    label: string;
    path: string;
    permission?: string;
    requiresCapability?: 'policyCenterEnabled';
}

const NAV_ITEMS: NavItem[] = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Users, label: 'Users', path: '/dashboard/users', permission: 'admin.users.manage' },
    { icon: Shield, label: 'Roles', path: '/dashboard/roles', permission: 'admin.roles.manage' },
    { icon: FileText, label: 'Audit Logs', path: '/dashboard/audit-logs', permission: 'admin.audit.view' },
    { icon: ShieldAlert, label: 'Security', path: '/dashboard/security', permission: 'admin.security.view' },
    { icon: Settings2, label: 'Policies', path: '/dashboard/policies', permission: 'admin.policies.view', requiresCapability: 'policyCenterEnabled' },
    { icon: User, label: 'Profile', path: '/dashboard/profile' },
];

const Sidebar: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const permissions = useAuthStore((state) => state.permissions);
    const clearAuth = useAuthStore((state) => state.clearAuth);

    const isSidebarCollapsed = useUiStore((state) => state.isSidebarCollapsed);
    const toggleSidebar = useUiStore((state) => state.toggleSidebar);
    const policyCenterEnabled = useCapabilitiesStore((state) => state.policyCenterEnabled);

    const visibleItems = NAV_ITEMS.filter((item) => {
        if (item.permission && !hasPermission(permissions, item.permission)) {
            return false;
        }
        if (item.requiresCapability === 'policyCenterEnabled' && !policyCenterEnabled) {
            return false;
        }
        return true;
    });

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            clearAuth();
            useCapabilitiesStore.getState().resetCapabilities();
            navigate('/login', { replace: true });
        }
    };

    return (
        <aside
            className={`fixed left-0 top-0 z-40 h-screen border-r border-[#C9A84C]/20 bg-[#080C10]/98 transition-[width] duration-300 ease-in-out ${isSidebarCollapsed ? 'w-20' : 'w-[280px]'
                }`}
        >
            <div className="flex h-full flex-col">
                <div className="flex h-20 items-center justify-center border-b border-[#C9A84C]/20 px-4">
                    <img
                        src="https://horizons-cdn.hostinger.com/ab521de9-4c5a-4367-8094-4acc715d780c/af930679df27304eddeb07c98e4793a1.png"
                        alt="Kaan Forge"
                        className="h-12 w-12"
                        style={{ filter: 'drop-shadow(0 0 10px rgba(201, 168, 76, 0.6))' }}
                    />
                </div>

                <nav className="flex-1 space-y-1 p-4">
                    {visibleItems.map((item) => {
                        const Icon = item.icon;
                        const isActive =
                            location.pathname === item.path ||
                            (item.path !== '/dashboard' &&
                                location.pathname.startsWith(`${item.path}/`));

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={isActive ? 'sidebar-item-active' : 'sidebar-item'}
                                title={isSidebarCollapsed ? item.label : undefined}
                            >
                                <Icon size={20} />
                                {!isSidebarCollapsed && <span>{item.label}</span>}
                            </Link>
                        );
                    })}

                    <div className="kf-divider my-4" />

                    <button
                        onClick={handleLogout}
                        className="sidebar-item w-full cursor-pointer"
                        type="button"
                        title={isSidebarCollapsed ? 'Logout' : undefined}
                    >
                        <LogOut size={20} />
                        {!isSidebarCollapsed && <span>Logout</span>}
                    </button>
                </nav>

                <button
                    onClick={toggleSidebar}
                    className="flex h-16 w-full cursor-pointer items-center justify-center border-t border-[#C9A84C]/20 text-[#7A8394] transition-colors hover:text-[#C9A84C]"
                    type="button"
                    aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                >
                    {isSidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
