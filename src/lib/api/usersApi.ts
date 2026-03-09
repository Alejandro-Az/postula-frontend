// src/lib/api/usersApi.ts

import { apiRequest } from '@/lib/apiClient';
import type { ApiResult, PaginatedData } from '@/lib/apiClient';

// ── Types (aligned with UserResource) ──────────────────────────────

export interface User {
    id: string;          // ULID
    name: string;
    email: string;
    username: string;
    status: 'active' | 'suspended';
    timezone: string | null;
    locale: string | null;
    meta: Record<string, unknown> | null;
    role: string | null;
    roles: string[];
    created_at: string;
    updated_at: string;
}

export interface CreateUserData {
    name: string;
    email: string;
    password: string;
    username?: string;
    role?: string;
    status?: string;
}

export interface UpdateUserData {
    name?: string;
    email?: string;
    username?: string;
    role?: string;
    status?: string;
    password?: string;
}

export interface UsersFilters {
    q?: string;
    status?: string;
    page?: number;
    per_page?: number;
}

// ── API calls ──────────────────────────────────────────────────────

export const getUsers = (filters: UsersFilters = {}): Promise<ApiResult<PaginatedData<User>>> => {
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.status) params.set('status', filters.status);
    if (filters.page) params.set('page', String(filters.page));
    if (filters.per_page) params.set('per_page', String(filters.per_page));
    const qs = params.toString();
    return apiRequest<PaginatedData<User>>(`/admin/users${qs ? `?${qs}` : ''}`);
};

export const getUser = (id: string): Promise<ApiResult<User>> =>
    apiRequest<User>(`/admin/users/${id}`);

export const createUser = (data: CreateUserData): Promise<ApiResult<User>> =>
    apiRequest<User>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(data),
    });

export const updateUser = (id: string, data: UpdateUserData): Promise<ApiResult<User>> =>
    apiRequest<User>(`/admin/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
    });

export const deleteUser = (id: string): Promise<ApiResult<{ message: string }>> =>
    apiRequest<{ message: string }>(`/admin/users/${id}`, {
        method: 'DELETE',
    });
