// src/pages/ProfilePage.tsx

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, Mail, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import SessionsPanel from '@/components/profile/SessionsPanel';
import {
    getSessions,
    revokeAllSessions,
    revokeOtherSessions,
    revokeSession,
    type Session,
} from '@/lib/api/sessionsApi';
import useAuthStore from '@/lib/store/authStore';

const ProfilePage: React.FC = () => {
    const navigate = useNavigate();

    const user = useAuthStore((state) => state.user);
    const roles = useAuthStore((state) => state.roles);
    const permissions = useAuthStore((state) => state.permissions);
    const clearAuth = useAuthStore((state) => state.clearAuth);

    const [sessions, setSessions] = useState<Session[]>([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(true);
    const [isRefreshingSessions, setIsRefreshingSessions] = useState(false);
    const [revokingSessionId, setRevokingSessionId] = useState<number | null>(null);
    const [isRevokingOthers, setIsRevokingOthers] = useState(false);
    const [isRevokingAll, setIsRevokingAll] = useState(false);

    const avatarUrl = useMemo(() => {
        return (
            user?.avatar ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=C9A84C&color=080C10`
        );
    }, [user?.avatar, user?.name]);

    const loadSessions = useCallback(async (mode: 'initial' | 'refresh' = 'initial') => {
        if (mode === 'initial') {
            setIsLoadingSessions(true);
        } else {
            setIsRefreshingSessions(true);
        }

        try {
            const result = await getSessions({ per_page: 50 });

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to load active sessions.');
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
    }, []);

    useEffect(() => {
        void loadSessions('initial');
    }, [loadSessions]);

    const handleRefreshSessions = async () => {
        await loadSessions('refresh');
    };

    const handleRevokeSession = async (id: number) => {
        setRevokingSessionId(id);

        try {
            const result = await revokeSession(id);

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to revoke the session.');
                return;
            }

            toast.success(
                result.data.was_already_revoked
                    ? 'The session was already revoked.'
                    : 'Session revoked successfully.',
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
                toast.error(result.error.message || 'Unable to revoke other sessions.');
                return;
            }

            toast.success(`Revoked ${result.data.revoked_count} session(s).`);
            await loadSessions('refresh');
        } finally {
            setIsRevokingOthers(false);
        }
    };

    const handleRevokeAll = async () => {
        const confirmed = window.confirm(
            'This will revoke every active session, including your current one. You will be signed out immediately. Continue?',
        );

        if (!confirmed) {
            return;
        }

        setIsRevokingAll(true);

        try {
            const result = await revokeAllSessions();

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to revoke all sessions.');
                return;
            }

            clearAuth();
            toast.success(`Revoked ${result.data.revoked_count} session(s).`);
            navigate('/login', { replace: true });
        } finally {
            setIsRevokingAll(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Profile</h1>
                <p className="mt-2 text-sm text-[#7A8394]">
                    Identity overview and security controls for your current account.
                </p>
            </div>

            <div className="glass-card border-[#C9A84C]/20 p-8">
                <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-6">
                        <div className="relative shrink-0">
                            <img
                                src={avatarUrl}
                                alt={user?.name || 'User'}
                                className="h-24 w-24 rounded-full border-4 border-[#C9A84C] object-cover"
                            />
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
                                    <Badge variant="inactive">No roles</Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4 text-sm text-[#7A8394] lg:max-w-sm">
                        This profile is currently read-only. Self-service profile editing is intentionally disabled until the backend exposes a dedicated update endpoint.
                    </div>
                </div>

                <div className="kf-divider my-8" />

                <div>
                    <h3 className="mb-4 flex items-center text-lg font-semibold text-[#F0EDE6]">
                        <Shield size={20} className="mr-2 text-[#C9A84C]" />
                        Effective Permissions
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
                            No permissions assigned.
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
