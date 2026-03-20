// src/pages/RolesPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation, Trans } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ChevronLeft,
    ChevronRight,
    Edit,
    KeyRound,
    Loader2,
    Plus,
    Search,
    ShieldAlert,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';

import {
    createRole,
    deleteRole,
    getRoles,
    syncPermissions,
    updateRole,
    type CreateRolePayload,
    type Role,
    type UpdateRolePayload,
} from '@/lib/api/rolesApi';
import {
    getPermissions,
    type Permission,
} from '@/lib/api/permissionsApi';

function makeRoleSchema(t: (key: string) => string) {
    return z.object({
        name: z.string().min(2, t('roles.validation.nameMin')),
    });
}

type RoleFormValues = z.infer<ReturnType<typeof makeRoleSchema>>;

function getRolePermissionNames(role: Role): string[] {
    return Array.isArray(role.permissions) ? role.permissions : [];
}

function mapValidationErrorsToRoleForm(
    details: Record<string, string[]> | null,
    setError: ReturnType<typeof useForm<RoleFormValues>>['setError'],
) {
    if (!details) return;

    if (details.name?.[0]) {
        setError('name', { message: details.name[0] });
    }
}

const RolesPage: React.FC = () => {
    const { t } = useTranslation();
    const [roles, setRoles] = useState<Role[]>([]);
    const [permissionsCatalog, setPermissionsCatalog] = useState<Permission[]>([]);

    const [isLoadingRoles, setIsLoadingRoles] = useState(true);
    const [isLoadingPermissionsCatalog, setIsLoadingPermissionsCatalog] = useState(false);
    const [isSubmittingRole, setIsSubmittingRole] = useState(false);
    const [isSubmittingPermissions, setIsSubmittingPermissions] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRoles, setTotalRoles] = useState(0);
    const perPage = 15;

    const [searchQuery, setSearchQuery] = useState('');
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);

    const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
    const [permissionsRole, setPermissionsRole] = useState<Role | null>(null);
    const [selectedPermissionNames, setSelectedPermissionNames] = useState<string[]>([]);
    const [permissionSearchQuery, setPermissionSearchQuery] = useState('');

    const [deletingRoleId, setDeletingRoleId] = useState<string | null>(null);

    const [permissionsCatalogAvailable, setPermissionsCatalogAvailable] = useState(true);
    const [permissionsCatalogMessage, setPermissionsCatalogMessage] = useState('');

    const roleSchema = useMemo(() => makeRoleSchema(t), [t]);

    const createForm = useForm<RoleFormValues>({
        resolver: zodResolver(roleSchema),
        defaultValues: {
            name: '',
        },
    });

    const updateForm = useForm<RoleFormValues>({
        resolver: zodResolver(roleSchema),
        defaultValues: {
            name: '',
        },
    });

    
    const loadRoles = useCallback(
        async (pageOverride?: number, qOverride?: string) => {
            const targetPage = pageOverride ?? currentPage;
            const targetQuery = qOverride !== undefined ? qOverride : searchQuery;

            setIsLoadingRoles(true);

            try {
                const result = await getRoles({
                    page: targetPage,
                    per_page: perPage,
                    q: targetQuery || undefined,
                });

                if (!result.ok) {
                    toast.error(result.error.message || t('roles.toast.loadError'));
                    return;
                }

                const normalizedRoles = result.data.data.map((role) => ({
                    ...role,
                    permissions: getRolePermissionNames(role),
                }));

                setRoles(normalizedRoles);
                setCurrentPage(result.data.meta.current_page);
                setTotalPages(result.data.meta.last_page);
                setTotalRoles(result.data.meta.total);
            } finally {
                setIsLoadingRoles(false);
            }
        },
        [currentPage, searchQuery, t],
    );

    const loadPermissionsCatalog = useCallback(async () => {
        setIsLoadingPermissionsCatalog(true);

        try {
            const collected: Permission[] = [];
            let page = 1;
            let lastPage = 1;

            do {
                const result = await getPermissions({
                    page,
                    per_page: 100,
                });

                if (!result.ok) {
                    setPermissionsCatalog([]);
                    setPermissionsCatalogAvailable(false);
                    setPermissionsCatalogMessage(
                        result.error.message ||
                            t('roles.toast.permissionsCatalogUnavailable'),
                    );
                    return;
                }

                collected.push(...result.data.data);
                lastPage = result.data.meta.last_page;
                page += 1;
            } while (page <= lastPage);

            setPermissionsCatalog(collected);
            setPermissionsCatalogAvailable(true);
            setPermissionsCatalogMessage('');
        } finally {
            setIsLoadingPermissionsCatalog(false);
        }
    }, [t]);

    useEffect(() => {
        void loadRoles();
    }, [loadRoles]);

    useEffect(() => {
        void loadPermissionsCatalog();
    }, [loadPermissionsCatalog]);

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value);
            setCurrentPage(1);
        }, 300);
    };

    const closeRoleModal = () => {
        setIsRoleModalOpen(false);
        setEditingRole(null);
        setIsSubmittingRole(false);
        createForm.reset({ name: '' });
        updateForm.reset({ name: '' });
    };

    const closePermissionsModal = () => {
        setIsPermissionsModalOpen(false);
        setPermissionsRole(null);
        setSelectedPermissionNames([]);
        setPermissionSearchQuery('');
        setIsSubmittingPermissions(false);
    };

    const handleCreateRole = () => {
        setEditingRole(null);
        createForm.reset({ name: '' });
        setIsRoleModalOpen(true);
    };

    const handleEditRole = useCallback((role: Role) => {
        setEditingRole(role);
        updateForm.reset({ name: role.name });
        setIsRoleModalOpen(true);
    }, [updateForm]);

    const handleOpenPermissionsModal = useCallback((role: Role) => {
        if (!permissionsCatalogAvailable) {
            toast.error(
                permissionsCatalogMessage ||
                t('roles.toast.permissionsCatalogUnavailable'),
            );
            return;
        }

        setPermissionsRole(role);
        setSelectedPermissionNames(getRolePermissionNames(role));
        setPermissionSearchQuery('');
        setIsPermissionsModalOpen(true);
    }, [permissionsCatalogAvailable, permissionsCatalogMessage, t]);

    const handleDeleteRole = useCallback(async (role: Role) => {
        const confirmed = window.confirm(
            t('roles.confirm.deleteMessage', { name: role.name }),
        );

        if (!confirmed) {
            return;
        }

        setDeletingRoleId(role.id);

        try {
            const result = await deleteRole(role.id);

            if (!result.ok) {
                toast.error(result.error.message || t('roles.toast.deleteError'));
                return;
            }

            toast.success(t('roles.toast.deleteSuccess'));

            if (roles.length === 1 && currentPage > 1) {
                setCurrentPage((prev) => prev - 1);
                return;
            }

            await loadRoles();
        } finally {
            setDeletingRoleId(null);
        }
    }, [roles.length, currentPage, loadRoles, t]);

    const onCreateSubmit = async (data: RoleFormValues) => {
        setIsSubmittingRole(true);

        try {
            const payload: CreateRolePayload = {
                name: data.name.trim(),
            };

            const result = await createRole(payload);

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    mapValidationErrorsToRoleForm(
                        result.error.details as Record<string, string[]> | null,
                        createForm.setError,
                    );
                    return;
                }

                toast.error(result.error.message || t('roles.toast.createError'));
                return;
            }

            toast.success(t('roles.toast.createSuccess'));
            closeRoleModal();

            setSearchQuery('');
            await loadRoles(1, '');
        } finally {
            setIsSubmittingRole(false);
        }
    };

    const onUpdateSubmit = async (data: RoleFormValues) => {
        if (!editingRole) return;

        setIsSubmittingRole(true);

        try {
            const payload: UpdateRolePayload = {
                name: data.name.trim(),
            };

            const result = await updateRole(editingRole.id, payload);

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    mapValidationErrorsToRoleForm(
                        result.error.details as Record<string, string[]> | null,
                        updateForm.setError,
                    );
                    return;
                }

                toast.error(result.error.message || t('roles.toast.updateError'));
                return;
            }

            toast.success(t('roles.toast.updateSuccess'));
            closeRoleModal();
            await loadRoles();
        } finally {
            setIsSubmittingRole(false);
        }
    };

    const handleTogglePermission = (permissionName: string) => {
        setSelectedPermissionNames((prev) => {
            if (prev.includes(permissionName)) {
                return prev.filter((name) => name !== permissionName);
            }

            return [...prev, permissionName];
        });
    };

    const handleSubmitPermissions = async () => {
        if (!permissionsRole) return;

        setIsSubmittingPermissions(true);

        try {
            const result = await syncPermissions(
                permissionsRole.id,
                selectedPermissionNames,
            );

            if (!result.ok) {
                toast.error(result.error.message || t('roles.toast.permissionsSyncError'));
                return;
            }

            toast.success(t('roles.toast.permissionsSyncSuccess'));

            closePermissionsModal();
            await loadRoles();
        } finally {
            setIsSubmittingPermissions(false);
        }
    };

    const filteredPermissions = useMemo(() => {
        const query = permissionSearchQuery.trim().toLowerCase();

        const sorted = [...permissionsCatalog].sort((a, b) =>
            a.name.localeCompare(b.name),
        );

        if (!query) return sorted;

        return sorted.filter((permission) =>
            permission.name.toLowerCase().includes(query),
        );
    }, [permissionsCatalog, permissionSearchQuery]);

    const columns = useMemo<ColumnDef<Role>[]>(
        () => [
            {
                accessorKey: 'name',
                header: t('roles.table.role'),
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                        <p className="text-xs text-[#7A8394]">
                            {row.original.guard_name || 'api'}
                        </p>
                    </div>
                ),
            },
            {
                id: 'permissions_count',
                header: t('roles.table.permissions'),
                cell: ({ row }) => {
                    const permissions = getRolePermissionNames(row.original);
                    const count = permissions.length;

                    return count > 0 ? (
                        <Badge variant="info">{t('roles.table.assigned', { count })}</Badge>
                    ) : (
                        <Badge variant="inactive">{t('roles.table.zeroAssigned')}</Badge>
                    );
                },
            },
            {
                id: 'permissions_preview',
                header: t('roles.table.preview'),
                cell: ({ row }) => {
                    const permissions = getRolePermissionNames(row.original);
                    const preview = permissions.slice(0, 3);

                    if (preview.length === 0) {
                        return <span className="text-[#7A8394]">{t('roles.table.noData')}</span>;
                    }

                    return (
                        <div className="flex flex-wrap gap-2">
                            {preview.map((permission) => (
                                <span
                                    key={permission}
                                    className="rounded-md border border-[#1AAE7A]/20 bg-[#1AAE7A]/10 px-2 py-1 text-xs text-[#F0EDE6]"
                                >
                                    {permission}
                                </span>
                            ))}
                            {permissions.length > preview.length && (
                                <span className="text-xs text-[#7A8394]">
                                    {t('roles.table.more', { count: permissions.length - preview.length })}
                                </span>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'actions',
                header: t('roles.table.actions'),
                cell: ({ row }) => {
                    const isDeleting = deletingRoleId === row.original.id;

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content={t('roles.tooltips.editRole')}>
                                <button
                                    type="button"
                                    onClick={() => handleEditRole(row.original)}
                                    aria-label={t('roles.tooltips.editRole')}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Edit size={18} />
                                </button>
                            </Tooltip>

                            <Tooltip
                                content={
                                    permissionsCatalogAvailable
                                        ? t('roles.tooltips.managePermissions')
                                        : t('roles.tooltips.permissionsUnavailable')
                                }
                            >
                                <button
                                    type="button"
                                    onClick={() => handleOpenPermissionsModal(row.original)}
                                    disabled={!permissionsCatalogAvailable}
                                    aria-label={t('roles.tooltips.managePermissions')}
                                    className="cursor-pointer text-[#1AAE7A] transition-colors hover:text-[#3fd6a4] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <KeyRound size={18} />
                                </button>
                            </Tooltip>

                            <Tooltip content={t('roles.tooltips.deleteRole')}>
                                <button
                                    type="button"
                                    onClick={() => void handleDeleteRole(row.original)}
                                    disabled={isDeleting}
                                    aria-label={t('roles.tooltips.deleteRole')}
                                    className="cursor-pointer text-red-400 transition-colors hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isDeleting ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <Trash2 size={18} />
                                    )}
                                </button>
                            </Tooltip>
                        </div>
                    );
                },
            },
        ],
        [
            deletingRoleId,
            permissionsCatalogAvailable,
            handleEditRole,
            handleOpenPermissionsModal,
            handleDeleteRole,
            t,
        ],
    );

    const table = useReactTable({
        data: roles,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    const modalTitle = editingRole ? t('roles.form.editTitle') : t('roles.form.createTitle');

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('roles.title')}</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        <Trans
                            i18nKey="roles.subtitle"
                            components={[
                                <span key="0" />,
                                <Tooltip key="1" content={t('roles.rbacTooltip')} position="bottom">
                                    <span className="cursor-help font-semibold text-[#F0EDE6] underline decoration-[#C9A84C]/40 decoration-dotted underline-offset-4 transition-colors hover:decoration-[#C9A84C]">
                                        RBAC
                                    </span>
                                </Tooltip>
                            ]}
                        />
                    </p>
                </div>

                <Button variant="gold" onClick={handleCreateRole}>
                    <Plus size={20} className="mr-2" />
                    {t('roles.actions.createRole')}
                </Button>
            </div>

            {!permissionsCatalogAvailable && (
                <div className="glass-card border-amber-500/20 bg-amber-500/5 p-5">
                    <div className="flex items-start gap-3">
                        <ShieldAlert className="mt-0.5 text-amber-400" size={20} />
                        <div>
                            <p className="font-medium text-[#F0EDE6]">
                                {t('roles.permissions.catalogUnavailableTitle')}
                            </p>
                            <p className="mt-1 text-sm text-[#7A8394]">
                                {t('roles.permissions.catalogUnavailableMessage')}
                            </p>
                            {permissionsCatalogMessage && (
                                <p className="mt-2 text-sm text-amber-300">
                                    {permissionsCatalogMessage}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="glass-card border-[#C9A84C]/20 p-6">
                <div className="relative max-w-xl">
                    <Search
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]"
                        size={18}
                    />
                    <input
                        type="text"
                        ref={searchInputRef}
                        defaultValue={searchQuery}
                        onChange={(event) => handleSearchChange(event.target.value)}
                        placeholder={t('roles.search.placeholder')}
                        className="kf-input !pl-10"
                    />
                </div>
            </div>

            <div className="glass-card overflow-hidden border-[#C9A84C]/20">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b border-[#C9A84C]/20 bg-[#080C10]/50">
                            {table.getHeaderGroups().map((headerGroup) => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <th
                                            key={header.id}
                                            className="px-6 py-4 text-left text-sm font-semibold text-[#F0EDE6]"
                                        >
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext(),
                                                )}
                                        </th>
                                    ))}
                                </tr>
                            ))}
                        </thead>

                        <tbody>
                            {isLoadingRoles ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        <div className="flex items-center justify-center gap-3">
                                            <Loader2 size={18} className="animate-spin text-[#C9A84C]" />
                                            {t('roles.table.loading')}
                                        </div>
                                    </td>
                                </tr>
                            ) : roles.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        {t('roles.table.noResults')}
                                    </td>
                                </tr>
                            ) : (
                                table.getRowModel().rows.map((row, index) => (
                                    <tr
                                        key={row.id}
                                        className={`transition-colors hover:bg-[#C9A84C]/5 ${index % 2 === 0
                                            ? 'bg-transparent'
                                            : 'bg-[#080C10]/25'
                                            }`}
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <td
                                                key={cell.id}
                                                className="px-6 py-4 text-sm text-[#F0EDE6]"
                                            >
                                                {flexRender(
                                                    cell.column.columnDef.cell,
                                                    cell.getContext(),
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-col gap-4 border-t border-[#C9A84C]/20 p-4 md:flex-row md:items-center md:justify-between">
                    <p className="text-sm text-[#7A8394]">
                        {totalRoles > 0
                            ? t('roles.pagination.page', { current: currentPage, total: totalPages, count: totalRoles })
                            : t('roles.pagination.noResults')}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            disabled={currentPage <= 1 || isLoadingRoles}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            {t('roles.pagination.previous')}
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() =>
                                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                            }
                            disabled={currentPage >= totalPages || isLoadingRoles}
                        >
                            {t('roles.pagination.next')}
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isRoleModalOpen}
                onClose={closeRoleModal}
                title={modalTitle}
                size="md"
            >
                {editingRole ? (
                    <form
                        onSubmit={updateForm.handleSubmit(onUpdateSubmit)}
                        className="space-y-4"
                    >
                        <Input
                            label={t('roles.form.roleName')}
                            error={updateForm.formState.errors.name?.message}
                            {...updateForm.register('name')}
                        />

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeRoleModal}
                                disabled={isSubmittingRole}
                            >
                                {t('roles.actions.cancel')}
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmittingRole}
                            >
                                {isSubmittingRole ? t('roles.actions.saving') : t('roles.form.updateRole')}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form
                        onSubmit={createForm.handleSubmit(onCreateSubmit)}
                        className="space-y-4"
                    >
                        <Input
                            label={t('roles.form.roleName')}
                            error={createForm.formState.errors.name?.message}
                            {...createForm.register('name')}
                        />

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeRoleModal}
                                disabled={isSubmittingRole}
                            >
                                {t('roles.actions.cancel')}
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmittingRole}
                            >
                                {isSubmittingRole ? t('roles.actions.creating') : t('roles.actions.createRole')}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            <Modal
                isOpen={isPermissionsModalOpen}
                onClose={closePermissionsModal}
                title={
                    permissionsRole
                        ? t('roles.permissions.titleWithRole', { name: permissionsRole.name })
                        : t('roles.permissions.title')
                }
                size="lg"
            >
                <div className="space-y-4">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]"
                            size={18}
                        />
                        <input
                            type="text"
                            value={permissionSearchQuery}
                            onChange={(event) => setPermissionSearchQuery(event.target.value)}
                            placeholder={t('roles.permissions.filterPlaceholder')}
                            className="kf-input !pl-10"
                        />
                    </div>

                    <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4 text-sm text-[#7A8394]">
                        {t('roles.permissions.selectedCount', { count: selectedPermissionNames.length })}
                    </div>

                    <div className="max-h-[420px] overflow-y-auto rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-3">
                        {isLoadingPermissionsCatalog ? (
                            <div className="flex items-center justify-center py-10 text-[#7A8394]">
                                <Loader2 size={18} className="mr-3 animate-spin text-[#C9A84C]" />
                                {t('roles.permissions.loading')}
                            </div>
                        ) : filteredPermissions.length === 0 ? (
                            <div className="py-10 text-center text-sm text-[#7A8394]">
                                {t('roles.permissions.noResults')}
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {filteredPermissions.map((permission) => {
                                    const checked = selectedPermissionNames.includes(permission.name);

                                    return (
                                        <label
                                            key={permission.id ?? permission.name}
                                            className="flex cursor-pointer items-center gap-3 rounded-lg border border-transparent px-3 py-2 transition-colors hover:border-[#C9A84C]/20 hover:bg-[#C9A84C]/5"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => handleTogglePermission(permission.name)}
                                                className="h-4 w-4 accent-[#C9A84C]"
                                            />
                                            <span className="text-sm text-[#F0EDE6]">
                                                {permission.name}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            type="button"
                            variant="outline-gold"
                            onClick={closePermissionsModal}
                            disabled={isSubmittingPermissions}
                        >
                            {t('roles.actions.cancel')}
                        </Button>

                        <Button
                            type="button"
                            variant="gold"
                            onClick={handleSubmitPermissions}
                            disabled={isSubmittingPermissions || isLoadingPermissionsCatalog}
                        >
                            {isSubmittingPermissions ? t('roles.actions.saving') : t('roles.permissions.syncPermissions')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default RolesPage;

