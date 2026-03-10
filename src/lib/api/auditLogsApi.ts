// src/lib/api/auditLogsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

export interface AuditLog {
    id: number;
    action: string;
    user: {
        id: string;
        name: string;
        email: string;
    } | null;
    model: {
        type: string | null;
        id: number | null;
    };
    details: Record<string, unknown> | null;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
}

export interface AuditLogsFilters {
    user_id?: string;
    action?: string;
    q?: string;
    from?: string;
    to?: string;
    page?: number;
    per_page?: number;
}

export const getAuditLogs = (
    filters: AuditLogsFilters = {},
): Promise<ApiResult<PaginatedData<AuditLog>>> =>
    apiRequest<PaginatedData<AuditLog>>(
        `/admin/audit-logs${buildQueryString({
            user_id: filters.user_id,
            action: filters.action,
            q: filters.q,
            from: filters.from,
            to: filters.to,
            page: filters.page,
            per_page: filters.per_page,
        })}`,
    );
