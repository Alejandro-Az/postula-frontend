// src/lib/api/authApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult } from '@/lib/apiClient';
import type { User } from '@/lib/store/authStore';

// ── Response types ─────────────────────────────────────────────────

export interface LoginResponse {
    token_type: string;
    access_token: string;
    expires_in: number;
    user: {
        id: string;
        name: string;
        email: string;
        username: string;
    };
}

export interface MeResponse {
    id: string;
    name: string;
    email: string;
    username: string;
    roles: string[];
    permissions: string[];
}

export interface RefreshResponse {
    token_type: string;
    access_token: string;
    expires_in: number;
}

export interface RegisterResponse {
    user: User;
    access_token?: string;
    token_type?: string;
    expires_in?: number;
}

// ── API calls ──────────────────────────────────────────────────────

export const login = (loginValue: string, password: string): Promise<ApiResult<LoginResponse>> =>
    apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ login: loginValue, password }),
    });

export const getMe = (): Promise<ApiResult<MeResponse>> =>
    apiRequest<MeResponse>('/auth/me');

export const logout = (): Promise<ApiResult<{ message: string }>> =>
    apiRequest<{ message: string }>('/auth/logout', { method: 'POST' });

export const refresh = (): Promise<ApiResult<RefreshResponse>> =>
    apiRequest<RefreshResponse>('/auth/refresh', { method: 'POST' });

export const register = (data: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    profile?: { phone?: string; company?: string };
}): Promise<ApiResult<RegisterResponse>> =>
    apiRequest<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
    });

export const forgotPassword = (email: string): Promise<ApiResult<{ message: string }>> =>
    apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
    });

export const resetPassword = (data: {
    email: string;
    token: string;
    password: string;
    password_confirmation: string;
}): Promise<ApiResult<{ message: string }>> =>
    apiRequest<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(data),
    });

export const getVerificationStatus = (): Promise<ApiResult<{ verified: boolean; message: string }>> =>
    apiRequest<{ verified: boolean; message: string }>('/auth/email/verification-status');

export const resendVerification = (): Promise<ApiResult<{ message: string }>> =>
    apiRequest<{ message: string }>('/auth/email/verification-notification', { method: 'POST' });

export const updateProfile = (data: {
    name?: string;
    email?: string;
}): Promise<ApiResult<MeResponse>> =>
    apiRequest<MeResponse>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(data),
    });
