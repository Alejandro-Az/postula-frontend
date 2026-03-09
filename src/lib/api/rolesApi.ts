// src/lib/api/rolesApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/apiClient';

// ── Types (aligned with RoleResource) ──────────────────────────────

export interface Role {
    id: number;
    name: string;
    guard_name: string;
    permissions?: string[];
    created_at: string;
    updated_at: string;
}

export interface RolesFilters {
    q?: string;
    page?: number;
    per_page?: number;
}

// ── API calls ──────────────────────────────────────────────────────

export const getRoles = (filters: RolesFilters = {}): Promise<ApiResult<PaginatedData<Role>>> => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest<PaginatedData<Role>>(`/admin/roles${qs ? `?${qs}` : ''}`);
};

/** Get all roles (single page with large per_page) — useful for dropdowns */
export const getAllRoles = (): Promise<ApiResult<PaginatedData<Role>>> =>
    getRoles({ per_page: 100 });

export const getRole = (id: number): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${id}`);

export const createRole = (data: { name: string }): Promise<ApiResult<Role>> =>
    apiRequest<Role>('/admin/roles', {
        method: 'POST',
        body: JSON.stringify(data),
    });

export const updateRole = (id: number, data: { name: string }): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });

export const deleteRole = (id: number): Promise<ApiResult<{ message: string }>> =>
    apiRequest<{ message: string }>(`/admin/roles/${id}`, {
        method: 'DELETE',
    });

export const syncPermissions = (
    roleId: number,
    permissions: string[],
): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${roleId}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissions }),
    });
