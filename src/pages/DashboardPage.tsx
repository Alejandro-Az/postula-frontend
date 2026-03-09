import React, { useEffect, useState } from 'react';
import { Users, Shield, FileText, AlertTriangle, Loader2 } from 'lucide-react';
import useAuthStore from '@/lib/store/authStore';
import { getUsers } from '@/lib/api/usersApi';
import { getRoles } from '@/lib/api/rolesApi';
import { getAuditLogs } from '@/lib/api/auditLogsApi';
import { getLoginAttempts } from '@/lib/api/securityApi';

interface MetricCardProps {
    icon: React.ElementType;
    label: string;
    value: number | null;
    color: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ icon: Icon, label, value, color }) => (
    <div className="glass-card group border-[#C9A84C]/20 p-6 hover:border-[#C9A84C]/40 hover:shadow-[0_0_24px_rgba(201,168,76,0.2)]">
        <div className="flex items-start justify-between">
            <div>
                <p className="text-sm text-[#7A8394]">{label}</p>
                <p className="mt-2 text-3xl font-bold text-[#F0EDE6]">
                    {value === null ? (
                        <Loader2 className="h-6 w-6 text-[#7A8394] animate-spin" />
                    ) : (
                        value.toLocaleString()
                    )}
                </p>
            </div>
            <div className={`rounded-lg p-3 ${color}`}>
                <Icon size={24} />
            </div>
        </div>
    </div>
);

const DashboardPage: React.FC = () => {
    const permissions = useAuthStore((s) => s.permissions);
    const [totalUsers, setTotalUsers] = useState<number | null>(null);
    const [totalRoles, setTotalRoles] = useState<number | null>(null);
    const [totalAudit, setTotalAudit] = useState<number | null>(null);
    const [totalSecurity, setTotalSecurity] = useState<number | null>(null);

    const canViewUsers = permissions.includes('admin.users.manage');
    const canViewRoles = permissions.includes('admin.roles.manage');
    const canViewAudit = permissions.includes('admin.audit.view');
    const canViewSecurity = permissions.includes('admin.security.view');

    useEffect(() => {
        if (canViewUsers) {
            getUsers({ per_page: 1 }).then((res) => {
                if (res.ok) setTotalUsers(res.data.meta.total);
            });
        }
        if (canViewRoles) {
            getRoles({ per_page: 1 }).then((res) => {
                if (res.ok) setTotalRoles(res.data.meta.total);
            });
        }
        if (canViewAudit) {
            getAuditLogs({ per_page: 1 }).then((res) => {
                if (res.ok) setTotalAudit(res.data.meta.total);
            });
        }
        if (canViewSecurity) {
            getLoginAttempts({ per_page: 1 }).then((res) => {
                if (res.ok) setTotalSecurity(res.data.meta.total);
            });
        }
    }, [canViewUsers, canViewRoles, canViewAudit, canViewSecurity]);

    const metrics: MetricCardProps[] = [];

    if (canViewUsers) {
        metrics.push({
            icon: Users,
            label: 'Total Users',
            value: totalUsers,
            color: 'bg-[#1AAE7A]/20 text-[#1AAE7A]',
        });
    }

    if (canViewRoles) {
        metrics.push({
            icon: Shield,
            label: 'Configured Roles',
            value: totalRoles,
            color: 'bg-[#C9A84C]/20 text-[#C9A84C]',
        });
    }

    if (canViewAudit) {
        metrics.push({
            icon: FileText,
            label: 'Audit Logs',
            value: totalAudit,
            color: 'bg-blue-500/20 text-blue-400',
        });
    }

    if (canViewSecurity) {
        metrics.push({
            icon: AlertTriangle,
            label: 'Security Center',
            value: totalSecurity,
            color: 'bg-red-500/20 text-red-400',
        });
    }

    return (
        <div>
            <h1 className="mb-8 text-3xl font-bold text-[#F0EDE6]">Dashboard</h1>

            {metrics.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {metrics.map((metric) => (
                        <MetricCard key={metric.label} {...metric} />
                    ))}
                </div>
            ) : (
                <div className="glass-card border-[#C9A84C]/20 p-8 text-center">
                    <p className="text-[#7A8394]">Welcome to Kaan Forge. Your dashboard metrics will appear based on your permissions.</p>
                </div>
            )}
        </div>
    );
};

export default DashboardPage;
