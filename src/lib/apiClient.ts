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
 * Token refresh:
 *   On 401 AUTH_TOKEN_EXPIRED — attempt POST /auth/refresh once (serialized:
 *   concurrent requests share a single refresh promise). On success, retry the
 *   original request with the new token. On failure → clearAllAuthState() + /login.
 *
 * All other 401s → clearAllAuthState() + /login immediately.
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

// ── Token Refresh ──────────────────────────────────────────────────────────────
//
// At most one refresh call is in-flight at any time. All concurrent requests
// that hit AUTH_TOKEN_EXPIRED share the same promise — only one POST /auth/refresh
// is issued. The promise is cleared after settlement so the next expiry cycle
// can start fresh.

let activeRefresh: Promise<boolean> | null = null;

interface RefreshResponseData {
    access_token: string;
    expires_in: number;
}

async function performRefresh(): Promise<boolean> {
    const token = useAuthStore.getState().token;
    if (!token) return false;

    try {
        const response = await fetch(buildUrl('/auth/refresh'), {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
        });

        if (!response.ok) return false;

        const body = await response.json().catch(() => null) as unknown;

        if (!isEnvelope(body) || !body.ok) return false;

        const data = (body as ApiSuccessEnvelope<RefreshResponseData>).data;

        if (typeof data?.access_token !== 'string' || !data.access_token) return false;

        const expiresIn = Number.isFinite(data.expires_in) ? data.expires_in : 3600;
        useAuthStore.getState().updateToken(data.access_token, expiresIn);
        return true;
    } catch {
        return false;
    }
}

function attemptRefresh(): Promise<boolean> {
    if (activeRefresh) return activeRefresh;

    activeRefresh = performRefresh().finally(() => {
        activeRefresh = null;
    });

    return activeRefresh;
}

// ── Core request execution ─────────────────────────────────────────────────────
//
// isRetry=true means this is a post-refresh retry — do not attempt refresh again
// to prevent infinite loops.

async function executeApiRequest<T>(
    endpoint: string,
    options: RequestInit,
    isRetry: boolean,
): Promise<ApiResult<T>> {
    const token = useAuthStore.getState().token;
    const body = options.body;

    const headers = new Headers(options.headers ?? {});
    headers.set('Accept', 'application/json');

    if (!isFormDataBody(body) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    if (token && (isRetry || !headers.has('Authorization'))) {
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

        // Intercept only AUTH_TOKEN_EXPIRED and only on the first attempt.
        // All other 401 codes (AUTH_TOKEN_REVOKED, AUTH_SESSION_EXPIRED, etc.)
        // go straight to clearAllAuthState + redirect.
        if (!isRetry && apiError.code === 'AUTH_TOKEN_EXPIRED') {
            const refreshed = await attemptRefresh();

            if (refreshed) {
                // Re-execute with the new token now in the store.
                return executeApiRequest<T>(endpoint, options, true);
            }
        }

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
            // Caught by the !response.ok guard above; here for type completeness.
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
}

// ── Public API ─────────────────────────────────────────────────────────────────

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

    const promise = executeApiRequest<T>(endpoint, options, false);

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
