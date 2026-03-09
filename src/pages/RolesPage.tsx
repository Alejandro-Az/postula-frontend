import React, { useState, useEffect } from 'react';
import { Shield, Check, Plus, Edit, Trash2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Tooltip from '@/components/ui/Tooltip';
import {
    getRoles,
    getRole,
    createRole,
    updateRole,
    deleteRole,
    syncPermissions,
    type Role,
} from '@/lib/api/rolesApi';
import { getAllPermissions, type Permission } from '@/lib/api/permissionsApi';

const RolesPage: React.FC = () => {
    const [roles, setRoles] = useState<Role[]>([]);
    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // CRUD modal
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [roleName, setRoleName] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Permissions modal
    const [isPermModalOpen, setIsPermModalOpen] = useState(false);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
    const [isSyncingPerms, setIsSyncingPerms] = useState(false);

    const fetchRoles = async () => {
        setIsLoading(true);
        const result = await getRoles({ per_page: 100 });
        if (result.ok) {
            setRoles(result.data.data);
        } else {
            toast.error(result.error.message);
        }
        setIsLoading(false);
    };

    useEffect(() => {
        getRoles({ per_page: 100 }).then((result) => {
            if (result.ok) {
                setRoles(result.data.data);
            } else {
                toast.error(result.error.message);
            }
            setIsLoading(false);
        });
        getAllPermissions().then((res) => {
            if (res.ok) setAllPermissions(res.data.data);
        });
    }, []);

    // ── CRUD handlers ───────────────────────────────────────
    const handleCreateOpen = () => {
        setEditingRole(null);
        setRoleName('');
        setIsFormModalOpen(true);
    };

    const handleEditOpen = (role: Role) => {
        setEditingRole(role);
        setRoleName(role.name);
        setIsFormModalOpen(true);
    };

    const handleFormSubmit = async () => {
        if (!roleName.trim()) return;
        setIsSubmitting(true);

        if (editingRole) {
            const result = await updateRole(editingRole.id, { name: roleName.trim() });
            if (result.ok) {
                toast.success('Role updated');
                setIsFormModalOpen(false);
                fetchRoles();
            } else {
                toast.error(result.error.message);
            }
        } else {
            const result = await createRole({ name: roleName.trim() });
            if (result.ok) {
                toast.success('Role created');
                setIsFormModalOpen(false);
                fetchRoles();
            } else {
                toast.error(result.error.message);
            }
        }
        setIsSubmitting(false);
    };

    const handleDelete = async (role: Role) => {
        if (role.name === 'admin') {
            toast.error('Cannot delete the admin role.');
            return;
        }
        const result = await deleteRole(role.id);
        if (result.ok) {
            toast.success('Role deleted');
            fetchRoles();
        } else {
            toast.error(result.error.message);
        }
    };

    // ── Permissions handlers ────────────────────────────────
    const handleManagePermissions = async (role: Role) => {
        setSelectedRole(role);
        // Fetch role with permissions loaded
        const result = await getRole(role.id);
        if (result.ok && result.data.permissions) {
            setSelectedPermissions(result.data.permissions);
        } else {
            setSelectedPermissions([]);
        }
        setIsPermModalOpen(true);
    };

    const togglePermission = (permName: string) => {
        setSelectedPermissions((prev) =>
            prev.includes(permName) ? prev.filter((p) => p !== permName) : [...prev, permName],
        );
    };

    const handleSyncPermissions = async () => {
        if (!selectedRole) return;
        setIsSyncingPerms(true);
        const result = await syncPermissions(selectedRole.id, selectedPermissions);
        if (result.ok) {
            toast.success(`Permissions updated for ${selectedRole.name}`);
            setIsPermModalOpen(false);
            fetchRoles();
        } else {
            toast.error(result.error.message);
        }
        setIsSyncingPerms(false);
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 text-[#C9A84C] animate-spin" />
            </div>
        );
    }

    return (
        <div>
            <div className="mb-8 flex items-center justify-between">
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Roles Management</h1>
                <Button variant="gold" onClick={handleCreateOpen}>
                    <Plus size={20} className="mr-2" />
                    Create Role
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {roles.map((role) => (
                    <div
                        key={role.id}
                        className="glass-card group border-[#C9A84C]/20 p-6 hover:border-[#C9A84C]/40 hover:shadow-[0_0_24px_rgba(201,168,76,0.2)]"
                    >
                        <div className="mb-4 flex items-center justify-between">
                            <div className="rounded-lg bg-[#C9A84C]/20 p-3">
                                <Shield size={24} className="text-[#C9A84C]" />
                            </div>
                            <div className="flex gap-2">
                                <Tooltip content="Edit role">
                                    <button
                                        onClick={() => handleEditOpen(role)}
                                        className="text-[#C9A84C] hover:text-[#C9A84C]/80 cursor-pointer"
                                    >
                                        <Edit size={16} />
                                    </button>
                                </Tooltip>
                                {role.name !== 'admin' && (
                                    <Tooltip content="Delete role">
                                        <button
                                            onClick={() => handleDelete(role)}
                                            className="text-red-400 hover:text-red-500 cursor-pointer"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </Tooltip>
                                )}
                            </div>
                        </div>

                        <h3 className="mb-2 text-xl font-semibold text-[#F0EDE6]">{role.name}</h3>
                        <p className="mb-4 text-sm text-[#7A8394]">Guard: {role.guard_name}</p>

                        <Button
                            variant="outline-gold"
                            className="w-full"
                            onClick={() => handleManagePermissions(role)}
                        >
                            Manage Permissions
                        </Button>
                    </div>
                ))}
            </div>

            {/* Create / Edit Role Modal */}
            <Modal
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                title={editingRole ? 'Edit Role' : 'Create Role'}
                size="sm"
            >
                <div className="space-y-4">
                    <Input
                        label="Role Name"
                        value={roleName}
                        onChange={(e) => setRoleName(e.target.value)}
                        placeholder="e.g. manager"
                    />
                    <div className="flex justify-end space-x-3">
                        <Button variant="outline-gold" onClick={() => setIsFormModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="gold" onClick={handleFormSubmit} disabled={isSubmitting || !roleName.trim()}>
                            {isSubmitting ? 'Saving...' : editingRole ? 'Update' : 'Create'}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Permissions Modal */}
            <Modal
                isOpen={isPermModalOpen}
                onClose={() => setIsPermModalOpen(false)}
                title={`Permissions for ${selectedRole?.name}`}
                size="lg"
            >
                <div className="mb-4 text-sm text-[#7A8394]">
                    {selectedPermissions.length} of {allPermissions.length} permissions selected
                </div>

                <div className="grid gap-3 md:grid-cols-2 max-h-[400px] overflow-y-auto pr-2">
                    {allPermissions.map((perm) => {
                        const isChecked = selectedPermissions.includes(perm.name);
                        return (
                            <button
                                key={perm.id}
                                onClick={() => togglePermission(perm.name)}
                                className={`flex w-full items-center justify-between rounded-lg border p-3 transition-all cursor-pointer text-left ${isChecked
                                    ? 'border-[#1AAE7A]/50 bg-[#1AAE7A]/10'
                                    : 'border-[#C9A84C]/20 bg-transparent hover:border-[#C9A84C]/40'
                                    }`}
                            >
                                <span className="text-sm text-[#F0EDE6]">{perm.name}</span>
                                {isChecked && <Check size={18} className="text-[#1AAE7A] flex-shrink-0" />}
                            </button>
                        );
                    })}
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                    <Button variant="outline-gold" onClick={() => setIsPermModalOpen(false)}>
                        Cancel
                    </Button>
                    <Button variant="gold" onClick={handleSyncPermissions} disabled={isSyncingPerms}>
                        {isSyncingPerms ? 'Saving...' : 'Save Permissions'}
                    </Button>
                </div>
            </Modal>
        </div>
    );
};

export default RolesPage;
