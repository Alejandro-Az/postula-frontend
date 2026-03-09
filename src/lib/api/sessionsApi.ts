// src/lib/api/sessionsApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/apiClient';

// ── Types (aligned with AuthSessionResource) ───────────────────────

export interface Session {
    id: number;
    ip_address: string;
    user_agent: string;
    last_seen_at: string;
    created_at: string;
    expires_at: string;
    revoked_at: string | null;
    is_current: boolean;
}

// ── API calls ──────────────────────────────────────────────────────

export const getSessions = (params: {
    include_revoked?: boolean;
    per_page?: number;
    page?: number;
} = {}): Promise<ApiResult<PaginatedData<Session>>> => {
    const qs = new URLSearchParams();
    if (params.include_revoked) qs.set('include_revoked', '1');
    if (params.per_page) qs.set('per_page', String(params.per_page));
    if (params.page) qs.set('page', String(params.page));
    const q = qs.toString();
    return apiRequest<PaginatedData<Session>>(`/auth/sessions${q ? `?${q}` : ''}`);
};

export const revokeSession = (
    id: number,
): Promise<ApiResult<{ revoked: boolean; was_already_revoked: boolean }>> =>
    apiRequest(`/auth/sessions/${id}`, { method: 'DELETE' });

export const revokeOtherSessions = (): Promise<ApiResult<{ revoked_count: number }>> =>
    apiRequest('/auth/sessions/revoke-others', { method: 'POST' });

export const revokeAllSessions = (): Promise<ApiResult<{ revoked_count: number }>> =>
    apiRequest('/auth/sessions/revoke-all', { method: 'POST' });
