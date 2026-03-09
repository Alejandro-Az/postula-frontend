// src/lib/api/auditLogsApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/apiClient';

// ── Types (aligned with AuditLogResource) ──────────────────────────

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

// ── API calls ──────────────────────────────────────────────────────

export const getAuditLogs = (filters: AuditLogsFilters = {}): Promise<ApiResult<PaginatedData<AuditLog>>> => {
    const params = new URLSearchParams();
    if (filters.user_id) params.set('user_id', filters.user_id);
    if (filters.action) params.set('action', filters.action);
    if (filters.q) params.set('q', filters.q);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest<PaginatedData<AuditLog>>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
};
