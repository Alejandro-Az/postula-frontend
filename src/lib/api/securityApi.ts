// src/lib/api/securityApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

export type LoginAttemptStatus = 'success' | 'failed' | 'blocked';

export interface LoginAttempt {
    id: number;
    login_masked: string;
    login_raw: string | null;
    status: LoginAttemptStatus;
    ip_address: string;
    user_agent: string | null;
    blocked_until: string | null;
    created_at: string;
}

export interface LoginAttemptsFilters {
    q?: string;
    ip?: string;
    status?: LoginAttemptStatus | '';
    from?: string;
    to?: string;
    page?: number;
    per_page?: number;
}

export const getLoginAttempts = (
    filters: LoginAttemptsFilters = {},
): Promise<ApiResult<PaginatedData<LoginAttempt>>> =>
    apiRequest<PaginatedData<LoginAttempt>>(
        `/admin/security/login-attempts${buildQueryString({
            q: filters.q,
            ip: filters.ip,
            status: filters.status,
            from: filters.from,
            to: filters.to,
            page: filters.page,
            per_page: filters.per_page,
        })}`,
    );
