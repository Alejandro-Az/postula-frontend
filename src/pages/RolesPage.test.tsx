import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import RolesPage from '@/pages/RolesPage';
import {
    deleteRole,
    getRoles,
    syncPermissions,
    updateRole,
} from '@/lib/api/rolesApi';
import { getPermissions } from '@/lib/api/permissionsApi';

const mockT = (key: string) => key;

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: mockT,
    }),
    Trans: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</>,
}));

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

vi.mock('@/lib/api/rolesApi', () => ({
    getRoles: vi.fn(),
    createRole: vi.fn(),
    deleteRole: vi.fn(),
    syncPermissions: vi.fn(),
    updateRole: vi.fn(),
}));

vi.mock('@/lib/api/permissionsApi', () => ({
    getPermissions: vi.fn(),
}));

const rolesResponse = {
    ok: true as const,
    data: {
        data: [
            {
                id: 'role_public_abc123',
                name: 'Admin',
                guard_name: 'api',
                permissions: ['users.read', 'users.write'],
            },
        ],
        links: {},
        meta: {
            current_page: 1,
            per_page: 15,
            total: 1,
            last_page: 1,
            from: 1,
            to: 1,
        },
    },
    error: null,
    retryAfter: null,
};

const permissionsResponse = {
    ok: true as const,
    data: {
        data: [
            {
                id: 'perm_users_read',
                name: 'users.read',
            },
        ],
        links: {},
        meta: {
            current_page: 1,
            per_page: 100,
            total: 1,
            last_page: 1,
            from: 1,
            to: 1,
        },
    },
    error: null,
    retryAfter: null,
};

describe('RolesPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getRoles).mockResolvedValue(rolesResponse);
        vi.mocked(getPermissions).mockResolvedValue(permissionsResponse);
        vi.mocked(deleteRole).mockResolvedValue({
            ok: true,
            data: { deleted: true, message: 'deleted' },
            error: null,
            retryAfter: null,
        });
        vi.mocked(updateRole).mockResolvedValue({
            ok: true,
            data: {
                id: 'role_public_abc123',
                name: 'Admin Updated',
                guard_name: 'api',
                permissions: [],
            },
            error: null,
            retryAfter: null,
        });
        vi.mocked(syncPermissions).mockResolvedValue({
            ok: true,
            data: {
                id: 'role_public_abc123',
                name: 'Admin',
                guard_name: 'api',
                permissions: ['users.read', 'users.write'],
            },
            error: null,
            retryAfter: null,
        });
        vi.spyOn(window, 'confirm').mockReturnValue(true);
    });

    it('deletes a role using its string id', async () => {
        render(<RolesPage />);

        await screen.findByText('Admin');

        fireEvent.click(screen.getByLabelText('roles.tooltips.deleteRole'));

        await waitFor(() => {
            expect(deleteRole).toHaveBeenCalledWith('role_public_abc123');
        });
    });

    it('edits a role using its string id', async () => {
        render(<RolesPage />);

        await screen.findByText('Admin');

        fireEvent.click(screen.getByLabelText('roles.tooltips.editRole'));

        const roleNameInput = await screen.findByDisplayValue('Admin');
        fireEvent.change(roleNameInput, { target: { value: 'Admin Updated' } });

        fireEvent.click(screen.getByRole('button', { name: 'roles.form.updateRole' }));

        await waitFor(() => {
            expect(updateRole).toHaveBeenCalledWith('role_public_abc123', {
                name: 'Admin Updated',
            });
        });
    });

    it('syncs permissions using a string role id', async () => {
        render(<RolesPage />);

        await screen.findByText('Admin');

        fireEvent.click(screen.getByLabelText('roles.tooltips.managePermissions'));
        fireEvent.click(await screen.findByRole('button', { name: 'roles.permissions.syncPermissions' }));

        await waitFor(() => {
            expect(syncPermissions).toHaveBeenCalledWith(
                'role_public_abc123',
                expect.any(Array),
            );
        });
    });
});
