// src/pages/UsersPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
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

const createUserSchema = z
    .object({
        name: z.string().min(2, 'Name must be at least 2 characters'),
        email: z.string().email('Invalid email address'),
        username: z
            .string()
            .trim()
            .optional()
            .or(z.literal('')),
        status: z.enum(['active', 'pending', 'suspended']),
        password: z.string().min(8, 'Password must be at least 8 characters'),
        password_confirmation: z.string().min(8, 'Please confirm the password'),
        role_name: z.string().optional().or(z.literal('')),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'Passwords do not match',
        path: ['password_confirmation'],
    });

const updateUserSchema = z
    .object({
        name: z.string().min(2, 'Name must be at least 2 characters'),
        email: z.string().email('Invalid email address'),
        username: z
            .string()
            .trim()
            .optional()
            .or(z.literal('')),
        status: z.enum(['active', 'pending', 'suspended']),
        password: z
            .string()
            .optional()
            .or(z.literal('')),
        password_confirmation: z
            .string()
            .optional()
            .or(z.literal('')),
        role_name: z.string().optional().or(z.literal('')),
    })
    .refine(
        (data) => {
            const password = data.password?.trim() ?? '';
            const confirmation = data.password_confirmation?.trim() ?? '';

            if (!password && !confirmation) {
                return true;
            }

            return password.length >= 8 && password === confirmation;
        },
        {
            message: 'Passwords must match and be at least 8 characters',
            path: ['password_confirmation'],
        },
    );

type CreateFormValues = z.infer<typeof createUserSchema>;
type UpdateFormValues = z.infer<typeof updateUserSchema>;

const STATUS_OPTIONS: Array<{ label: string; value: UserStatus }> = [
    { label: 'Active', value: 'active' },
    { label: 'Pending', value: 'pending' },
    { label: 'Suspended', value: 'suspended' },
];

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

    const roleError = details.roles?.[0] ?? details['roles.0']?.[0];
    if (roleError) {
        setError('role_name', { message: roleError });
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

    const roleError = details.roles?.[0] ?? details['roles.0']?.[0];
    if (roleError) {
        setError('role_name', { message: roleError });
    }
}

const UsersPage: React.FC = () => {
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

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [isDeletingUserId, setIsDeletingUserId] = useState<string | null>(null);

    const createForm = useForm<CreateFormValues>({
        resolver: zodResolver(createUserSchema),
        defaultValues: {
            name: '',
            email: '',
            username: '',
            status: 'active',
            password: '',
            password_confirmation: '',
            role_name: '',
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
            role_name: '',
        },
    });

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const fetchUsers = useCallback(
        async (qOverride?: string) => {
            setIsLoadingUsers(true);

            try {
                const targetQuery = qOverride !== undefined ? qOverride : searchQuery;
                const result = await getUsers({
                    page: currentPage,
                    per_page: perPage,
                    q: targetQuery || undefined,
                status: statusFilter || undefined,
            });

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to load users.');
                return;
            }

            setUsers(result.data.data);
            setCurrentPage(result.data.meta.current_page);
            setTotalPages(result.data.meta.last_page);
            setTotalUsers(result.data.meta.total);
        } finally {
            setIsLoadingUsers(false);
        }
    }, [currentPage, perPage, searchQuery, statusFilter]);

    const fetchRoles = useCallback(async () => {
        setIsLoadingRoles(true);

        try {
            const result = await getRoles({
                page: 1,
                per_page: 100,
            });

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to load roles.');
                return;
            }

            setRoles(result.data.data);
        } finally {
            setIsLoadingRoles(false);
        }
    }, []);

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
            fetchUsers(value);
        }, 300);
    };

    const roleOptions = useMemo(
        () => roles.map((role) => ({ label: role.name, value: role.name })),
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
            role_name: '',
        });
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((user: User) => {
        setEditingUser(user);

        updateForm.reset({
            name: user.name,
            email: user.email,
            username: user.username ?? '',
            status: (user.status as UserStatus) || 'active',
            password: '',
            password_confirmation: '',
            role_name: user.roles?.[0] ?? '',
        });

        setIsModalOpen(true);
    }, [updateForm]);

    const handleDelete = useCallback(async (id: string) => {
        const confirmed = window.confirm(
            'This will permanently delete the user. Continue?',
        );

        if (!confirmed) {
            return;
        }

        setIsDeletingUserId(id);

        try {
            const result = await deleteUser(id);

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to delete user.');
                return;
            }

            toast.success('User deleted successfully.');

            if (users.length === 1 && currentPage > 1) {
                setCurrentPage((prev) => prev - 1);
                return;
            }

            await fetchUsers();
        } finally {
            setIsDeletingUserId(null);
        }
    }, [users.length, currentPage, fetchUsers]);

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
                roles: data.role_name ? [data.role_name] : [],
            };

            const result = await createUser(payload);

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    mapValidationErrorsToCreateForm(
                        result.error.details as Record<string, string[]> | null,
                        createForm.setError,
                    );
                    toast.error(result.error.message || 'Please check the form for errors.');
                    return;
                }

                toast.error(result.error.message || 'Unable to create user.');
                return;
            }

            toast.success('User created successfully.');
            closeModal();

            setCurrentPage(1);
            setSearchQuery('');

            setStatusFilter('');
            await getUsers({ page: 1, per_page: perPage }).then((fresh) => {
                if (fresh.ok) {
                    setUsers(fresh.data.data);
                    setCurrentPage(fresh.data.meta.current_page);
                    setTotalPages(fresh.data.meta.last_page);
                    setTotalUsers(fresh.data.meta.total);
                } else {
                    toast.error('User created, but failed to refresh the grid.');
                }
            });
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
                roles: data.role_name ? [data.role_name] : [],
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
                    toast.error(result.error.message || 'Please check the form for errors.');
                    return;
                }

                toast.error(result.error.message || 'Unable to update user.');
                return;
            }

            toast.success('User updated successfully.');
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
                header: 'User',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                        <p className="text-xs text-[#7A8394]">{row.original.email}</p>
                    </div>
                ),
            },
            {
                accessorKey: 'username',
                header: 'Username',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {(getValue() as string | null | undefined) || '—'}
                    </span>
                ),
            },
            {
                id: 'roles',
                header: 'Roles',
                cell: ({ row }) => (
                    <span className="text-[#C9A84C]">
                        {row.original.roles && row.original.roles.length > 0
                            ? row.original.roles.join(', ')
                            : '—'}
                    </span>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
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
                header: 'Email Verification',
                cell: ({ getValue }) =>
                    getValue() ? (
                        <Badge variant="info">Verified</Badge>
                    ) : (
                        <Badge variant="warning">Pending</Badge>
                    ),
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => {
                    const isDeleting = isDeletingUserId === row.original.id;

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content="Edit user">
                                <button
                                    type="button"
                                    onClick={() => handleEdit(row.original)}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Edit size={18} />
                                </button>
                            </Tooltip>

                            <Tooltip content="Delete user">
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
        [isDeletingUserId, handleEdit, handleDelete],
    );

    const table = useReactTable({
        data: users,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    const modalTitle = editingUser ? 'Edit User' : 'Create User';

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Users Management</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        Manage platform users, access status, and assigned roles.
                    </p>
                </div>

                <Button variant="gold" onClick={handleCreate}>
                    <Plus size={20} className="mr-2" />
                    Create User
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
                            defaultValue={searchQuery}
                            onChange={(event) => handleSearchChange(event.target.value)}
                            placeholder="Search by name, email, or username..."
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
                            <option value="">All Status</option>
                            <option value="active">Active</option>
                            <option value="pending">Pending</option>
                            <option value="suspended">Suspended</option>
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
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        <div className="flex items-center justify-center gap-3">
                                            <Loader2 size={18} className="animate-spin text-[#C9A84C]" />
                                            Loading users...
                                        </div>
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No users found.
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
                        {totalUsers > 0
                            ? `Page ${currentPage} of ${totalPages} — ${totalUsers} total users`
                            : 'No results'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            disabled={currentPage <= 1 || isLoadingUsers}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Previous
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() =>
                                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                            }
                            disabled={currentPage >= totalPages || isLoadingUsers}
                        >
                            Next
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
                            label="Name"
                            error={updateForm.formState.errors.name?.message}
                            {...updateForm.register('name')}
                        />

                        <Input
                            label="Email"
                            type="email"
                            error={updateForm.formState.errors.email?.message}
                            {...updateForm.register('email')}
                        />

                        <Input
                            label="Username"
                            error={updateForm.formState.errors.username?.message}
                            {...updateForm.register('username')}
                        />

                        <Select
                            label="Role"
                            isLoading={isLoadingRoles}
                            options={roleOptions}
                            error={updateForm.formState.errors.role_name?.message}
                            {...updateForm.register('role_name')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                Status
                            </label>
                            <select
                                className="kf-input cursor-pointer appearance-none"
                                {...updateForm.register('status')}
                            >
                                {STATUS_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            {updateForm.formState.errors.status?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {updateForm.formState.errors.status.message}
                                </p>
                            )}
                        </div>

                        <Input
                            label="New Password (optional)"
                            type="password"
                            error={updateForm.formState.errors.password?.message}
                            {...updateForm.register('password')}
                        />

                        <Input
                            label="Confirm New Password"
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
                                Cancel
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? 'Saving...' : 'Update User'}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form
                        onSubmit={createForm.handleSubmit(onCreateSubmit)}
                        className="space-y-4"
                    >
                        <Input
                            label="Name"
                            error={createForm.formState.errors.name?.message}
                            {...createForm.register('name')}
                        />

                        <Input
                            label="Email"
                            type="email"
                            error={createForm.formState.errors.email?.message}
                            {...createForm.register('email')}
                        />

                        <Input
                            label="Username"
                            error={createForm.formState.errors.username?.message}
                            {...createForm.register('username')}
                        />

                        <Select
                            label="Role"
                            isLoading={isLoadingRoles}
                            options={roleOptions}
                            error={createForm.formState.errors.role_name?.message}
                            {...createForm.register('role_name')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                Status
                            </label>
                            <select
                                className="kf-input cursor-pointer appearance-none"
                                {...createForm.register('status')}
                            >
                                {STATUS_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            {createForm.formState.errors.status?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {createForm.formState.errors.status.message}
                                </p>
                            )}
                        </div>

                        <Input
                            label="Password"
                            type="password"
                            error={createForm.formState.errors.password?.message}
                            {...createForm.register('password')}
                        />

                        <Input
                            label="Confirm Password"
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
                                Cancel
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? 'Creating...' : 'Create User'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default UsersPage;
