// src/pages/UsersPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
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
    Loader2,
    Plus,
    Search,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Select from '@/components/ui/Select';
import Tooltip from '@/components/ui/Tooltip';
import TableSkeleton from '@/components/feedback/TableSkeleton';

import {
    createUser,
    deleteUser,
    getUsers,
    updateUser,
    type CreateUserPayload,
    type UpdateUserPayload,
    type User,
    type UserStatus,
} from '@/lib/api/usersApi';
import { getRoles, type Role } from '@/lib/api/rolesApi';
import { createPasswordComplexitySchema } from '@/lib/utils/validation';

function makeCreateUserSchema(t: (key: string, opts?: Record<string, unknown>) => string) {
    return z
        .object({
            name: z.string().min(2, t('users.validation.nameMin')),
            email: z.string().email(t('users.validation.emailInvalid')),
            username: z.string().trim().optional().or(z.literal('')),
            status: z.enum(['active', 'pending', 'suspended']),
            password: createPasswordComplexitySchema(t),
            password_confirmation: z.string().trim().min(1, t('users.validation.passwordConfirmRequired')),
            role_id: z.string().optional().or(z.literal('')),
        })
        .refine((data) => data.password.trim() === data.password_confirmation.trim(), {
            message: t('users.validation.passwordMismatch'),
            path: ['password_confirmation'],
        });
}

function makeUpdateUserSchema(t: (key: string, opts?: Record<string, unknown>) => string) {
    const passwordSchema = createPasswordComplexitySchema(t);
    return z
        .object({
            name: z.string().min(2, t('users.validation.nameMin')),
            email: z.string().email(t('users.validation.emailInvalid')),
            username: z.string().trim().optional().or(z.literal('')),
            status: z.enum(['active', 'pending', 'suspended']),
            password: z.string().optional().or(z.literal('')),
            password_confirmation: z.string().optional().or(z.literal('')),
            role_id: z.string().optional().or(z.literal('')),
        })
        .superRefine((data, ctx) => {
            const password = data.password?.trim() ?? '';
            const confirmation = data.password_confirmation?.trim() ?? '';

            if (!password && !confirmation) {
                return;
            }

            if (password && !confirmation) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['password_confirmation'],
                    message: t('users.validation.passwordConfirmRequired'),
                });
                return;
            }

            if (!password && confirmation) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['password'],
                    message: t('users.validation.passwordRequired'),
                });
                return;
            }

            if (password) {
                const result = passwordSchema.safeParse(password);
                if (!result.success) {
                    result.error.issues.forEach((issue) => {
                        ctx.addIssue({ ...issue, path: ['password'] });
                    });
                }
            }

            if (password !== confirmation) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['password_confirmation'],
                    message: t('users.validation.passwordMismatch'),
                });
            }
        });
}

type CreateFormValues = z.infer<ReturnType<typeof makeCreateUserSchema>>;
type UpdateFormValues = z.infer<ReturnType<typeof makeUpdateUserSchema>>;

function getStatusBadgeVariant(status: string): 'active' | 'warning' | 'suspended' {
    if (status === 'active') return 'active';
    if (status === 'pending') return 'warning';
    return 'suspended';
}


function mapValidationErrorsToCreateForm(
    details: Record<string, string[]> | null,
    setError: ReturnType<typeof useForm<CreateFormValues>>['setError'],
) {
    if (!details) return;

    if (details.name?.[0]) {
        setError('name', { message: details.name[0] });
    }

    if (details.email?.[0]) {
        setError('email', { message: details.email[0] });
    }

    if (details.username?.[0]) {
        setError('username', { message: details.username[0] });
    }

    if (details.status?.[0]) {
        setError('status', { message: details.status[0] });
    }

    if (details.password?.[0]) {
        setError('password', { message: details.password[0] });
    }

    if (details.password_confirmation?.[0]) {
        setError('password_confirmation', {
            message: details.password_confirmation[0],
        });
    }

    const roleError =
        details.role_id?.[0] ??
        details.roles?.[0] ??
        details['roles.0']?.[0];
    if (roleError) {
        setError('role_id', { message: roleError });
    }
}

function mapValidationErrorsToUpdateForm(
    details: Record<string, string[]> | null,
    setError: ReturnType<typeof useForm<UpdateFormValues>>['setError'],
) {
    if (!details) return;

    if (details.name?.[0]) {
        setError('name', { message: details.name[0] });
    }

    if (details.email?.[0]) {
        setError('email', { message: details.email[0] });
    }

    if (details.username?.[0]) {
        setError('username', { message: details.username[0] });
    }

    if (details.status?.[0]) {
        setError('status', { message: details.status[0] });
    }

    if (details.password?.[0]) {
        setError('password', { message: details.password[0] });
    }

    if (details.password_confirmation?.[0]) {
        setError('password_confirmation', {
            message: details.password_confirmation[0],
        });
    }

    const roleError =
        details.role_id?.[0] ??
        details.roles?.[0] ??
        details['roles.0']?.[0];
    if (roleError) {
        setError('role_id', { message: roleError });
    }
}

const UsersPage: React.FC = () => {
    const { t } = useTranslation();
    const [users, setUsers] = useState<User[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);

    const [isLoadingUsers, setIsLoadingUsers] = useState(true);
    const [isLoadingRoles, setIsLoadingRoles] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalUsers, setTotalUsers] = useState(0);
    const perPage = 15;

    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [isDeletingUserId, setIsDeletingUserId] = useState<string | null>(null);
    const [highlightedUserId, setHighlightedUserId] = useState<string | null>(null);


    const createUserSchema = useMemo(() => makeCreateUserSchema(t), [t]);
    const updateUserSchema = useMemo(() => makeUpdateUserSchema(t), [t]);

    const createForm = useForm<CreateFormValues>({
        resolver: zodResolver(createUserSchema),
        defaultValues: {
            name: '',
            email: '',
            username: '',
            status: 'active',
            password: '',
            password_confirmation: '',
            role_id: '',
        },
    });

    const updateForm = useForm<UpdateFormValues>({
        resolver: zodResolver(updateUserSchema),

        defaultValues: {
            name: '',
            email: '',
            username: '',
            status: 'active',
            password: '',
            password_confirmation: '',
            role_id: '',
        },
    });

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
            if (highlightTimeoutRef.current) {
                clearTimeout(highlightTimeoutRef.current);
            }
        };
    }, []);

    const fetchUsers = useCallback(
        async (
            pageOverride?: number,
            qOverride?: string,
            statusOverride?: UserStatus | '',
        ) => {
            const targetPage = pageOverride ?? currentPage;
            const targetQuery = qOverride !== undefined ? qOverride : searchQuery;
            const targetStatus = statusOverride !== undefined ? statusOverride : statusFilter;

            setIsLoadingUsers(true);

            try {
                const result = await getUsers({
                    page: targetPage,
                    per_page: perPage,
                    q: targetQuery || undefined,
                    status: targetStatus || undefined,
                });

            if (!result.ok) {
                toast.error(result.error.message || t('users.toast.loadError'));
                return;
            }

            setUsers(result.data.data);
            setCurrentPage(result.data.meta.current_page);
            setTotalPages(result.data.meta.last_page);
            setTotalUsers(result.data.meta.total);
        } finally {
            setIsLoadingUsers(false);
        }
    }, [currentPage, perPage, searchQuery, statusFilter, t]);

    const fetchRoles = useCallback(async () => {
        setIsLoadingRoles(true);

        try {
            const result = await getRoles({
                page: 1,
                per_page: 100,
            });

            if (!result.ok) {
                toast.error(result.error.message || t('users.toast.rolesLoadError'));
                return;
            }

            setRoles(result.data.data);
        } finally {
            setIsLoadingRoles(false);
        }
    }, [t]);

    useEffect(() => {
        void fetchUsers();
    }, [fetchUsers]);

    useEffect(() => {
        void fetchRoles();
    }, [fetchRoles]);

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value);
            setCurrentPage(1);
        }, 300);
    };

    const roleOptions = useMemo(
        () => roles.map((role) => ({ label: role.name, value: role.id })),
        [roles],
    );

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
        setIsSubmitting(false);
        createForm.reset();
        updateForm.reset();
    };

    const handleCreate = () => {
        setEditingUser(null);
        createForm.reset({
            name: '',
            email: '',
            username: '',
            status: 'active',
            password: '',
            password_confirmation: '',
            role_id: '',
        });
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((user: User) => {
        setEditingUser(user);
        const currentRoleId =
            roles.find((role) => role.name === (user.roles?.[0] ?? ''))?.id ?? '';

        updateForm.reset({
            name: user.name,
            email: user.email,
            username: user.username ?? '',
            status: (user.status as UserStatus) || 'active',
            password: '',
            password_confirmation: '',
            role_id: currentRoleId,
        });

        setIsModalOpen(true);
    }, [roles, updateForm]);

    const handleDelete = useCallback(async (id: string) => {
        const confirmed = window.confirm(
            t('users.confirm.deleteMessage'),
        );

        if (!confirmed) {
            return;
        }

        setIsDeletingUserId(id);

        try {
            const result = await deleteUser(id);

            if (!result.ok) {
                toast.error(result.error.message || t('users.toast.deleteError'));
                return;
            }

            toast.success(t('users.toast.deleteSuccess'));

            if (users.length === 1 && currentPage > 1) {
                setCurrentPage((prev) => prev - 1);
                return;
            }

            await fetchUsers();
        } finally {
            setIsDeletingUserId(null);
        }
    }, [users.length, currentPage, fetchUsers, t]);

    const onCreateSubmit = async (data: CreateFormValues) => {
        setIsSubmitting(true);

        try {
            const payload: CreateUserPayload = {
                name: data.name.trim(),
                email: data.email.trim(),
                username: data.username?.trim() ? data.username.trim() : undefined,
                status: data.status,
                password: data.password,
                password_confirmation: data.password_confirmation,
                role_id: data.role_id?.trim() || undefined,
            };

            const result = await createUser(payload);

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    mapValidationErrorsToCreateForm(
                        result.error.details as Record<string, string[]> | null,
                        createForm.setError,
                    );
                    toast.error(result.error.message || t('users.toast.validationError'));
                    return;
                }

                toast.error(result.error.message || t('users.toast.createError'));
                return;
            }

            toast.success(t('users.toast.createSuccess'));
            closeModal();

            setCurrentPage(1);
            setSearchQuery('');
            setStatusFilter('');

            if (searchInputRef.current) {
                searchInputRef.current.value = '';
            }

            if (result.data?.id) {
                setHighlightedUserId(result.data.id);
                if (highlightTimeoutRef.current) {
                    clearTimeout(highlightTimeoutRef.current);
                }
                highlightTimeoutRef.current = setTimeout(() => {
                    setHighlightedUserId(null);
                    highlightTimeoutRef.current = null;
                }, 3500);
            }

            await fetchUsers(1, '', '');
        } finally {
            setIsSubmitting(false);
        }
    };

    const onUpdateSubmit = async (data: UpdateFormValues) => {
        if (!editingUser) return;

        setIsSubmitting(true);

        try {
            const payload: UpdateUserPayload = {
                name: data.name.trim(),
                email: data.email.trim(),
                username: data.username?.trim() ? data.username.trim() : undefined,
                status: data.status,
                role_id: data.role_id?.trim() || undefined,
            };

            if (data.password?.trim()) {
                payload.password = data.password.trim();
                payload.password_confirmation = data.password_confirmation?.trim() || '';
            }

            const result = await updateUser(editingUser.id, payload);

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    mapValidationErrorsToUpdateForm(
                        result.error.details as Record<string, string[]> | null,
                        updateForm.setError,
                    );
                    toast.error(result.error.message || t('users.toast.validationError'));
                    return;
                }

                toast.error(result.error.message || t('users.toast.updateError'));
                return;
            }

            toast.success(t('users.toast.updateSuccess'));
            closeModal();
            await fetchUsers();
        } finally {
            setIsSubmitting(false);
        }
    };

    const columns = useMemo<ColumnDef<User>[]>(
        () => [
            {
                accessorKey: 'name',
                header: t('users.table.user'),
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                        <p className="text-xs text-[#7A8394]">{row.original.email}</p>
                    </div>
                ),
            },
            {
                accessorKey: 'username',
                header: t('users.table.username'),
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {(getValue() as string | null | undefined) || t('users.table.noData')}
                    </span>
                ),
            },
            {
                id: 'roles',
                header: t('users.table.roles'),
                cell: ({ row }) => (
                    <span className="text-[#C9A84C]">
                        {row.original.roles && row.original.roles.length > 0
                            ? row.original.roles.join(', ')
                            : t('users.table.noData')}
                    </span>
                ),
            },
            {
                accessorKey: 'status',
                header: t('users.table.status'),
                cell: ({ getValue }) => {
                    const status = String(getValue() || 'unknown');

                    return (
                        <Badge variant={getStatusBadgeVariant(status)}>
                            {status}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'email_verified_at',
                header: t('users.table.emailVerification'),
                cell: ({ getValue }) =>
                    getValue() ? (
                        <Badge variant="info">{t('users.table.verified')}</Badge>
                    ) : (
                        <Badge variant="warning">{t('users.table.unverified')}</Badge>
                    ),
            },
            {
                id: 'actions',
                header: t('users.table.actions'),
                cell: ({ row }) => {
                    const isDeleting = isDeletingUserId === row.original.id;

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content={t('users.tooltips.edit')}>
                                <button
                                    type="button"
                                    onClick={() => handleEdit(row.original)}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Edit size={18} />
                                </button>
                            </Tooltip>

                            <Tooltip content={t('users.tooltips.delete')}>
                                <button
                                    type="button"
                                    onClick={() => void handleDelete(row.original.id)}
                                    disabled={isDeleting}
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
        [isDeletingUserId, handleEdit, handleDelete, t],
    );

    const table = useReactTable({
        data: users,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

            const modalTitle = editingUser ? t('users.form.editTitle') : t('users.form.createTitle');

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('users.title')}</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        {t('users.subtitle')}
                    </p>
                </div>

                <Button variant="gold" onClick={handleCreate}>
                    <Plus size={20} className="mr-2" />
                    {t('users.actions.createUser')}
                </Button>
            </div>

            <div className="glass-card border-[#C9A84C]/20 p-6">
                <div className="flex flex-col gap-4 lg:flex-row">
                    <div className="relative flex-1">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]"
                            size={18}
                        />
                        <input
                            type="text"
                            ref={searchInputRef}
                            defaultValue={searchQuery}
                            onChange={(event) => handleSearchChange(event.target.value)}
                            placeholder={t('users.search.placeholder')}
                            className="kf-input !pl-10"
                        />
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={statusFilter}
                            onChange={(event) => {
                                setStatusFilter((event.target.value || '') as UserStatus | '');
                                setCurrentPage(1);
                            }}
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">{t('users.filters.allStatus')}</option>
                            <option value="active">{t('users.status.active')}</option>
                            <option value="pending">{t('users.status.pending')}</option>
                            <option value="suspended">{t('users.status.suspended')}</option>
                        </select>
                    </div>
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
                            {isLoadingUsers ? (
                                <tr>
                                    <td colSpan={columns.length} className="p-0">
                                        <TableSkeleton
                                            rows={5}
                                            columns={columns.length}
                                            srLabel={t('users.table.loading')}
                                        />
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        {t('users.table.empty')}
                                    </td>
                                </tr>
                            ) : (
                                table.getRowModel().rows.map((row, index) => (
                                    <tr
                                        key={row.id}
                                        className={`transition-colors hover:bg-[#C9A84C]/5 ${row.original.id === highlightedUserId ? 'animate-highlight-new' : index % 2 === 0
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
                        {totalUsers > 0
                            ? t('users.pagination.page', { current: currentPage, total: totalPages, count: totalUsers })
                            : t('users.pagination.noResults')}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            disabled={currentPage <= 1 || isLoadingUsers}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            {t('users.pagination.previous')}
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() =>
                                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                            }
                            disabled={currentPage >= totalPages || isLoadingUsers}
                        >
                            {t('users.pagination.next')}
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={closeModal}
                title={modalTitle}
                size="md"
            >
                {editingUser ? (
                    <form
                        onSubmit={updateForm.handleSubmit(onUpdateSubmit)}
                        className="space-y-4"
                    >
                        <Input
                            label={t('users.form.name')}
                            error={updateForm.formState.errors.name?.message}
                            {...updateForm.register('name')}
                        />

                        <Input
                            label={t('users.form.email')}
                            type="email"
                            error={updateForm.formState.errors.email?.message}
                            {...updateForm.register('email')}
                        />

                        <Input
                            label={t('users.form.username')}
                            error={updateForm.formState.errors.username?.message}
                            {...updateForm.register('username')}
                        />

                        <Select
                            label={t('users.form.role')}
                            isLoading={isLoadingRoles}
                            options={roleOptions}
                            error={updateForm.formState.errors.role_id?.message}
                            {...updateForm.register('role_id')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                {t('users.form.status')}
                            </label>
                            <select
                                className="kf-input cursor-pointer appearance-none"
                                {...updateForm.register('status')}
                            >
                                <option value="active">{t('users.status.active')}</option>
                                <option value="pending">{t('users.status.pending')}</option>
                                <option value="suspended">{t('users.status.suspended')}</option>
                            </select>
                            {updateForm.formState.errors.status?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {updateForm.formState.errors.status.message}
                                </p>
                            )}
                        </div>

                        <Input
                            label={t('users.form.newPassword')}
                            type="password"
                            error={updateForm.formState.errors.password?.message}
                            {...updateForm.register('password')}
                        />

                        <Input
                            label={t('users.form.confirmNewPassword')}
                            type="password"
                            error={updateForm.formState.errors.password_confirmation?.message}
                            {...updateForm.register('password_confirmation')}
                        />

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeModal}
                                disabled={isSubmitting}
                            >
                                {t('users.actions.cancel')}
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? t('users.form.saving') : t('users.actions.updateUser')}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form
                        onSubmit={createForm.handleSubmit(onCreateSubmit)}
                        className="space-y-4"
                    >
                        <Input
                            label={t('users.form.name')}
                            error={createForm.formState.errors.name?.message}
                            {...createForm.register('name')}
                        />

                        <Input
                            label={t('users.form.email')}
                            type="email"
                            error={createForm.formState.errors.email?.message}
                            {...createForm.register('email')}
                        />

                        <Input
                            label={t('users.form.username')}
                            error={createForm.formState.errors.username?.message}
                            {...createForm.register('username')}
                        />

                        <Select
                            label={t('users.form.role')}
                            isLoading={isLoadingRoles}
                            options={roleOptions}
                            error={createForm.formState.errors.role_id?.message}
                            {...createForm.register('role_id')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                {t('users.form.status')}
                            </label>
                            <select
                                className="kf-input cursor-pointer appearance-none"
                                {...createForm.register('status')}
                            >
                                <option value="active">{t('users.status.active')}</option>
                                <option value="pending">{t('users.status.pending')}</option>
                                <option value="suspended">{t('users.status.suspended')}</option>
                            </select>
                            {createForm.formState.errors.status?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {createForm.formState.errors.status.message}
                                </p>
                            )}
                        </div>

                        <Input
                            label={t('users.form.password')}
                            type="password"
                            error={createForm.formState.errors.password?.message}
                            {...createForm.register('password')}
                        />

                        <Input
                            label={t('users.form.passwordConfirmation')}
                            type="password"
                            error={createForm.formState.errors.password_confirmation?.message}
                            {...createForm.register('password_confirmation')}
                        />

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeModal}
                                disabled={isSubmitting}
                            >
                                {t('users.actions.cancel')}
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? t('users.form.creating') : t('users.actions.createUser')}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default UsersPage;
