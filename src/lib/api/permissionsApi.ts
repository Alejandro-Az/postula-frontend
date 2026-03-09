// src/lib/api/permissionsApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/apiClient';

// ── Types (aligned with PermissionResource) ────────────────────────

export interface Permission {
    id: number;
    name: string;
    guard_name: string;
    created_at: string;
    updated_at: string;
}

// ── API calls ──────────────────────────────────────────────────────

export const getPermissions = (params: {
    per_page?: number;
    page?: number;
    q?: string;
    guard_name?: string;
} = {}): Promise<ApiResult<PaginatedData<Permission>>> => {
    const qs = new URLSearchParams();
    if (params.per_page) qs.set('per_page', String(params.per_page));
    if (params.page) qs.set('page', String(params.page));
    if (params.q) qs.set('q', params.q);
    if (params.guard_name) qs.set('guard_name', params.guard_name);
    const q = qs.toString();
    return apiRequest<PaginatedData<Permission>>(`/admin/permissions${q ? `?${q}` : ''}`);
};

/** Get all permissions (single page) — useful for role editing */
export const getAllPermissions = (): Promise<ApiResult<PaginatedData<Permission>>> =>
    getPermissions({ per_page: 200 });
