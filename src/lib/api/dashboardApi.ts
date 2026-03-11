// src/lib/api/dashboardApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult } from '@/lib/types/api';
import type { User } from '@/lib/store/authStore';

export interface AuditLogItem {
    id: string;
    action: string;
    model_type: string | null;
    model_id: string | null;
    user_id: string | null;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
    user?: User | null;
}

export interface LoginAttemptItem {
    id: string;
    login: string;
    ip_address: string;
    user_agent: string;
    status: 'success' | 'failed';
    created_at: string;
}

export interface DashboardSummaryResponse {
    metrics: {
        users?: {
            total: number;
            active: number;
            suspended: number;
        };
        roles?: number;
        active_sessions?: number;
        failed_logins_24h?: number;
    };
    recent_activity: {
        login_attempts?: LoginAttemptItem[];
        audit_logs?: AuditLogItem[];
    };
}

export const getDashboardSummary = (): Promise<ApiResult<DashboardSummaryResponse>> =>
    apiRequest<DashboardSummaryResponse>('/admin/dashboard/summary');
