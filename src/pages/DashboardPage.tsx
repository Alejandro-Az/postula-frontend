// src/pages/DashboardPage.tsx

import React, { useEffect, useMemo, useState } from 'react';
import {
    Database,
    FileCode2,
    FileText,
    Loader2,
    Settings2,
    Shield,
    ShieldAlert,
    UserCircle2,
    Users,
} from 'lucide-react';

import Badge from '@/components/ui/Badge';
import InlineAlert from '@/components/feedback/InlineAlert';
import PageSectionLoader from '@/components/feedback/PageSectionLoader';

import { getUsers } from '@/lib/api/usersApi';
import { getRoles } from '@/lib/api/rolesApi';
import { getSessions } from '@/lib/api/sessionsApi';
import { getAuditLogs } from '@/lib/api/auditLogsApi';
import { getLoginAttempts } from '@/lib/api/securityApi';
import { hasPermission } from '@/lib/permissions';
import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

interface MetricCardProps {
    icon: React.ElementType;
    label: string;
    value: number | string | null;
    accentClassName: string;
    subtitle?: string;
}

const MetricCard: React.FC<MetricCardProps> = ({
    icon: Icon,
    label,
    value,
    accentClassName,
    subtitle,
}) => {
    return (
        <div className="glass-card border-[#C9A84C]/20 p-6">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-sm text-[#7A8394]">{label}</p>

                    <div className="mt-2 min-h-[2.25rem]">
                        {value === null ? (
                            <Loader2 className="h-6 w-6 animate-spin text-[#7A8394]" />
                        ) : (
                            <p className="break-words text-3xl font-bold text-[#F0EDE6]">
                                {typeof value === 'number' ? value.toLocaleString() : value}
                            </p>
                        )}
                    </div>

                    {subtitle && (
                        <p className="mt-2 text-xs text-[#7A8394]">{subtitle}</p>
                    )}
                </div>

                <div className={`rounded-xl p-3 ${accentClassName}`}>
                    <Icon size={22} />
                </div>
            </div>
        </div>
    );
};

const DashboardPage: React.FC = () => {
    const user = useAuthStore((state) => state.user);
    const permissions = useAuthStore((state) => state.permissions);

    const capabilitiesLoaded = useCapabilitiesStore((state) => state.hasLoaded);
    const capabilitiesLoading = useCapabilitiesStore((state) => state.isLoading);
    const capabilitiesError = useCapabilitiesStore((state) => state.lastError);
    const health = useCapabilitiesStore((state) => state.health);
    const policyCenterEnabled = useCapabilitiesStore((state) => state.policyCenterEnabled);
    const policyCenterDegraded = useCapabilitiesStore((state) => state.policyCenterDegraded);

    const [totalUsers, setTotalUsers] = useState<number | null>(null);
    const [totalRoles, setTotalRoles] = useState<number | null>(null);
    const [totalSessions, setTotalSessions] = useState<number | null>(null);
    const [totalAuditLogs, setTotalAuditLogs] = useState<number | null>(null);
    const [totalLoginAttempts, setTotalLoginAttempts] = useState<number | null>(null);

    const canViewUsers = hasPermission(permissions, 'admin.users.manage');
    const canViewRoles = hasPermission(permissions, 'admin.roles.manage');
    const canViewAudit = hasPermission(permissions, 'admin.audit.view');
    const canViewSecurity = hasPermission(permissions, 'admin.security.view');

    const hasCapabilitiesAttempted = capabilitiesLoaded || Boolean(capabilitiesError);
    const hasHealthData = health !== null;

    useEffect(() => {
        let cancelled = false;

        const assignIfActive = <T,>(
            setter: React.Dispatch<React.SetStateAction<T | null>>,
            value: T,
        ) => {
            if (!cancelled) {
                setter(value);
            }
        };

        getSessions({ per_page: 1 }).then((result) => {
            assignIfActive(setTotalSessions, result.ok ? result.data.meta.total : 0);
        });

        if (canViewUsers) {
            getUsers({ per_page: 1 }).then((result) => {
                assignIfActive(setTotalUsers, result.ok ? result.data.meta.total : 0);
            });
        }

        if (canViewRoles) {
            getRoles({ per_page: 1 }).then((result) => {
                assignIfActive(setTotalRoles, result.ok ? result.data.meta.total : 0);
            });
        }

        if (canViewAudit) {
            getAuditLogs({ per_page: 1 }).then((result) => {
                assignIfActive(setTotalAuditLogs, result.ok ? result.data.meta.total : 0);
            });
        }

        if (canViewSecurity) {
            getLoginAttempts({ per_page: 1 }).then((result) => {
                assignIfActive(setTotalLoginAttempts, result.ok ? result.data.meta.total : 0);
            });
        }

        return () => {
            cancelled = true;
        };
    }, [canViewUsers, canViewRoles, canViewAudit, canViewSecurity]);

    const metricCards = useMemo(() => {
        const cards: MetricCardProps[] = [
            {
                icon: UserCircle2,
                label: 'Sessions',
                value: totalSessions,
                accentClassName: 'bg-blue-500/15 text-blue-400',
                subtitle: 'Visible count from /auth/sessions',
            },
        ];

        if (canViewUsers) {
            cards.push({
                icon: Users,
                label: 'Total Users',
                value: totalUsers,
                accentClassName: 'bg-[#1AAE7A]/15 text-[#1AAE7A]',
                subtitle: 'Count from /admin/users',
            });
        }

        if (canViewRoles) {
            cards.push({
                icon: Shield,
                label: 'Configured Roles',
                value: totalRoles,
                accentClassName: 'bg-[#C9A84C]/15 text-[#C9A84C]',
                subtitle: 'Count from /admin/roles',
            });
        }

        if (canViewAudit) {
            cards.push({
                icon: FileText,
                label: 'Audit Log Entries',
                value: totalAuditLogs,
                accentClassName: 'bg-purple-500/15 text-purple-400',
                subtitle: 'Count from /admin/audit-logs',
            });
        }

        if (canViewSecurity) {
            cards.push({
                icon: ShieldAlert,
                label: 'Login Attempts',
                value: totalLoginAttempts,
                accentClassName: 'bg-amber-500/15 text-amber-400',
                subtitle: 'Count from /admin/security/login-attempts',
            });
        }

        if (hasHealthData) {
            cards.push(
                {
                    icon: Database,
                    label: 'Database',
                    value: health.db ? 'UP' : 'UNAVAILABLE',
                    accentClassName: health.db
                        ? 'bg-[#1AAE7A]/15 text-[#1AAE7A]'
                        : 'bg-red-500/15 text-red-400',
                    subtitle: 'Runtime health from backend',
                },
                {
                    icon: Settings2,
                    label: 'Policy Center',
                    value: policyCenterEnabled ? 'ENABLED' : 'DISABLED',
                    accentClassName: policyCenterEnabled
                        ? 'bg-[#C9A84C]/15 text-[#C9A84C]'
                        : 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: policyCenterDegraded
                        ? 'Backend reported degraded mode'
                        : 'Capability reported by backend',
                },
                {
                    icon: FileCode2,
                    label: 'Backend Version',
                    value: health.version || '—',
                    accentClassName: 'bg-indigo-500/15 text-indigo-400',
                    subtitle: health.app || 'Kernel version reported by backend',
                },
            );
        } else {
            cards.push(
                {
                    icon: Database,
                    label: 'Database',
                    value: hasCapabilitiesAttempted ? 'UNKNOWN' : null,
                    accentClassName: 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: 'No valid health payload available',
                },
                {
                    icon: Settings2,
                    label: 'Policy Center',
                    value: hasCapabilitiesAttempted ? 'UNKNOWN' : null,
                    accentClassName: 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: 'Capability status unavailable',
                },
                {
                    icon: FileCode2,
                    label: 'Backend Version',
                    value: hasCapabilitiesAttempted ? 'UNKNOWN' : null,
                    accentClassName: 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: 'Health endpoint did not provide data',
                },
            );
        }

        return cards;
    }, [
        totalSessions,
        canViewUsers,
        totalUsers,
        canViewRoles,
        totalRoles,
        canViewAudit,
        totalAuditLogs,
        canViewSecurity,
        totalLoginAttempts,
        hasHealthData,
        hasCapabilitiesAttempted,
        health,
        policyCenterEnabled,
        policyCenterDegraded,
    ]);

    const systemStatusBadge = useMemo(() => {
        if (!hasCapabilitiesAttempted) {
            return <Badge variant="warning">Loading</Badge>;
        }

        if (!hasHealthData) {
            return <Badge variant="warning">Unknown</Badge>;
        }

        if (health.db && !policyCenterDegraded) {
            return <Badge variant="active">Healthy</Badge>;
        }

        if (health.db && policyCenterDegraded) {
            return <Badge variant="warning">Degraded</Badge>;
        }

        return <Badge variant="suspended">Attention Needed</Badge>;
    }, [hasCapabilitiesAttempted, hasHealthData, health, policyCenterDegraded]);

    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Dashboard</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        Operational overview of your Kaan Core instance and current access context.
                    </p>
                </div>

                <div className="glass-card border-[#C9A84C]/20 px-5 py-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-[#7A8394]">
                        Current Session
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                        <div>
                            <p className="text-sm font-medium text-[#F0EDE6]">
                                {user?.name || 'User'}
                            </p>
                            <p className="text-xs text-[#7A8394]">{user?.email || '—'}</p>
                        </div>
                        {systemStatusBadge}
                    </div>
                </div>
            </div>

            {capabilitiesError && (
                <InlineAlert
                    variant="warning"
                    title="Capabilities could not be refreshed"
                    message={`${capabilitiesError} Kernel capability indicators are currently shown as Unknown until a valid /health payload is available.`}
                />
            )}

            {hasHealthData && policyCenterEnabled && policyCenterDegraded && (
                <InlineAlert
                    variant="warning"
                    title="Policy Center is degraded"
                    message="The backend reported fallback/default behavior for the policy engine. Review runtime configuration carefully before relying on recent policy changes."
                />
            )}

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {metricCards.map((metric) => (
                    <MetricCard key={metric.label} {...metric} />
                ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <div className="glass-card border-[#C9A84C]/20 p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <Database className="text-[#C9A84C]" size={22} />
                        <h2 className="text-xl font-semibold text-[#F0EDE6]">
                            Kernel Health
                        </h2>
                    </div>

                    {!hasCapabilitiesAttempted && capabilitiesLoading ? (
                        <PageSectionLoader
                            message="Loading health status..."
                            minHeightClassName="min-h-[160px]"
                        />
                    ) : !hasHealthData ? (
                        <InlineAlert
                            variant="warning"
                            title="Health data unknown"
                            message="The frontend could not obtain a valid /health payload, so kernel health is currently Unknown."
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Database
                                </p>
                                <div className="mt-2">
                                    {health.db ? (
                                        <Badge variant="active">Connected</Badge>
                                    ) : (
                                        <Badge variant="suspended">Unavailable</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Backend Version
                                </p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {health.version || '—'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Backend App
                                </p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {health.app || '—'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Reported Time
                                </p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {health.time || '—'}
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="glass-card border-[#C9A84C]/20 p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <Settings2 className="text-[#C9A84C]" size={22} />
                        <h2 className="text-xl font-semibold text-[#F0EDE6]">
                            Policy Engine Status
                        </h2>
                    </div>

                    {!hasCapabilitiesAttempted && capabilitiesLoading ? (
                        <PageSectionLoader
                            message="Loading policy engine status..."
                            minHeightClassName="min-h-[160px]"
                        />
                    ) : !hasHealthData ? (
                        <InlineAlert
                            variant="warning"
                            title="Policy engine status unknown"
                            message="The frontend could not obtain a valid /health payload, so Policy Center capability and runtime mode are currently Unknown."
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Capability
                                </p>
                                <div className="mt-2">
                                    {policyCenterEnabled ? (
                                        <Badge variant="active">Enabled</Badge>
                                    ) : (
                                        <Badge variant="warning">Disabled</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Runtime Mode
                                </p>
                                <div className="mt-2">
                                    {policyCenterDegraded ? (
                                        <Badge variant="warning">Degraded</Badge>
                                    ) : (
                                        <Badge variant="active">Healthy</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    Operational Note
                                </p>
                                <p className="mt-2 text-sm leading-6 text-[#7A8394]">
                                    {policyCenterEnabled
                                        ? policyCenterDegraded
                                            ? 'Policy Center is available, but backend reported fallback/default behavior.'
                                            : 'Policy Center is available and backend reported normal runtime operation.'
                                        : 'Policy Center is disabled for this backend instance.'}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {!canViewUsers && !canViewRoles && !canViewAudit && !canViewSecurity && (
                <InlineAlert
                    variant="info"
                    title="Permission-scoped dashboard"
                    message="Administrative entity counters are shown only when your session includes the corresponding permissions. Kernel health and session indicators remain visible."
                />
            )}

            {hasHealthData && !health.db && (
                <InlineAlert
                    variant="error"
                    title="Database connectivity issue detected"
                    message="The backend reported database health as unavailable. Administrative actions may fail until connectivity is restored."
                />
            )}

            {hasHealthData && health.db && !policyCenterDegraded && (
                <InlineAlert
                    variant="success"
                    title="Kernel health looks stable"
                    message="The backend reported healthy database connectivity and no degraded policy-engine state."
                />
            )}

            {hasHealthData && !policyCenterEnabled && (
                <InlineAlert
                    variant="info"
                    title="Policy Center is disabled for this instance"
                    message="This frontend will automatically hide policy-management routes and navigation until the backend enables the capability."
                />
            )}
        </div>
    );
};

export default DashboardPage;
