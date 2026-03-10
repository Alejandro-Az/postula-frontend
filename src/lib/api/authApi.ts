// src/lib/api/authApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult } from '@/lib/types/api';
import type { User } from '@/lib/store/authStore';

export interface AuthUserSummary {
    id: string;
    name: string;
    email: string;
    username?: string | null;
    status?: string | null;
}

export interface LoginResponse {
    token_type: string;
    access_token: string;
    expires_in: number;
    user: AuthUserSummary;
}

export interface RefreshResponse {
    token_type: string;
    access_token: string;
    expires_in: number;
}

export interface MeResponse {
    id: string;
    name: string;
    email: string;
    username: string | null;
    roles: string[];
    permissions: string[];
}

export interface RegisterPayload {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    profile?: {
        phone?: string;
        company?: string;
    };
}

export interface RegisterResponse {
    user: Pick<User, 'id' | 'name' | 'email' | 'status'>;
    requires_email_verification: boolean;
    token_type?: string;
    access_token?: string;
    expires_in?: number;
}

export interface ForgotPasswordPayload {
    email: string;
}

export interface ResetPasswordPayload {
    email: string;
    token: string;
    password: string;
    password_confirmation: string;
}

export interface MessageResponse {
    message: string;
}

export interface VerificationStatusResponse {
    verified: boolean;
    message?: string;
}

export const login = (
    loginValue: string,
    password: string,
): Promise<ApiResult<LoginResponse>> =>
    apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
            login: loginValue,
            password,
        }),
    });

export const getMe = (): Promise<ApiResult<MeResponse>> =>
    apiRequest<MeResponse>('/auth/me');

export const logout = (): Promise<ApiResult<MessageResponse>> =>
    apiRequest<MessageResponse>('/auth/logout', {
        method: 'POST',
    });

export const refresh = (): Promise<ApiResult<RefreshResponse>> =>
    apiRequest<RefreshResponse>('/auth/refresh', {
        method: 'POST',
    });

export const register = (
    payload: RegisterPayload,
): Promise<ApiResult<RegisterResponse>> =>
    apiRequest<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const forgotPassword = (
    email: string,
): Promise<ApiResult<MessageResponse>> =>
    apiRequest<MessageResponse>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email } satisfies ForgotPasswordPayload),
    });

export const resetPassword = (
    payload: ResetPasswordPayload,
): Promise<ApiResult<MessageResponse>> =>
    apiRequest<MessageResponse>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const getVerificationStatus = (): Promise<ApiResult<VerificationStatusResponse>> =>
    apiRequest<VerificationStatusResponse>('/auth/email/verification-status');

export const resendVerification = (): Promise<ApiResult<MessageResponse>> =>
    apiRequest<MessageResponse>('/auth/email/verification-notification', {
        method: 'POST',
    });

export const updateProfile = (data: {
    name?: string;
    email?: string;
}): Promise<ApiResult<MeResponse>> =>
    apiRequest<MeResponse>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(data),
    });

