// src/lib/api/sessionsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

export interface Session {
    id: string;
    ip_address: string;
    user_agent: string;
    last_seen_at: string | null;
    created_at: string | null;
    expires_at: string | null;
    revoked_at: string | null;
    is_current: boolean;
}

export interface GetSessionsParams {
    include_revoked?: boolean;
    per_page?: number;
    page?: number;
}

export interface RevokeSessionResponse {
    revoked: boolean;
    was_already_revoked: boolean;
}

export interface RevokeBulkSessionsResponse {
    revoked_count: number;
}

export const getSessions = (
    params: GetSessionsParams = {},
): Promise<ApiResult<PaginatedData<Session>>> =>
    apiRequest<PaginatedData<Session>>(
        `/auth/sessions${buildQueryString({
            include_revoked: params.include_revoked,
            per_page: params.per_page,
            page: params.page,
        })}`,
    );

export const revokeSession = (
    id: string,
): Promise<ApiResult<RevokeSessionResponse>> =>
    apiRequest<RevokeSessionResponse>(`/auth/sessions/${id}`, {
        method: 'DELETE',
    });

export const revokeOtherSessions = (): Promise<ApiResult<RevokeBulkSessionsResponse>> =>
    apiRequest<RevokeBulkSessionsResponse>('/auth/sessions/revoke-others', {
        method: 'POST',
    });

export const revokeAllSessions = (): Promise<ApiResult<RevokeBulkSessionsResponse>> =>
    apiRequest<RevokeBulkSessionsResponse>('/auth/sessions/revoke-all', {
        method: 'POST',
    });
