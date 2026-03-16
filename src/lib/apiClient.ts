// src/lib/apiClient.ts

/**
 * API client aligned with Kaan Core contracts.
 *
 * Success envelope:
 *   { ok: true, data: ... }
 *
 * Error envelope:
 *   { ok: false, error: { code, message, details } }
 *
 * Security policy:
 *   any 401 => clearAllAuthState() (auth + capabilities) + redirect to /login
 */

import useAuthStore from '@/lib/store/authStore';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
import type {
    ApiError,
    ApiErrorEnvelope,
    ApiResult,
    ApiSuccessEnvelope,
} from '@/lib/types/api';

export type {
    ApiError,
    ApiErrorDetails,
    ApiErrorEnvelope,
    ApiResult,
    ApiSuccessEnvelope,
    PaginatedData,
    PaginatedLinks,
    PaginatedMeta,
} from '@/lib/types/api';

const RAW_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ??
    import.meta.env.VITE_API_URL ??
    '';

const BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

function buildUrl(endpoint: string): string {
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${BASE_URL}${normalizedEndpoint}`;
}

function isBrowser(): boolean {
    return typeof window !== 'undefined';
}

function isFormDataBody(body: BodyInit | null | undefined): body is FormData {
    return typeof FormData !== 'undefined' && body instanceof FormData;
}

function readRetryAfter(response: Response): number | null {
    const raw = response.headers.get('Retry-After');
    if (!raw) return null;

    const seconds = Number.parseInt(raw, 10);
    return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

function isEnvelope(value: unknown): value is ApiSuccessEnvelope<unknown> | ApiErrorEnvelope {
    return typeof value === 'object' && value !== null && 'ok' in value;
}

async function parseResponseBody(response: Response): Promise<unknown> {
    if (response.status === 204) {
        return null;
    }

    const contentType = response.headers.get('Content-Type') ?? '';
    const isJson = contentType.includes('application/json');

    if (isJson) {
        return response.json().catch(() => null);
    }

    return response.text().catch(() => null);
}

function getDefaultError(body: unknown): ApiError {
    if (typeof body === 'object' && body !== null && 'message' in body) {
        const maybeMessage = body.message;
        if (typeof maybeMessage === 'string' && maybeMessage.trim().length > 0) {
            return {
                code: 'SERVER_ERROR',
                message: maybeMessage,
                details: null,
            };
        }
    }

    return {
        code: 'SERVER_ERROR',
        message: 'Unexpected server error.',
        details: null,
    };
}

function normalizeApiError(value: unknown): ApiError {
    if (typeof value !== 'object' || value === null) {
        return getDefaultError(null);
    }

    const maybeCode = 'code' in value ? value.code : null;
    const maybeMessage = 'message' in value ? value.message : null;
    const maybeDetails = 'details' in value ? value.details : null;

    const details =
        maybeDetails === null ||
        (typeof maybeDetails === 'object' && !Array.isArray(maybeDetails))
            ? (maybeDetails as ApiError['details'])
            : null;

    return {
        code:
            typeof maybeCode === 'string' && maybeCode.trim().length > 0
                ? maybeCode
                : 'SERVER_ERROR',
        message:
            typeof maybeMessage === 'string' && maybeMessage.trim().length > 0
                ? maybeMessage
                : 'Unexpected server error.',
        details,
    };
}

function shouldRedirectToLogin(): boolean {
    if (!isBrowser()) return false;

    const publicAuthRoutes = new Set([
        '/login',
        '/register',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
    ]);

    return !publicAuthRoutes.has(window.location.pathname);
}

export function buildQueryString(
    params: Record<string, string | number | boolean | null | undefined>,
): string {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') {
            return;
        }

        if (typeof value === 'boolean') {
            searchParams.set(key, value ? '1' : '0');
            return;
        }

        searchParams.set(key, String(value));
    });

    const query = searchParams.toString();
    return query ? `?${query}` : '';
}

const pendingRequests = new Map<string, Promise<ApiResult<unknown>>>();

export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {},
): Promise<ApiResult<T>> {
    const method = options.method?.toUpperCase() || 'GET';
    const isGet = method === 'GET';
    const cacheKey = isGet ? buildUrl(endpoint) : null;

    if (cacheKey && pendingRequests.has(cacheKey)) {
        return pendingRequests.get(cacheKey)! as Promise<ApiResult<T>>;
    }

    const executeRequest = async (): Promise<ApiResult<T>> => {
        const token = useAuthStore.getState().token;
        const body = options.body;

        const headers = new Headers(options.headers ?? {});
        headers.set('Accept', 'application/json');

        if (!isFormDataBody(body) && !headers.has('Content-Type')) {
            headers.set('Content-Type', 'application/json');
        }

        if (token && !headers.has('Authorization')) {
            headers.set('Authorization', `Bearer ${token}`);
        }

        let response: Response;

        try {
            response = await fetch(buildUrl(endpoint), {
                ...options,
                headers,
            });
        } catch {
            return {
                ok: false,
                data: null,
                error: {
                    code: 'NETWORK_ERROR',
                    message: 'Could not connect to the server.',
                    details: null,
                },
                retryAfter: null,
            };
        }

        const parsedBody = await parseResponseBody(response);

        if (response.status === 401) {
            const apiError: ApiError =
                isEnvelope(parsedBody) && parsedBody.ok === false
                    ? normalizeApiError(parsedBody.error)
                    : {
                        code: 'AUTH_UNAUTHENTICATED',
                        message: 'Unauthenticated.',
                        details: null,
                    };

            clearAllAuthState();

            if (shouldRedirectToLogin()) {
                window.location.href = '/login';
            }

            return {
                ok: false,
                data: null,
                error: apiError,
                retryAfter: null,
                etag: response.headers.get('ETag'),
            };
        }

        if (!response.ok || (isEnvelope(parsedBody) && parsedBody.ok === false)) {
            const retryAfter = response.status === 429 ? readRetryAfter(response) : null;

            const apiError: ApiError =
                isEnvelope(parsedBody) && parsedBody.ok === false
                    ? normalizeApiError(parsedBody.error)
                    : getDefaultError(parsedBody);

            return {
                ok: false,
                data: null,
                error: apiError,
                retryAfter,
                etag: response.headers.get('ETag'),
            };
        }

        if (response.status === 204) {
            return {
                ok: true,
                data: null as unknown as T,
                error: null,
                retryAfter: null,
                etag: response.headers.get('ETag'),
            };
        }

        let data: T;

        if (isEnvelope(parsedBody)) {
            if (parsedBody.ok) {
                data = parsedBody.data as T;
            } else {
                // This should ideally be caught by the earlier !response.ok check,
                // but for type safety if we get here:
                data = null as unknown as T;
            }
        } else {
            data = parsedBody as T;
        }

        return {
            ok: true,
            data,
            error: null,
            retryAfter: null,
            etag: response.headers.get('ETag'),
        };
    };

    const promise = executeRequest();

    if (cacheKey) {
        pendingRequests.set(cacheKey, promise);
        promise.finally(() => {
            if (pendingRequests.get(cacheKey) === promise) {
                pendingRequests.delete(cacheKey);
            }
        });
    }

    return promise;
}
