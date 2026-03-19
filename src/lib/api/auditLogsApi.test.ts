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

    it('sends "user_id" query param when filtering by user', async () => {
        await getAuditLogs({ user_id: 'usr_abc123', action: 'login' });

        expect(apiRequest).toHaveBeenCalledWith(
            expect.stringContaining('user_id=usr_abc123'),
        );
    });

    it('builds URL without user_id param when not provided', async () => {
        await getAuditLogs({ action: 'logout' });

        const calledUrl = vi.mocked(apiRequest).mock.calls[0][0] as string;
        expect(calledUrl).not.toContain('user_id=');
        expect(calledUrl).toContain('action=logout');
    });
});
