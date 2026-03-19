// src/lib/api/serviceAccountsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

// ── Service Account ───────────────────────────────────────────────────────────

export interface ServiceAccount {
    id: string;
    name: string;
    status: 'active' | 'inactive' | string;
    created_at: string | null;
    updated_at: string | null;
}

export interface GetServiceAccountsParams {
    page?: number;
    per_page?: number;
    q?: string;
}

export interface CreateServiceAccountPayload {
    name: string;
}

export interface UpdateServiceAccountPayload {
    name?: string;
    status?: 'active' | 'inactive';
}

// ── API Key ───────────────────────────────────────────────────────────────────

export interface ApiKey {
    id: string;
    name: string;
    /** First characters of the key — full value is only available on creation/rotation */
    key_prefix: string;
    last_used_at: string | null;
    expires_at: string | null;
    revoked_at: string | null;
    created_at: string | null;
}

export interface CreateApiKeyPayload {
    name: string;
}

/** Returned only on POST (create) and POST /rotate — plain_key is shown once */
export interface ApiKeyCreatedResponse {
    api_key: ApiKey;
    plain_key: string;
}

export interface RotateApiKeyResponse {
    api_key: ApiKey;
    plain_key: string;
}

export interface RevokeApiKeyResponse {
    message?: string;
    revoked?: boolean;
}

// ── Service Accounts CRUD ─────────────────────────────────────────────────────

export const getServiceAccounts = (
    params: GetServiceAccountsParams = {},
): Promise<ApiResult<PaginatedData<ServiceAccount>>> =>
    apiRequest<PaginatedData<ServiceAccount>>(
        `/admin/service-accounts${buildQueryString({
            page: params.page,
            per_page: params.per_page,
            q: params.q,
        })}`,
    );

export const getServiceAccount = (id: string): Promise<ApiResult<ServiceAccount>> =>
    apiRequest<ServiceAccount>(`/admin/service-accounts/${id}`);

export const createServiceAccount = (
    payload: CreateServiceAccountPayload,
): Promise<ApiResult<ServiceAccount>> =>
    apiRequest<ServiceAccount>('/admin/service-accounts', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const updateServiceAccount = (
    id: string,
    payload: UpdateServiceAccountPayload,
): Promise<ApiResult<ServiceAccount>> =>
    apiRequest<ServiceAccount>(`/admin/service-accounts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });

// ── API Keys ──────────────────────────────────────────────────────────────────

export const getApiKeys = (
    serviceAccountId: string,
): Promise<ApiResult<PaginatedData<ApiKey>>> =>
    apiRequest<PaginatedData<ApiKey>>(
        `/admin/service-accounts/${serviceAccountId}/api-keys`,
    );

export const createApiKey = (
    serviceAccountId: string,
    payload: CreateApiKeyPayload,
): Promise<ApiResult<ApiKeyCreatedResponse>> =>
    apiRequest<ApiKeyCreatedResponse>(
        `/admin/service-accounts/${serviceAccountId}/api-keys`,
        {
            method: 'POST',
            body: JSON.stringify(payload),
        },
    );

export const rotateApiKey = (
    apiKeyId: string,
): Promise<ApiResult<RotateApiKeyResponse>> =>
    apiRequest<RotateApiKeyResponse>(`/admin/api-keys/${apiKeyId}/rotate`, {
        method: 'POST',
    });

export const revokeApiKey = (
    apiKeyId: string,
): Promise<ApiResult<RevokeApiKeyResponse>> =>
    apiRequest<RevokeApiKeyResponse>(`/admin/api-keys/${apiKeyId}`, {
        method: 'DELETE',
    });
