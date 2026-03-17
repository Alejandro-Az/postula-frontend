import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    deleteRole,
    getRole,
    syncPermissions,
    updateRole,
    updateRolePut,
} from '@/lib/api/rolesApi';
import { apiRequest } from '@/lib/apiClient';

vi.mock('@/lib/apiClient', () => ({
    apiRequest: vi.fn(),
    buildQueryString: vi.fn(() => ''),
}));

describe('rolesApi', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(apiRequest).mockResolvedValue({
            ok: true,
            data: null,
            error: null,
            retryAfter: null,
        });
    });

    it('builds getRole URL with a string id', async () => {
        await getRole('role_public_abc123');

        expect(apiRequest).toHaveBeenCalledWith('/admin/roles/role_public_abc123');
    });

    it('builds updateRole URL with a string id', async () => {
        await updateRole('role_public_abc123', { name: 'Admin' });

        expect(apiRequest).toHaveBeenCalledWith('/admin/roles/role_public_abc123', {
            method: 'PATCH',
            body: JSON.stringify({ name: 'Admin' }),
        });
    });

    it('builds deleteRole URL with a string id', async () => {
        await deleteRole('role_public_abc123');

        expect(apiRequest).toHaveBeenCalledWith('/admin/roles/role_public_abc123', {
            method: 'DELETE',
        });
    });

    it('builds syncPermissions URL with a string id', async () => {
        await syncPermissions('role_public_abc123', ['users.read', 'users.write']);

        expect(apiRequest).toHaveBeenCalledWith('/admin/roles/role_public_abc123/permissions', {
            method: 'PUT',
            body: JSON.stringify({
                permissions: ['users.read', 'users.write'],
            }),
        });
    });

    it('builds updateRolePut URL with a string id', async () => {
        const payload = { name: 'Super Admin', permissions: ['*'] };
        await updateRolePut('role_public_abc123', payload);

        expect(apiRequest).toHaveBeenCalledWith('/admin/roles/role_public_abc123', {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    });
});
