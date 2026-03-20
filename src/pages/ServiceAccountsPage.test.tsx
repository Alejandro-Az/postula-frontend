import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import ServiceAccountsPage from '@/pages/ServiceAccountsPage';
import {
    getServiceAccounts,
    getApiKeys,
    rotateApiKey,
} from '@/lib/api/serviceAccountsApi';
import useAuthStore from '@/lib/store/authStore';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/lib/api/serviceAccountsApi', () => ({
    getServiceAccounts: vi.fn(),
    getApiKeys: vi.fn(),
    createServiceAccount: vi.fn(),
    updateServiceAccount: vi.fn(),
    createApiKey: vi.fn(),
    rotateApiKey: vi.fn(),
    revokeApiKey: vi.fn(),
}));

const mockAccount = {
    id: 'sa-001',
    name: 'ci-pipeline',
    status: 'active' as const,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
};

const mockKey = {
    id: 'key-001',
    service_account_id: 'sa-001',
    name: 'prod-key',
    key_prefix: 'kaan_',
    last_used_at: null,
    expires_at: null,
    revoked_at: null,
    created_at: '2026-01-01T00:00:00Z',
};

const accountsResponse = {
    ok: true as const,
    data: {
        data: [mockAccount],
        links: {},
        meta: { current_page: 1, per_page: 15, total: 1, last_page: 1, from: 1, to: 1 },
    },
    error: null,
    retryAfter: null,
};

const keysResponse = {
    ok: true as const,
    data: { data: [mockKey], links: {}, meta: { current_page: 1, per_page: 50, total: 1, last_page: 1, from: 1, to: 1 } },
    error: null,
    retryAfter: null,
};

describe('ServiceAccountsPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getServiceAccounts).mockResolvedValue(accountsResponse);
        vi.mocked(getApiKeys).mockResolvedValue(keysResponse);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('manage-keys button permission gate', () => {
        it('is disabled and shows no-permission tooltip when admin.api_keys.manage is absent', async () => {
            useAuthStore.setState({
                hasHydrated: true,
                token: 'tok',
                expiresAt: Date.now() + 60_000,
                user: { id: 'u1', name: 'User', email: 'u@e.com' },
                permissions: ['admin.service_accounts.manage'],
                roles: [],
            });

            render(<ServiceAccountsPage />);
            await screen.findByText('ci-pipeline');

            const btn = screen.getByLabelText('serviceAccounts.tooltips.noKeysPermission');
            expect(btn).toBeDisabled();
        });

        it('is enabled when admin.api_keys.manage is present', async () => {
            useAuthStore.setState({
                hasHydrated: true,
                token: 'tok',
                expiresAt: Date.now() + 60_000,
                user: { id: 'u1', name: 'User', email: 'u@e.com' },
                permissions: ['admin.service_accounts.manage', 'admin.api_keys.manage'],
                roles: [],
            });

            render(<ServiceAccountsPage />);
            await screen.findByText('ci-pipeline');

            const btn = screen.getByLabelText('serviceAccounts.tooltips.manageKeys');
            expect(btn).not.toBeDisabled();
        });
    });

    describe('key reveal modal acknowledgment gate', () => {
        it('Done button is disabled until the acknowledgment checkbox is checked', async () => {
            useAuthStore.setState({
                hasHydrated: true,
                token: 'tok',
                expiresAt: Date.now() + 60_000,
                user: { id: 'u1', name: 'User', email: 'u@e.com' },
                permissions: ['admin.service_accounts.manage', 'admin.api_keys.manage'],
                roles: [],
            });

            vi.mocked(rotateApiKey).mockResolvedValue({
                ok: true,
                data: { plain_key: 'kaan_supersecret', api_key: { ...mockKey, name: 'prod-key' } },
                error: null,
                retryAfter: null,
            });
            vi.spyOn(window, 'confirm').mockReturnValue(true);

            render(<ServiceAccountsPage />);
            await screen.findByText('ci-pipeline');

            // Open keys modal
            fireEvent.click(screen.getByLabelText('serviceAccounts.tooltips.manageKeys'));
            await screen.findByText('prod-key');

            // Rotate to trigger reveal modal
            fireEvent.click(screen.getByLabelText('serviceAccounts.tooltips.rotateKey'));

            const doneBtn = await screen.findByRole('button', {
                name: 'serviceAccounts.reveal.done',
            });
            expect(doneBtn).toBeDisabled();

            // Check the acknowledgment checkbox
            const checkbox = screen.getByRole('checkbox');
            fireEvent.click(checkbox);

            expect(doneBtn).not.toBeDisabled();
        });
    });

    describe('rotate key reloads keys list', () => {
        it('calls getApiKeys again after a successful rotate', async () => {
            useAuthStore.setState({
                hasHydrated: true,
                token: 'tok',
                expiresAt: Date.now() + 60_000,
                user: { id: 'u1', name: 'User', email: 'u@e.com' },
                permissions: ['admin.service_accounts.manage', 'admin.api_keys.manage'],
                roles: [],
            });

            vi.mocked(rotateApiKey).mockResolvedValue({
                ok: true,
                data: { plain_key: 'kaan_newsecret', api_key: { ...mockKey, name: 'prod-key' } },
                error: null,
                retryAfter: null,
            });
            vi.spyOn(window, 'confirm').mockReturnValue(true);

            render(<ServiceAccountsPage />);
            await screen.findByText('ci-pipeline');

            fireEvent.click(screen.getByLabelText('serviceAccounts.tooltips.manageKeys'));
            await screen.findByText('prod-key');

            const callsBefore = vi.mocked(getApiKeys).mock.calls.length;

            fireEvent.click(screen.getByLabelText('serviceAccounts.tooltips.rotateKey'));

            await waitFor(() => {
                expect(vi.mocked(getApiKeys).mock.calls.length).toBeGreaterThan(callsBefore);
            });
        });
    });
});
