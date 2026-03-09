import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import { Edit, Trash2, Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Tooltip from '@/components/ui/Tooltip';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Select from '@/components/ui/Select';
import {
    getUsers,
    createUser,
    updateUser,
    deleteUser,
    type User,
    type UsersFilters,
} from '@/lib/api/usersApi';
import { getAllRoles, type Role } from '@/lib/api/rolesApi';

const createUserSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    username: z.string().min(3, 'Username must be at least 3 characters').optional().or(z.literal('')),
    role: z.string().optional(),
});

const updateUserSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters').optional().or(z.literal('')),
    role: z.string().optional(),
    status: z.string().optional(),
});

type CreateFormValues = z.infer<typeof createUserSchema>;
type UpdateFormValues = z.infer<typeof updateUserSchema>;

const UsersPage: React.FC = () => {
    // ── State ───────────────────────────────────────────────
    const [users, setUsers] = useState<User[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [isLoadingRoles, setIsLoadingRoles] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalUsers, setTotalUsers] = useState(0);
    const [perPage] = useState(15);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

    // Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    const createForm = useForm<CreateFormValues>({
        resolver: zodResolver(createUserSchema),
    });

    const updateForm = useForm<UpdateFormValues>({
        resolver: zodResolver(updateUserSchema),
    });

    // ── Fetch data ──────────────────────────────────────────
    const fetchUsers = useCallback(
        async (filters: UsersFilters = {}) => {
            setIsLoading(true);
            const result = await getUsers({
                page: filters.page ?? currentPage,
                per_page: perPage,
                q: 'q' in filters ? filters.q : (searchQuery || undefined),
                status: 'status' in filters ? filters.status : (statusFilter || undefined),
            });

            if (result.ok) {
                setUsers(result.data.data);
                setTotalPages(result.data.meta.last_page);
                setTotalUsers(result.data.meta.total);
                setCurrentPage(result.data.meta.current_page);
            } else {
                toast.error(result.error.message);
            }
            setIsLoading(false);
        },
        [currentPage, perPage, searchQuery, statusFilter],
    );

    useEffect(() => {
        fetchUsers();
        // Load roles for dropdown
        setIsLoadingRoles(true);
        getAllRoles().then((res) => {
            if (res.ok) setRoles(res.data.data);
            setIsLoadingRoles(false);
        });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Debounced search
    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        if (searchTimeout) clearTimeout(searchTimeout);
        const timeout = setTimeout(() => {
            setCurrentPage(1);
            fetchUsers({ q: value || undefined, page: 1 });
        }, 400);
        setSearchTimeout(timeout);
    };

    const handleStatusFilter = (value: string) => {
        setStatusFilter(value);
        setCurrentPage(1);
        fetchUsers({ status: value || undefined, page: 1 });
    };

    // ── Table ───────────────────────────────────────────────
    const columns: ColumnDef<User>[] = [
        {
            accessorKey: 'name',
            header: 'Name',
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
        },
        {
            accessorKey: 'role',
            header: 'Role',
            cell: ({ getValue }) => (
                <span className="text-[#C9A84C]">{(getValue() as string) || '—'}</span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ getValue }) => (
                <Badge variant={getValue() === 'active' ? 'active' : 'suspended'}>
                    {getValue() as string}
                </Badge>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                <div className="flex space-x-2">
                    <Tooltip content="Edit user">
                        <button
                            onClick={() => handleEdit(row.original)}
                            className="text-[#C9A84C] transition-colors hover:text-[#C9A84C]/80 cursor-pointer"
                        >
                            <Edit size={18} />
                        </button>
                    </Tooltip>
                    <Tooltip content="Delete user">
                        <button
                            onClick={() => handleDelete(row.original.id)}
                            className="text-red-400 transition-colors hover:text-red-500 cursor-pointer"
                        >
                            <Trash2 size={18} />
                        </button>
                    </Tooltip>
                </div>
            ),
        },
    ];

    // eslint-disable-next-line
    const table = useReactTable({
        data: users,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    // ── Handlers ────────────────────────────────────────────
    const handleEdit = (user: User) => {
        setEditingUser(user);
        updateForm.reset({
            name: user.name,
            email: user.email,
            username: user.username ?? '',
            role: user.role ?? '',
            status: user.status,
        });
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        const result = await deleteUser(id);
        if (result.ok) {
            toast.success('User deleted successfully');
            fetchUsers();
        } else {
            toast.error(result.error.message);
        }
    };

    const handleCreate = () => {
        setEditingUser(null);
        createForm.reset({ name: '', email: '', username: '', password: '', role: '' });
        setIsModalOpen(true);
    };

    const onCreateSubmit = async (data: CreateFormValues) => {
        setIsSubmitting(true);
        const payload: Parameters<typeof createUser>[0] = {
            name: data.name,
            email: data.email,
            password: data.password,
            role: data.role || undefined,
        };
        if (data.username && data.username.trim() !== '') {
            payload.username = data.username.trim();
        }

        const result = await createUser(payload);

        if (result.ok) {
            toast.success('User created successfully');
            setIsModalOpen(false);
            fetchUsers();
        } else {
            if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                Object.entries(result.error.details).forEach(([field, msgs]) => {
                    if (field in createUserSchema.shape) {
                        createForm.setError(field as keyof CreateFormValues, { message: msgs[0] });
                    }
                });
            } else {
                toast.error(result.error.message);
            }
        }
        setIsSubmitting(false);
    };

    const onUpdateSubmit = async (data: UpdateFormValues) => {
        if (!editingUser) return;
        setIsSubmitting(true);
        const payload: Parameters<typeof updateUser>[1] = {
            name: data.name,
            email: data.email,
            role: data.role || undefined,
            status: data.status || undefined,
        };
        if (data.username && data.username.trim() !== '') {
            payload.username = data.username.trim();
        }

        const result = await updateUser(editingUser.id, payload);

        if (result.ok) {
            toast.success('User updated successfully');
            setIsModalOpen(false);
            fetchUsers();
        } else {
            if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                Object.entries(result.error.details).forEach(([field, msgs]) => {
                    if (field in updateUserSchema.shape) {
                        updateForm.setError(field as keyof UpdateFormValues, { message: msgs[0] });
                    }
                });
            } else {
                toast.error(result.error.message);
            }
        }
        setIsSubmitting(false);
    };

    return (
        <div>
            <div className="mb-8 flex items-center justify-between">
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Users Management</h1>
                <Button variant="gold" onClick={handleCreate}>
                    <Plus size={20} className="mr-2" />
                    Create User
                </Button>
            </div>

            {/* Filters */}
            <div className="glass-card mb-6 border-[#C9A84C]/20 p-6">
                <div className="flex flex-wrap gap-4">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]" size={20} />
                        <input
                            type="text"
                            placeholder="Search by name, email, or username..."
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="kf-input !pl-10"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => handleStatusFilter(e.target.value)}
                        className="kf-input !w-48 appearance-none cursor-pointer"
                    >
                        <option value="">All Status</option>
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                    </select>
                </div>
            </div>

            {/* Table */}
            <div className="glass-card overflow-hidden border-[#C9A84C]/20">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b border-[#C9A84C]/20 bg-[#080C10]/50">
                            <tr>
                                {table.getHeaderGroups()[0].headers.map((header) => (
                                    <th
                                        key={header.id}
                                        className="px-6 py-4 text-left text-sm font-semibold text-[#F0EDE6]"
                                    >
                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={columns.length} className="px-6 py-12 text-center text-[#7A8394]">
                                        Loading...
                                    </td>
                                </tr>
                            ) : users.length === 0 ? (
                                <tr>
                                    <td colSpan={columns.length} className="px-6 py-12 text-center text-[#7A8394]">
                                        No users found.
                                    </td>
                                </tr>
                            ) : (
                                table.getRowModel().rows.map((row, index) => (
                                    <tr
                                        key={row.id}
                                        className={`transition-all hover:bg-[#C9A84C]/5 ${index % 2 === 0 ? 'bg-transparent' : 'bg-[#080C10]/30'}`}
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <td key={cell.id} className="px-6 py-4 text-sm text-[#F0EDE6]">
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between border-t border-[#C9A84C]/20 p-4">
                    <p className="text-sm text-[#7A8394]">
                        {totalUsers > 0
                            ? `Page ${currentPage} of ${totalPages} — ${totalUsers} total users`
                            : 'No results'}
                    </p>
                    <div className="flex space-x-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const p = currentPage - 1;
                                setCurrentPage(p);
                                fetchUsers({ page: p });
                            }}
                            disabled={currentPage <= 1}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Previous
                        </Button>
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const p = currentPage + 1;
                                setCurrentPage(p);
                                fetchUsers({ page: p });
                            }}
                            disabled={currentPage >= totalPages}
                        >
                            Next
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Create / Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingUser ? 'Edit User' : 'Create User'}
            >
                {editingUser ? (
                    <form onSubmit={updateForm.handleSubmit(onUpdateSubmit)} className="space-y-4">
                        <Input label="Name" error={updateForm.formState.errors.name?.message} {...updateForm.register('name')} />
                        <Input label="Email" type="email" error={updateForm.formState.errors.email?.message} {...updateForm.register('email')} />
                        <Input label="Username" error={updateForm.formState.errors.username?.message} {...updateForm.register('username')} />
                        <Select
                            label="Role"
                            error={updateForm.formState.errors.role?.message}
                            isLoading={isLoadingRoles}
                            options={roles.map((r) => ({ label: r.name, value: r.name }))}
                            {...updateForm.register('role')}
                        />
                        <Select
                            label="Status"
                            options={[
                                { label: 'Active', value: 'active' },
                                { label: 'Suspended', value: 'suspended' },
                            ]}
                            {...updateForm.register('status')}
                        />
                        <div className="flex justify-end space-x-3">
                            <Button variant="outline-gold" type="button" onClick={() => setIsModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button variant="gold" type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Saving...' : 'Update'}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                        <Input label="Name" error={createForm.formState.errors.name?.message} {...createForm.register('name')} />
                        <Input label="Email" type="email" error={createForm.formState.errors.email?.message} {...createForm.register('email')} />
                        <Input label="Username" error={createForm.formState.errors.username?.message} {...createForm.register('username')} />
                        <Input label="Password" type="password" error={createForm.formState.errors.password?.message} {...createForm.register('password')} />
                        <Select
                            label="Role"
                            error={createForm.formState.errors.role?.message}
                            isLoading={isLoadingRoles}
                            options={roles.map((r) => ({ label: r.name, value: r.name }))}
                            {...createForm.register('role')}
                        />
                        <div className="flex justify-end space-x-3">
                            <Button variant="outline-gold" type="button" onClick={() => setIsModalOpen(false)}>
                                Cancel
                            </Button>
                            <Button variant="gold" type="submit" disabled={isSubmitting}>
                                {isSubmitting ? 'Creating...' : 'Create'}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};

export default UsersPage;
