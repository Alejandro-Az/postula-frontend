// src/components/profile/SessionsPanel.tsx

import React from 'react';
import { Loader2, LogOut, RefreshCcw, ShieldAlert, Trash2 } from 'lucide-react';

import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import type { Session } from '@/lib/api/sessionsApi';

interface SessionsPanelProps {
    sessions: Session[];
    isLoading: boolean;
    isRefreshing: boolean;
    revokingSessionId: number | null;
    isRevokingOthers: boolean;
    isRevokingAll: boolean;
    onRefresh: () => void | Promise<void>;
    onRevokeSession: (id: number) => void | Promise<void>;
    onRevokeOthers: () => void | Promise<void>;
    onRevokeAll: () => void | Promise<void>;
}

function parseUserAgent(userAgent: string): string {
    if (!userAgent) return 'Unknown device';
    if (userAgent.includes('Edg')) return 'Microsoft Edge';
    if (userAgent.includes('Chrome')) return 'Google Chrome';
    if (userAgent.includes('Firefox')) return 'Mozilla Firefox';
    if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) return 'Safari';
    return userAgent.length > 80 ? `${userAgent.slice(0, 80)}…` : userAgent;
}

function formatDate(value: string | null): string {
    if (!value) return 'N/A';

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleString();
}

const SessionsPanel: React.FC<SessionsPanelProps> = ({
    sessions,
    isLoading,
    isRefreshing,
    revokingSessionId,
    isRevokingOthers,
    isRevokingAll,
    onRefresh,
    onRevokeSession,
    onRevokeOthers,
    onRevokeAll,
}) => {
    return (
        <div className="glass-card border-[#C9A84C]/20 p-8">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h2 className="text-xl font-semibold text-[#F0EDE6]">
                        Active Sessions
                    </h2>
                    <p className="mt-1 text-sm text-[#7A8394]">
                        Review where your account is currently signed in and revoke access when necessary.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Button
                        variant="outline-gold"
                        onClick={onRefresh}
                        disabled={isLoading || isRefreshing}
                    >
                        {isRefreshing ? (
                            <Loader2 size={16} className="mr-2 animate-spin" />
                        ) : (
                            <RefreshCcw size={16} className="mr-2" />
                        )}
                        Refresh
                    </Button>

                    <Button
                        variant="outline-gold"
                        onClick={onRevokeOthers}
                        disabled={isLoading || isRevokingOthers || isRevokingAll}
                    >
                        {isRevokingOthers ? (
                            <Loader2 size={16} className="mr-2 animate-spin" />
                        ) : (
                            <LogOut size={16} className="mr-2" />
                        )}
                        Revoke Others
                    </Button>

                    <Button
                        variant="danger"
                        onClick={onRevokeAll}
                        disabled={isLoading || isRevokingAll || isRevokingOthers}
                    >
                        {isRevokingAll ? (
                            <Loader2 size={16} className="mr-2 animate-spin" />
                        ) : (
                            <ShieldAlert size={16} className="mr-2" />
                        )}
                        Revoke All
                    </Button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center py-10">
                    <Loader2 className="h-7 w-7 animate-spin text-[#C9A84C]" />
                </div>
            ) : sessions.length === 0 ? (
                <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-6 text-sm text-[#7A8394]">
                    No active sessions found.
                </div>
            ) : (
                <div className="space-y-4">
                    {sessions.map((session) => {
                        const isBusy = revokingSessionId === session.id;

                        return (
                            <div
                                key={session.id}
                                className={`rounded-xl border p-5 ${session.is_current
                                        ? 'border-[#1AAE7A]/30 bg-[#1AAE7A]/8'
                                        : 'border-[#C9A84C]/15 bg-[#0B1015]'
                                    }`}
                            >
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-sm font-medium text-[#F0EDE6]">
                                                {parseUserAgent(session.user_agent)}
                                            </p>

                                            {session.is_current && (
                                                <Badge variant="active">Current</Badge>
                                            )}

                                            {session.revoked_at && (
                                                <Badge variant="inactive">Revoked</Badge>
                                            )}
                                        </div>

                                        <div className="mt-3 grid gap-2 text-xs text-[#7A8394] md:grid-cols-2">
                                            <p>IP: {session.ip_address || 'N/A'}</p>
                                            <p>Last seen: {formatDate(session.last_seen_at)}</p>
                                            <p>Created: {formatDate(session.created_at)}</p>
                                            <p>Expires: {formatDate(session.expires_at)}</p>
                                        </div>
                                    </div>

                                    {!session.is_current && !session.revoked_at && (
                                        <Button
                                            variant="danger"
                                            onClick={() => onRevokeSession(session.id)}
                                            disabled={isBusy || isRevokingOthers || isRevokingAll}
                                        >
                                            {isBusy ? (
                                                <Loader2 size={16} className="mr-2 animate-spin" />
                                            ) : (
                                                <Trash2 size={16} className="mr-2" />
                                            )}
                                            Revoke
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default SessionsPanel;
