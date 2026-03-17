import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAuditLogs } from '@/lib/api/auditLogsApi';
import { apiRequest } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
    apiRequest: vi.fn(),
    buildQueryString: vi.fn((params: Record<string, unknown>) => {
        const entries = Object.entries(params).filter(([, v]) => v !== undefined);
        if (entries.length === 0) return '';
        return '?' + entries.map(([k, v]) => `${k}=${v}`).join('&');
    }),
}));

describe('auditLogsApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(apiRequest).mockResolvedValue({
            ok: true,
            data: null,
            error: null,
            retryAfter: null,
        });
    });

    it('sends "user" query param (not "user_id") when filtering by user', async () => {
        await getAuditLogs({ user: 'usr_abc123', action: 'login' });

        expect(apiRequest).toHaveBeenCalledWith(
            expect.stringContaining('user=usr_abc123'),
        );
        expect(apiRequest).toHaveBeenCalledWith(
            expect.not.stringContaining('user_id'),
        );
    });

    it('builds URL without user param when not provided', async () => {
        await getAuditLogs({ action: 'logout' });

        const calledUrl = vi.mocked(apiRequest).mock.calls[0][0] as string;
        expect(calledUrl).not.toContain('user=');
        expect(calledUrl).toContain('action=logout');
    });
});
