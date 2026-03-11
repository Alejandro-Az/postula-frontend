// src/pages/DashboardPage.tsx

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Database,
    FileCode2,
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

import { getDashboardSummary, type DashboardSummaryResponse } from '@/lib/api/dashboardApi';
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
    const { t } = useTranslation();

    const user = useAuthStore((state) => state.user);
    const permissions = useAuthStore((state) => state.permissions);

    const capabilitiesLoaded = useCapabilitiesStore((state) => state.hasLoaded);
    const capabilitiesLoading = useCapabilitiesStore((state) => state.isLoading);
    const capabilitiesError = useCapabilitiesStore((state) => state.lastError);
    const health = useCapabilitiesStore((state) => state.health);
    const policyCenterEnabled = useCapabilitiesStore((state) => state.policyCenterEnabled);
    const policyCenterDegraded = useCapabilitiesStore((state) => state.policyCenterDegraded);

    const [metrics, setMetrics] = useState<DashboardSummaryResponse['metrics'] | null>(null);

    const canViewUsers = hasPermission(permissions, 'admin.users.manage');
    const canViewRoles = hasPermission(permissions, 'admin.roles.manage');
    const canViewAudit = hasPermission(permissions, 'admin.audit.view');
    const canViewSecurity = hasPermission(permissions, 'admin.security.view');

    const hasCapabilitiesAttempted = capabilitiesLoaded || Boolean(capabilitiesError);
    const hasHealthData = health !== null;

    useEffect(() => {
        let cancelled = false;

        getDashboardSummary().then((res) => {
            if (!cancelled && res.ok) {
                setMetrics(res.data.metrics);
            }
        });

        return () => {
            cancelled = true;
        };
    }, []);

    const metricCards = useMemo(() => {
        const cards: MetricCardProps[] = [];

        if (metrics?.active_sessions !== undefined) {
            cards.push({
                icon: UserCircle2,
                label: t('dashboard.metrics.activeSessions') || 'Active Sessions',
                value: metrics.active_sessions,
                accentClassName: 'bg-blue-500/15 text-blue-400',
                subtitle: t('dashboard.metrics.activeSessionsSubtitle') || 'Currently active in the system',
            });
        }

        if (canViewUsers && metrics?.users !== undefined) {
            cards.push({
                icon: Users,
                label: t('dashboard.metrics.totalUsers'),
                value: metrics.users.total,
                accentClassName: 'bg-[#1AAE7A]/15 text-[#1AAE7A]',
                subtitle: t('dashboard.metrics.totalUsersSubtitle'),
            });
        }

        if (canViewRoles && metrics?.roles !== undefined) {
            cards.push({
                icon: Shield,
                label: t('dashboard.metrics.configuredRoles'),
                value: metrics.roles,
                accentClassName: 'bg-[#C9A84C]/15 text-[#C9A84C]',
                subtitle: t('dashboard.metrics.configuredRolesSubtitle'),
            });
        }

        // We don't have a total audit logs metric anymore, but we have recent_activity.
        // We'll omit the global "Total Audit Entries" card entirely if not provided in metrics,
        // which the new backend payload omits by default on the metrics object.
        
        if (canViewSecurity && metrics?.failed_logins_24h !== undefined) {
            cards.push({
                icon: ShieldAlert,
                label: t('dashboard.metrics.failedLogins24h') || 'Failed Logins (24h)',
                value: metrics.failed_logins_24h,
                accentClassName: 'bg-amber-500/15 text-amber-400',
                subtitle: t('dashboard.metrics.failedLoginsSubtitle') || 'In the last 24 hours',
            });
        }

        if (hasHealthData) {
            cards.push(
                {
                    icon: Database,
                    label: t('dashboard.metrics.database'),
                    value: health.db ? t('dashboard.metrics.up') : t('dashboard.metrics.unavailable'),
                    accentClassName: health.db
                        ? 'bg-[#1AAE7A]/15 text-[#1AAE7A]'
                        : 'bg-red-500/15 text-red-400',
                    subtitle: t('dashboard.metrics.runtimeHealth'),
                },
                {
                    icon: Settings2,
                    label: t('dashboard.metrics.policyCenter'),
                    value: policyCenterEnabled ? t('dashboard.metrics.enabled') : t('dashboard.metrics.disabled'),
                    accentClassName: policyCenterEnabled
                        ? 'bg-[#C9A84C]/15 text-[#C9A84C]'
                        : 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: policyCenterDegraded
                        ? t('dashboard.metrics.degradedMode')
                        : t('dashboard.metrics.capabilityReported'),
                },
                {
                    icon: FileCode2,
                    label: t('dashboard.metrics.backendVersion'),
                    value: health.version || '—',
                    accentClassName: 'bg-indigo-500/15 text-indigo-400',
                    subtitle: health.app || t('dashboard.metrics.backendVersion'),
                },
            );
        } else {
            cards.push(
                {
                    icon: Database,
                    label: t('dashboard.metrics.database'),
                    value: hasCapabilitiesAttempted ? t('dashboard.metrics.unknown') : null,
                    accentClassName: 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: t('dashboard.metrics.noHealthPayload'),
                },
                {
                    icon: Settings2,
                    label: t('dashboard.metrics.policyCenter'),
                    value: hasCapabilitiesAttempted ? t('dashboard.metrics.unknown') : null,
                    accentClassName: 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: t('dashboard.metrics.capabilityUnavailable'),
                },
                {
                    icon: FileCode2,
                    label: t('dashboard.metrics.backendVersion'),
                    value: hasCapabilitiesAttempted ? t('dashboard.metrics.unknown') : null,
                    accentClassName: 'bg-[#7A8394]/15 text-[#7A8394]',
                    subtitle: t('dashboard.metrics.healthNoData'),
                },
            );
        }

        return cards;
    }, [
        t,
        metrics,
        canViewUsers,
        canViewRoles,
        canViewAudit,
        canViewSecurity,
        hasHealthData,
        hasCapabilitiesAttempted,
        health,
        policyCenterEnabled,
        policyCenterDegraded,
    ]);

    const systemStatusBadge = useMemo(() => {
        if (!hasCapabilitiesAttempted) {
            return <Badge variant="warning">{t('dashboard.status.loading')}</Badge>;
        }

        if (!hasHealthData) {
            return <Badge variant="warning">{t('dashboard.status.unknown')}</Badge>;
        }

        if (health.db && !policyCenterDegraded) {
            return <Badge variant="active">{t('dashboard.status.healthy')}</Badge>;
        }

        if (health.db && policyCenterDegraded) {
            return <Badge variant="warning">{t('dashboard.status.degraded')}</Badge>;
        }

        return <Badge variant="suspended">{t('dashboard.status.attention')}</Badge>;
    }, [t, hasCapabilitiesAttempted, hasHealthData, health, policyCenterDegraded]);

    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('dashboard.title')}</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        {t('dashboard.subtitle')}
                    </p>
                </div>

                <div className="glass-card border-[#C9A84C]/20 px-5 py-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-[#7A8394]">
                        {t('dashboard.currentSession')}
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
                    title={t('dashboard.alerts.capabilitiesRefreshFailedTitle')}
                    message={`${capabilitiesError} ${t('dashboard.alerts.capabilitiesRefreshFailedMessage')}`}
                />
            )}

            {hasHealthData && policyCenterEnabled && policyCenterDegraded && (
                <InlineAlert
                    variant="warning"
                    title={t('dashboard.alerts.policyDegradedTitle')}
                    message={t('dashboard.alerts.policyDegradedMessage')}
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
                            {t('dashboard.kernel.title')}
                        </h2>
                    </div>

                    {!hasCapabilitiesAttempted && capabilitiesLoading ? (
                        <PageSectionLoader
                            message={t('dashboard.kernel.loadingHealth')}
                            minHeightClassName="min-h-[160px]"
                        />
                    ) : !hasHealthData ? (
                        <InlineAlert
                            variant="warning"
                            title={t('dashboard.kernel.healthUnknownTitle')}
                            message={t('dashboard.kernel.healthUnknownMessage')}
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.kernel.database')}
                                </p>
                                <div className="mt-2">
                                    {health.db ? (
                                        <Badge variant="active">{t('dashboard.kernel.connected')}</Badge>
                                    ) : (
                                        <Badge variant="suspended">{t('dashboard.kernel.unavailable')}</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.kernel.backendVersion')}
                                </p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {health.version || '—'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.kernel.backendApp')}
                                </p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {health.app || '—'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.kernel.reportedTime')}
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
                            {t('dashboard.policyEngine.title')}
                        </h2>
                    </div>

                    {!hasCapabilitiesAttempted && capabilitiesLoading ? (
                        <PageSectionLoader
                            message={t('dashboard.policyEngine.loadingPolicy')}
                            minHeightClassName="min-h-[160px]"
                        />
                    ) : !hasHealthData ? (
                        <InlineAlert
                            variant="warning"
                            title={t('dashboard.policyEngine.policyUnknownTitle')}
                            message={t('dashboard.policyEngine.policyUnknownMessage')}
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.policyEngine.capability')}
                                </p>
                                <div className="mt-2">
                                    {policyCenterEnabled ? (
                                        <Badge variant="active">{t('dashboard.policyEngine.enabled')}</Badge>
                                    ) : (
                                        <Badge variant="warning">{t('dashboard.policyEngine.disabled')}</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.policyEngine.runtimeMode')}
                                </p>
                                <div className="mt-2">
                                    {policyCenterDegraded ? (
                                        <Badge variant="warning">{t('dashboard.policyEngine.degraded')}</Badge>
                                    ) : (
                                        <Badge variant="active">{t('dashboard.policyEngine.healthy')}</Badge>
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">
                                    {t('dashboard.policyEngine.operationalNote')}
                                </p>
                                <p className="mt-2 text-sm leading-6 text-[#7A8394]">
                                    {policyCenterEnabled
                                        ? policyCenterDegraded
                                            ? t('dashboard.policyEngine.noteEnabledDegraded')
                                            : t('dashboard.policyEngine.noteEnabledHealthy')
                                        : t('dashboard.policyEngine.noteDisabled')}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {!canViewUsers && !canViewRoles && !canViewAudit && !canViewSecurity && (
                <InlineAlert
                    variant="info"
                    title={t('dashboard.info.permissionScopedTitle')}
                    message={t('dashboard.info.permissionScopedMessage')}
                />
            )}

            {hasHealthData && !health.db && (
                <InlineAlert
                    variant="error"
                    title={t('dashboard.info.dbIssueTitle')}
                    message={t('dashboard.info.dbIssueMessage')}
                />
            )}

            {hasHealthData && health.db && !policyCenterDegraded && (
                <InlineAlert
                    variant="success"
                    title={t('dashboard.info.kernelStableTitle')}
                    message={t('dashboard.info.kernelStableMessage')}
                />
            )}

            {hasHealthData && !policyCenterEnabled && (
                <InlineAlert
                    variant="info"
                    title={t('dashboard.info.policyDisabledTitle')}
                    message={t('dashboard.info.policyDisabledMessage')}
                />
            )}
        </div>
    );
};

export default DashboardPage;
