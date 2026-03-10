// src/lib/api/usersApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/types/api';

export type UserStatus = 'active' | 'pending' | 'suspended';

export interface User {
    id: string;
    name: string;
    email: string;
    username?: string | null;
    status: UserStatus | string;
    email_verified_at?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
    roles: string[];
}

export interface GetUsersParams {
    page?: number;
    per_page?: number;
    q?: string;
    status?: UserStatus | '';
}

export interface CreateUserPayload {
    name: string;
    email: string;
    username?: string | null;
    status?: UserStatus;
    password: string;
    password_confirmation: string;
    roles?: string[];
}

export interface UpdateUserPayload {
    name?: string;
    email?: string;
    username?: string | null;
    status?: UserStatus;
    password?: string;
    password_confirmation?: string;
    roles?: string[];
}

export interface DeleteUserResponse {
    message?: string;
    deleted?: boolean;
}

export const getUsers = (
    params: GetUsersParams = {},
): Promise<ApiResult<PaginatedData<User>>> =>
    apiRequest<PaginatedData<User>>(
        `/admin/users${buildQueryString({
            page: params.page,
            per_page: params.per_page,
            q: params.q,
            status: params.status,
        })}`,
    );

export const getUser = (id: string): Promise<ApiResult<User>> =>
    apiRequest<User>(`/admin/users/${id}`);

export const createUser = (
    payload: CreateUserPayload,
): Promise<ApiResult<User>> =>
    apiRequest<User>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(payload),
    });

export const updateUser = (
    id: string,
    payload: UpdateUserPayload,
): Promise<ApiResult<User>> =>
    apiRequest<User>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
    });

export const deleteUser = (
    id: string,
): Promise<ApiResult<DeleteUserResponse>> =>
    apiRequest<DeleteUserResponse>(`/admin/users/${id}`, {
        method: 'DELETE',
    });
