// src/lib/api/rolesApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

export interface Role {
    id: string;
    name: string;
    guard_name?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
    permissions: string[];
}

export interface GetRolesParams {
    page?: number;
    per_page?: number;
    q?: string;
}

export interface CreateRolePayload {
    name: string;
    permissions?: string[];
}

export interface UpdateRolePayload {
    name?: string;
}

export interface SyncPermissionsPayload {
    permissions: string[];
}

export interface DeleteRoleResponse {
    message?: string;
    deleted?: boolean;
}

export const getRoles = (
    params: GetRolesParams = {},
): Promise<ApiResult<PaginatedData<Role>>> =>
    apiRequest<PaginatedData<Role>>(
        `/admin/roles${buildQueryString({
            page: params.page,
            per_page: params.per_page,
            q: params.q,
        })}`,
    );

export const getRole = (id: string): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${id}`);

export const createRole = (
    payload: CreateRolePayload,
): Promise<ApiResult<Role>> =>
    apiRequest<Role>('/admin/roles', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const updateRole = (
    id: string,
    payload: UpdateRolePayload,
): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });

export const deleteRole = (
    id: string,
): Promise<ApiResult<DeleteRoleResponse>> =>
    apiRequest<DeleteRoleResponse>(`/admin/roles/${id}`, {
        method: 'DELETE',
    });

export const syncPermissions = (
    roleId: string,
    permissionNames: string[],
): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${roleId}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({
            permissions: permissionNames,
        } satisfies SyncPermissionsPayload),
    });

export const updateRolePut = (
    id: string,
    payload: CreateRolePayload,
): Promise<ApiResult<Role>> =>
    apiRequest<Role>(`/admin/roles/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
    });
