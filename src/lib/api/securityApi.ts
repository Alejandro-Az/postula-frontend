// src/lib/api/securityApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/apiClient';

// ── Types (aligned with LoginAttemptResource) ──────────────────────

export interface LoginAttempt {
    id: number;
    login_masked: string;
    login_raw: string | null;
    status: 'success' | 'failed' | 'blocked';
    ip_address: string;
    user_agent: string | null;
    blocked_until: string | null;
    created_at: string;
}

export interface LoginAttemptsFilters {
    q?: string;
    ip?: string;
    status?: string;
    from?: string;
    to?: string;
    page?: number;
    per_page?: number;
}

// ── API calls ──────────────────────────────────────────────────────

export const getLoginAttempts = (
    filters: LoginAttemptsFilters = {},
): Promise<ApiResult<PaginatedData<LoginAttempt>>> => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.ip) params.set('ip', filters.ip);
    if (filters.status) params.set('status', filters.status);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest<PaginatedData<LoginAttempt>>(`/admin/security/login-attempts${qs ? `?${qs}` : ''}`);
};
