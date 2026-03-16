// src/pages/ProfilePage.tsx

import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Mail, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import SessionsPanel from '@/components/profile/SessionsPanel';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
import {
    getSessions,
    revokeAllSessions,
    revokeOtherSessions,
    revokeSession,
    type Session,
} from '@/lib/api/sessionsApi';
import useAuthStore from '@/lib/store/authStore';

const ProfilePage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const user = useAuthStore((state) => state.user);
    const roles = useAuthStore((state) => state.roles);
    const permissions = useAuthStore((state) => state.permissions);

    const [sessions, setSessions] = useState<Session[]>([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(true);
    const [isRefreshingSessions, setIsRefreshingSessions] = useState(false);
    const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
    const [isRevokingOthers, setIsRevokingOthers] = useState(false);
    const [isRevokingAll, setIsRevokingAll] = useState(false);

    const loadSessions = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
        if (mode === 'initial') {
            setIsLoadingSessions(true);
        } else {
            setIsRefreshingSessions(true);
        }

        try {
            const result = await getSessions({ per_page: 50 });

            if (!result.ok) {
                toast.error(result.error.message || t('sessions.toast.loadError'));
                return;
            }

            setSessions(result.data.data);
        } finally {
            if (mode === 'initial') {
                setIsLoadingSessions(false);
            } else {
                setIsRefreshingSessions(false);
            }
        }
    }, [t]);

    useEffect(() => {
        void loadSessions('initial');
    }, [loadSessions]);

    const handleRefreshSessions = async () => {
        await loadSessions('refresh');
    };

    const handleRevokeSession = async (id: string) => {
        setRevokingSessionId(id);

        try {
            const result = await revokeSession(id);

            if (!result.ok) {
                toast.error(result.error.message || t('sessions.toast.revokeError'));
                return;
            }

            toast.success(
                result.data.was_already_revoked
                    ? t('sessions.toast.alreadyRevoked')
                    : t('sessions.toast.revokeSuccess'),
            );

            await loadSessions('refresh');
        } finally {
            setRevokingSessionId(null);
        }
    };

    const handleRevokeOthers = async () => {
        setIsRevokingOthers(true);

        try {
            const result = await revokeOtherSessions();

            if (!result.ok) {
                toast.error(result.error.message || t('sessions.toast.revokeOthersError'));
                return;
            }

            toast.success(t('sessions.toast.revokeOthersSuccess', { count: result.data.revoked_count }));
            await loadSessions('refresh');
        } finally {
            setIsRevokingOthers(false);
        }
    };

    const handleRevokeAll = async () => {
        const confirmed = window.confirm(
            t('sessions.confirm.revokeAllMessage'),
        );

        if (!confirmed) {
            return;
        }

        setIsRevokingAll(true);

        try {
            const result = await revokeAllSessions();

            if (!result.ok) {
                toast.error(result.error.message || t('sessions.toast.revokeAllError'));
                return;
            }

            clearAllAuthState();
            toast.success(t('sessions.toast.revokeAllSuccess', { count: result.data.revoked_count }));
            navigate('/login', { replace: true });
        } finally {
            setIsRevokingAll(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('profile.title')}</h1>
                <p className="mt-2 text-sm text-[#7A8394]">
                    {t('profile.subtitle')}
                </p>
            </div>

            <div className="glass-card border-[#C9A84C]/20 p-8">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-6">
                        <div className="relative shrink-0">
                            {user?.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt={user?.name || 'User'}
                                    className="h-24 w-24 rounded-full border-4 border-[#C9A84C] object-cover"
                                />
                            ) : (
                                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#C9A84C] bg-[#C9A84C]/10 text-4xl font-bold text-[#C9A84C]">
                                    {(user?.name || 'U').charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div className="absolute inset-0 rounded-full shadow-[0_0_24px_rgba(201,168,76,0.6)]" />
                        </div>

                        <div className="min-w-0">
                            <h2 className="text-2xl font-bold text-[#F0EDE6]">
                                {user?.name || 'User'}
                            </h2>

                            <div className="mt-2 flex items-center gap-2 text-sm text-[#7A8394]">
                                <Mail size={16} className="text-[#C9A84C]" />
                                <span className="truncate">{user?.email || 'N/A'}</span>
                            </div>

                            {user?.username && (
                                <div className="mt-2 flex items-center gap-2 text-sm text-[#7A8394]">
                                    <KeyRound size={16} className="text-[#C9A84C]" />
                                    <span>{user.username}</span>
                                </div>
                            )}

                            <div className="mt-4 flex flex-wrap gap-2">
                                {roles.length > 0 ? (
                                    roles.map((role) => (
                                        <Badge key={role} variant="active">
                                            {role}
                                        </Badge>
                                    ))
                                ) : (
                                    <Badge variant="inactive">{t('profile.noRoles')}</Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4 text-sm text-[#7A8394] lg:max-w-sm">
                        {t('profile.readOnlyNote')}
                    </div>
                </div>

                <div className="kf-divider my-8" />

                <div>
                    <h3 className="mb-4 flex items-center text-lg font-semibold text-[#F0EDE6]">
                        <Shield size={20} className="mr-2 text-[#C9A84C]" />
                        {t('profile.effectivePermissions')}
                    </h3>

                    {permissions.length > 0 ? (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {permissions.map((permission) => (
                                <div
                                    key={permission}
                                    className="rounded-lg border border-[#1AAE7A]/25 bg-[#1AAE7A]/10 px-4 py-3 text-sm text-[#F0EDE6]"
                                >
                                    {permission}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-5 text-sm text-[#7A8394]">
                            {t('profile.noPermissions')}
                        </div>
                    )}
                </div>
            </div>

            <SessionsPanel
                sessions={sessions}
                isLoading={isLoadingSessions}
                isRefreshing={isRefreshingSessions}
                revokingSessionId={revokingSessionId}
                isRevokingOthers={isRevokingOthers}
                isRevokingAll={isRevokingAll}
                onRefresh={handleRefreshSessions}
                onRevokeSession={handleRevokeSession}
                onRevokeOthers={handleRevokeOthers}
                onRevokeAll={handleRevokeAll}
            />
        </div>
    );
};

export default ProfilePage;
