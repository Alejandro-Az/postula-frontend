// src/components/layout/Sidebar.tsx

import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
    Briefcase,
    Building2,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    FileText,
    LayoutDashboard,
    List,
    LogOut,
    Server,
    Settings2,
    Shield,
    ShieldAlert,
    Star,
    User,
    UserCheck,
    Users,
} from 'lucide-react';

import { logout } from '@/lib/api/authApi';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
import { hasPermission } from '@/lib/permissions';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';
import useUiStore from '@/lib/store/uiStore';

interface NavItem {
    icon: React.ElementType;
    /** Clave de traducción dentro de shell.nav.* */
    labelKey: string;
    path: string;
    permission?: string;
    requiresCapability?: 'policyCenterEnabled' | 'serviceAccountsEnabled';
}

const NAV_ITEMS: NavItem[] = [
    { icon: LayoutDashboard, labelKey: 'shell.nav.dashboard', path: '/dashboard' },
    { icon: Users, labelKey: 'shell.nav.users', path: '/dashboard/users', permission: 'admin.users.manage' },
    { icon: Shield, labelKey: 'shell.nav.roles', path: '/dashboard/roles', permission: 'admin.roles.manage' },
    { icon: FileText, labelKey: 'shell.nav.auditLogs', path: '/dashboard/audit-logs', permission: 'admin.audit.view' },
    { icon: ShieldAlert, labelKey: 'shell.nav.security', path: '/dashboard/security', permission: 'admin.security.view' },
    { icon: Server, labelKey: 'shell.nav.serviceAccounts', path: '/dashboard/service-accounts', permission: 'admin.service_accounts.manage', requiresCapability: 'serviceAccountsEnabled' },
    { icon: Settings2, labelKey: 'shell.nav.policies', path: '/dashboard/policies', permission: 'admin.policies.view', requiresCapability: 'policyCenterEnabled' },
    { icon: User, labelKey: 'shell.nav.profile', path: '/dashboard/profile' },
];

const POSTULA_NAV_ITEMS: NavItem[] = [
    { icon: UserCheck, labelKey: 'shell.nav.postulaCandiates', path: '/dashboard/candidates', permission: 'postula.candidates.view' },
    { icon: Building2, labelKey: 'shell.nav.postulaCompanies', path: '/dashboard/companies', permission: 'postula.companies.view' },
    { icon: List, labelKey: 'shell.nav.postulaCatalogJobs', path: '/dashboard/catalog-jobs', permission: 'postula.jobs.view' },
    { icon: Briefcase, labelKey: 'shell.nav.postulaCompanyJobs', path: '/dashboard/company-jobs', permission: 'postula.company_jobs.view' },
    { icon: ClipboardList, labelKey: 'shell.nav.postulaCvRequests', path: '/dashboard/cv-requests', permission: 'postula.cv_requests.view' },
    { icon: Star, labelKey: 'shell.nav.postulaReviews', path: '/dashboard/reviews', permission: 'postula.reviews.view' },
]

const Sidebar: React.FC = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();

    const permissions = useAuthStore((state) => state.permissions);

    const isSidebarCollapsed = useUiStore((state) => state.isSidebarCollapsed);
    const toggleSidebar = useUiStore((state) => state.toggleSidebar);
    const policyCenterEnabled = useCapabilitiesStore((state) => state.policyCenterEnabled);
    const serviceAccountsEnabled = useCapabilitiesStore((state) => state.serviceAccountsEnabled);

    const capabilityMap: Record<'policyCenterEnabled' | 'serviceAccountsEnabled', boolean> = {
        policyCenterEnabled,
        serviceAccountsEnabled,
    };

    const visibleItems = NAV_ITEMS.filter((item) => {
        if (item.permission && !hasPermission(permissions, item.permission)) {
            return false;
        }
        if (item.requiresCapability && !capabilityMap[item.requiresCapability]) {
            return false;
        }
        return true;
    });

    const visiblePostulaItems = POSTULA_NAV_ITEMS.filter((item) => {
        if (item.permission && !hasPermission(permissions, item.permission)) {
            return false;
        }
        return true;
    });

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            clearAllAuthState();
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
                        src="/logo.png"
                        alt={t('shell.appName')}
                        className="h-12 w-12"
                        style={{ filter: 'drop-shadow(0 0 10px rgba(201, 168, 76, 0.6))' }}
                    />
                </div>

                <nav className="flex-1 space-y-1 p-4">
                    {visibleItems.map((item) => {
                        const Icon = item.icon;
                        const label = t(item.labelKey);
                        const isActive =
                            location.pathname === item.path ||
                            (item.path !== '/dashboard' &&
                                location.pathname.startsWith(`${item.path}/`));

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={isActive ? 'sidebar-item-active' : 'sidebar-item'}
                                title={isSidebarCollapsed ? label : undefined}
                            >
                                <Icon size={20} />
                                {!isSidebarCollapsed && <span>{label}</span>}
                            </Link>
                        );
                    })}

                    {visiblePostulaItems.length > 0 && (
                        <>
                            <div className="kf-divider my-4" />
                            {!isSidebarCollapsed && (
                                <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-[#7A8394]">
                                    Job fAInder
                                </p>
                            )}
                            {visiblePostulaItems.map((item) => {
                                const Icon = item.icon;
                                const label = t(item.labelKey);
                                const isActive =
                                    location.pathname === item.path ||
                                    location.pathname.startsWith(`${item.path}/`);
                                return (
                                    <Link
                                        key={item.path}
                                        to={item.path}
                                        className={isActive ? 'sidebar-item-active' : 'sidebar-item'}
                                        title={isSidebarCollapsed ? label : undefined}
                                    >
                                        <Icon size={20} />
                                        {!isSidebarCollapsed && <span>{label}</span>}
                                    </Link>
                                );
                            })}
                        </>
                    )}

                    <div className="kf-divider my-4" />

                    <button
                        onClick={handleLogout}
                        className="sidebar-item w-full cursor-pointer"
                        type="button"
                        title={isSidebarCollapsed ? t('shell.actions.logout') : undefined}
                    >
                        <LogOut size={20} />
                        {!isSidebarCollapsed && <span>{t('shell.actions.logout')}</span>}
                    </button>
                </nav>

                <button
                    onClick={toggleSidebar}
                    className="flex h-16 w-full cursor-pointer items-center justify-center border-t border-[#C9A84C]/20 text-[#7A8394] transition-colors hover:text-[#C9A84C]"
                    type="button"
                    aria-label={isSidebarCollapsed ? t('shell.actions.expandSidebar') : t('shell.actions.collapseSidebar')}
                >
                    {isSidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;

