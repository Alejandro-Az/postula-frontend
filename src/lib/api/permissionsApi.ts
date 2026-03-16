// src/lib/api/permissionsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

export interface Permission {
    id?: string;
    name: string;
    guard_name?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
}

export interface GetPermissionsParams {
    page?: number;
    per_page?: number;
    q?: string;
}

export const getPermissions = (
    params: GetPermissionsParams = {},
): Promise<ApiResult<PaginatedData<Permission>>> =>
    apiRequest<PaginatedData<Permission>>(
        `/admin/permissions${buildQueryString({
            page: params.page,
            per_page: params.per_page,
            q: params.q,
        })}`,
    );
