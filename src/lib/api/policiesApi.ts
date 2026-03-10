// src/lib/api/policiesApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult } from '@/lib/types/api';

export type PolicyValue = string | number | boolean | string[] | number[] | boolean[] | null;

export interface PolicyMeta {
    group: string;
    type: 'string' | 'integer' | 'boolean' | 'array' | string;
    editable: boolean;
    sensitive: boolean;
    source: 'default' | 'db' | 'env' | string;
    description: string;
    rules: string[] | string | null;
    is_set: boolean;
    redacted: boolean;
}

export interface PolicyItem {
    key: string;
    value: PolicyValue;
    meta: PolicyMeta;
}

export interface PoliciesListResponse {
    policy_version: number;
    degraded: boolean;
    groups: Record<string, PolicyItem[]>;
}

export interface PolicyDetailResponse {
    policy_version: number;
    policy: PolicyItem;
}

export interface PoliciesUpdatePayload {
    policies: Record<string, PolicyValue>;
}

export interface PoliciesUpdateResponse {
    policy_version: number;
    degraded: boolean;
    items: PolicyItem[];
}

export const getPolicies = (): Promise<ApiResult<PoliciesListResponse>> =>
    apiRequest<PoliciesListResponse>('/admin/policies');

export const getPolicy = (key: string): Promise<ApiResult<PolicyDetailResponse>> =>
    apiRequest<PolicyDetailResponse>(`/admin/policies/${encodeURIComponent(key)}`);

export const updatePolicies = (
    updates: Record<string, PolicyValue>,
    etag?: string | null,
): Promise<ApiResult<PoliciesUpdateResponse>> =>
    apiRequest<PoliciesUpdateResponse>('/admin/policies', {
        method: 'PATCH',
        headers: etag ? { 'If-Match': etag } : undefined,
        body: JSON.stringify({
            policies: updates,
        } satisfies PoliciesUpdatePayload),
    });
