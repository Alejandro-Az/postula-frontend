// src/lib/api/healthApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult } from '@/lib/types/api';

export interface HealthResponse {
    app: string;
    version: string;
    db: boolean;
    policy_center_enabled: boolean;
    policy_center_degraded: boolean;
    service_accounts_enabled?: boolean;
    time: string;
}

export const getHealth = (): Promise<ApiResult<HealthResponse>> =>
    apiRequest<HealthResponse>('/health');
