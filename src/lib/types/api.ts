// src/lib/types/api.ts

export type ApiErrorDetails = Record<string, string[]> | null;

export interface ApiError {
    code: string;
    message: string;
    details: ApiErrorDetails;
}

export interface ApiSuccessEnvelope<T> {
    ok: true;
    data: T;
}

export interface ApiErrorEnvelope {
    ok: false;
    error: ApiError;
}

export interface ApiSuccessResult<T> {
    ok: true;
    data: T;
    error: null;
    retryAfter: null;
    etag?: string | null;
}

export interface ApiErrorResult {
    ok: false;
    data: null;
    error: ApiError;
    retryAfter: number | null;
    etag?: string | null;
}

export type ApiResult<T> = ApiSuccessResult<T> | ApiErrorResult;

export interface PaginatedLinks {
    first?: string | null;
    last?: string | null;
    prev?: string | null;
    next?: string | null;
    [key: string]: unknown;
}

export interface PaginatedMeta {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number | null;
    to: number | null;
    [key: string]: unknown;
}

export interface PaginatedData<T> {
    data: T[];
    links: PaginatedLinks | Record<string, unknown>;
    meta: PaginatedMeta;
}
