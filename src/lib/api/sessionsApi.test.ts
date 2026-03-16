import { describe, expect, it, vi } from 'vitest';

import {
    getSessions,
    revokeAllSessions,
    revokeOtherSessions,
    revokeSession,
} from '@/lib/api/sessionsApi';

describe('sessionsApi', () => {
    it('getSessions follows the standard pagination contract', async () => {
        const mockResponse = {
            ok: true,
            data: {
                data: [
                    {
                        id: '01TESTSESSIONID00000000000001',
                        ip_address: '127.0.0.1',
                        user_agent: 'Vitest',
                        last_seen_at: '2026-03-16T12:00:00Z',
                        created_at: '2026-03-16T10:00:00Z',
                        expires_at: '2026-03-16T14:00:00Z',
                        revoked_at: null,
                        is_current: true,
                    },
                ],
                links: { first: '...', last: '...', prev: null, next: null },
                meta: {
                    current_page: 1,
                    per_page: 15,
                    total: 1,
                    last_page: 1,
                    from: 1,
                    to: 1,
                },
            },
        };

        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(mockResponse), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        const result = await getSessions({ page: 1 });

        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(Array.isArray(result.data.data)).toBe(true);
            expect(result.data.meta.total).toBe(1);
            expect(result.data.meta.last_page).toBe(1);
            expect(result.data.meta.from).toBe(1);
            expect(result.data.meta.to).toBe(1);
            expect(typeof result.data.data[0].id).toBe('string');
        }

        expect(fetchSpy).toHaveBeenCalledWith(
            expect.stringContaining('/auth/sessions?page=1'),
            expect.any(Object),
        );
    });

    it('revokeSession follows the success envelope', async () => {
        const mockResponse = {
            ok: true,
            data: {
                revoked: true,
                was_already_revoked: false,
            },
        };

        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(mockResponse), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        const result = await revokeSession('01TESTSESSIONID00000000000001');

        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.data.revoked).toBe(true);
        }
    });

    it('revokeOtherSessions follows the bulk success envelope', async () => {
        const mockResponse = {
            ok: true,
            data: {
                revoked_count: 5,
            },
        };

        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(mockResponse), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        const result = await revokeOtherSessions();

        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.data.revoked_count).toBe(5);
        }
    });

    it('revokeAllSessions follows the bulk success envelope', async () => {
        const mockResponse = {
            ok: true,
            data: {
                revoked_count: 10,
            },
        };

        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(mockResponse), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            }),
        );

        const result = await revokeAllSessions();

        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.data.revoked_count).toBe(10);
        }
    });

    it('handles 429 error and exposes retryAfter', async () => {
        const mockErrorResponse = {
            ok: false,
            error: {
                code: 'AUTH_TOO_MANY_REQUESTS',
                message: 'Too many requests.',
                details: null,
            },
        };

        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify(mockErrorResponse), {
                status: 429,
                headers: {
                    'Content-Type': 'application/json',
                    'Retry-After': '30',
                },
            }),
        );

        const result = await revokeOtherSessions();

        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.error.code).toBe('AUTH_TOO_MANY_REQUESTS');
            expect(result.retryAfter).toBe(30);
        }
    });
});
