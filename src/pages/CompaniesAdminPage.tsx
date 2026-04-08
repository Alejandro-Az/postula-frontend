// src/pages/CompaniesAdminPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
} from '@tanstack/react-table'
import type { ColumnDef } from '@tanstack/react-table'
import {
    BadgeCheck,
    ChevronLeft,
    ChevronRight,
    Edit,
    Eye,
    Loader2,
    Plus,
    Search,
    ShieldCheck,
    ShieldOff,
    Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { showApiError } from '@/lib/utils/apiErrors'

import Badge from '@/components/ui/Badge'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'
import TableSkeleton from '@/components/feedback/TableSkeleton'
import Tooltip from '@/components/ui/Tooltip'
import { hasPermission } from '@/lib/permissions'
import useAuthStore from '@/lib/store/authStore'

import {
    createCompany,
    getCompanies,
    updateCompany,
    verifyCompany,
    toggleCompanyStatus,
    deleteCompany,
    type AdminCompany,
    type CompanyAdminStatus,
} from '@/lib/api/admin/companiesAdminApi'

const perPage = 15

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const createCompanySchema = z
    .object({
        name: z.string().min(2, 'Mínimo 2 caracteres'),
        email: z.string().email('Email inválido'),
        company_name: z.string().min(2, 'Mínimo 2 caracteres'),
        password: z.string().min(8, 'Mínimo 8 caracteres'),
        password_confirmation: z.string().min(1, 'Campo requerido'),
    })
    .refine((d) => d.password === d.password_confirmation, {
        message: 'Las contraseñas no coinciden',
        path: ['password_confirmation'],
    })

type CreateCompanyFormValues = z.infer<typeof createCompanySchema>

const editSchema = z.object({
    name: z.string().min(2).optional().or(z.literal('')),
    industry: z.string().optional().or(z.literal('')),
    size: z.string().optional().or(z.literal('')),
    description: z.string().optional().or(z.literal('')),
    website: z.string().url().optional().or(z.literal('')),
    mission: z.string().optional().or(z.literal('')),
    vision: z.string().optional().or(z.literal('')),
})

type EditFormValues = z.infer<typeof editSchema>

const CompaniesAdminPage: React.FC = () => {
    const permissions = useAuthStore((s) => s.permissions)

    const [items, setItems] = useState<AdminCompany[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [total, setTotal] = useState(0)

    const [searchQuery, setSearchQuery] = useState('')
    const [verifiedFilter, setVerifiedFilter] = useState<'true' | 'false' | ''>('')


    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)

    const [createModalOpen, setCreateModalOpen] = useState(false)
    const [isCreating, setIsCreating] = useState(false)
    const [viewingItem, setViewingItem] = useState<AdminCompany | null>(null)
    const [editingItem, setEditingItem] = useState<AdminCompany | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const createForm = useForm<CreateCompanyFormValues>({
        resolver: zodResolver(createCompanySchema),
        defaultValues: { name: '', email: '', company_name: '', password: '', password_confirmation: '' },
    })
    const [verifyingId, setVerifyingId] = useState<string | null>(null)
    const [togglingId, setTogglingId] = useState<string | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const editForm = useForm<EditFormValues>({
        resolver: zodResolver(editSchema),
        defaultValues: {
            name: '',
            industry: '',
            size: '',
            description: '',
            website: '',
            mission: '',
            vision: '',
        },
    })

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current)
            }
        }
    }, [])

    const fetchItems = useCallback(
        async (
            pageOverride?: number,
            qOverride?: string,
            verifiedOverride?: 'true' | 'false' | ''
        ) => {
            const targetPage = pageOverride ?? currentPage
            const targetQ = qOverride !== undefined ? qOverride : searchQuery
            const targetVerified = verifiedOverride !== undefined ? verifiedOverride : verifiedFilter

            setIsLoading(true)

            try {
                const params: Record<string, string | number | boolean | undefined> = {
                    page: targetPage,
                    per_page: perPage,
                }
                if (targetQ) params.q = targetQ
                if (targetVerified !== '') params.is_verified = targetVerified === 'true'

                const result = await getCompanies(params)

                if (!result.ok) {
                    showApiError(result.error, 'Error al cargar las empresas')
                    return
                }

                setItems(result.data.data)
                setCurrentPage(result.data.meta.current_page)
                setTotalPages(result.data.meta.last_page)
                setTotal(result.data.meta.total)
            } finally {
                setIsLoading(false)
            }
        },
        [currentPage, searchQuery, verifiedFilter],
    )

    useEffect(() => {
        void fetchItems()
    }, [fetchItems])

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current)
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value)
            setCurrentPage(1)
            void fetchItems(1, value, verifiedFilter)
        }, 300)
    }

    const handleVerifiedFilterChange = (value: 'true' | 'false' | '') => {
        setVerifiedFilter(value)
        setCurrentPage(1)
        void fetchItems(1, searchQuery, value)
    }

    const handleView = useCallback((company: AdminCompany) => {
        setViewingItem(company)
    }, [])

    const handleEdit = useCallback((company: AdminCompany) => {
        setEditingItem(company)
        editForm.reset({
            name: company.name,
            industry: company.industry ?? '',
            size: company.size ?? '',
            description: company.description ?? '',
            website: company.website ?? '',
            mission: company.mission ?? '',
            vision: company.vision ?? '',
        })
    }, [editForm])

    const handleVerify = useCallback(async (id: string) => {
        setVerifyingId(id)
        try {
            const result = await verifyCompany(id)
            if (!result.ok) {
                showApiError(result.error, 'Error al actualizar verificacion')
                return
            }
            setItems((prev) =>
                prev.map((c) =>
                    c.id === id ? { ...c, is_verified: !c.is_verified } : c,
                ),
            )
            toast.success('Verificación actualizada.')
        } finally {
            setVerifyingId(null)
        }
    }, [])

    const handleToggleStatus = useCallback(async (id: string) => {
        setTogglingId(id)
        try {
            const result = await toggleCompanyStatus(id)
            if (!result.ok) {
                showApiError(result.error, 'Error al cambiar el estado')
                return
            }
            setItems((prev) =>
                prev.map((c) =>
                    c.id === id ? { ...c, user: { ...c.user, status: c.user.status === 'active' ? 'suspended' : 'active' } }
                        : c,
                ),
            )
            toast.success('Estado actualizado.')
        } finally {
            setTogglingId(null)
        }
    }, [])

    const handleDelete = useCallback(async (id: string) => {
        const confirmed = window.confirm(
            '¿Eliminar esta empresa? Esta accion no se puede deshacer.',
        )
        if (!confirmed) return

        setDeletingId(id)
        try {
            const result = await deleteCompany(id)
            if (!result.ok) {
                showApiError(result.error, 'Error al eliminar la empresa')
                return
            }
            toast.success('Empresa eliminada.')
            await fetchItems()
        } finally {
            setDeletingId(null)
        }
    }, [fetchItems])

    const onCreateSubmit = async (data: CreateCompanyFormValues) => {
        setIsCreating(true)
        try {
            const result = await createCompany({
                name: data.name.trim(),
                email: data.email.trim(),
                company_name: data.company_name.trim(),
                password: data.password,
                password_confirmation: data.password_confirmation,
            })
            if (!result.ok) {
                showApiError(result.error, 'Error al crear la empresa')
                return
            }
            toast.success('Empresa creada.')
            setCreateModalOpen(false)
            createForm.reset()
            await fetchItems()
        } finally {
            setIsCreating(false)
        }
    }

    const onEditSubmit = async (data: EditFormValues) => {
        if (!editingItem) return
        setIsSubmitting(true)
        try {
            const result = await updateCompany(editingItem.id, {
                name: data.name?.trim() || undefined,
                industry: data.industry?.trim() || null,
                size: data.size?.trim() || null,
                description: data.description?.trim() || null,
                website: data.website?.trim() || null,
                mission: data.mission?.trim() || null,
                vision: data.vision?.trim() || null,
            })
            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    showApiError(result.error, 'Error de validacion')
                    return
                }
                showApiError(result.error, 'Error al guardar')
                return
            }
            toast.success('Empresa actualizada.')
            setEditingItem(null)
            editForm.reset()
            await fetchItems()
        } finally {
            setIsSubmitting(false)
        }
    }

    const columns = useMemo<ColumnDef<AdminCompany>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Empresa',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                        <p className="text-xs text-[#7A8394]">{row.original.user.email}</p>
                    </div>
                ),
            },
            {
                accessorKey: 'industry',
                header: 'Industria',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {(getValue() as string | null) || '—'}
                    </span>
                ),
            },
            {
                accessorKey: 'size',
                header: 'Tamano',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {(getValue() as string | null) || '—'}
                    </span>
                ),
            },
            {
                accessorKey: 'is_verified',
                header: 'Verificada',
                cell: ({ getValue }) => {
                    const val = getValue() as boolean
                    return val ? (
                        <Badge variant="active">Verificada</Badge>
                    ) : (
                        <Badge variant="warning">Sin verificar</Badge>
                    )
                },
            },
            {
                id: 'registered_at',
                header: 'Registro',
                accessorFn: (row) => row.user.registered_at,
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">{formatDate(getValue() as string)}</span>
                ),
            },
            {
                id: 'strike_count',
                header: 'Strikes',
                accessorFn: (row) => row.user.strike_count,
                cell: ({ getValue }) => {
                    const strikes = (getValue() as number) || 0
                    if (strikes >= 3) {
                        return <Badge variant="suspended">{strikes} strikes</Badge>
                    }
                    if (strikes > 0) {
                        return <Badge variant="warning">{strikes} strikes</Badge>
                    }
                    return <span className="text-[#7A8394]">-</span>
                },
            },
            {
                id: 'status',
                header: 'Status',
                accessorFn: (row) => row.user.status,
                cell: ({ getValue }) => {
                    const status = getValue() as CompanyAdminStatus
                    return status === 'active' ? (
                        <Badge variant="active">Activo</Badge>
                    ) : (
                        <Badge variant="suspended">Suspendida</Badge>
                    )
                },
            },
            {
                id: 'actions',
                header: 'Acciones',
                cell: ({ row }) => {
                    const company = row.original
                    const isVerifying = verifyingId === company.id
                    const isToggling = togglingId === company.id
                    const isDeleting = deletingId === company.id

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content="Ver perfil">
                                <button
                                    type="button"
                                    aria-label="Ver perfil"
                                    onClick={() => handleView(company)}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Eye size={18} />
                                </button>
                            </Tooltip>

                            {hasPermission(permissions, 'postula.companies.edit') && (
                                <Tooltip content="Editar">
                                    <button
                                        type="button"
                                        aria-label="Editar"
                                        onClick={() => handleEdit(company)}
                                        className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                    >
                                        <Edit size={18} />
                                    </button>
                                </Tooltip>
                            )}

                            {hasPermission(permissions, 'postula.companies.verify') && (
                                <Tooltip
                                    content={
                                        company.is_verified ? 'Quitar verificacion' : 'Verificar'
                                    }
                                >
                                    <button
                                        type="button"
                                        aria-label={
                                            company.is_verified ? 'Quitar verificacion' : 'Verificar'
                                        }
                                        onClick={() => void handleVerify(company.id)}
                                        disabled={isVerifying}
                                        className={`cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                                            company.is_verified
                                                ? 'text-[#7A8394] hover:text-[#F0EDE6]'
                                                : 'text-[#C9A84C] hover:text-[#E5C56B]'
                                        }`}
                                    >
                                        {isVerifying ? (
                                            <Loader2 size={18} className="animate-spin" />
                                        ) : (
                                            <BadgeCheck size={18} />
                                        )}
                                    </button>
                                </Tooltip>
                            )}

                            {hasPermission(permissions, 'postula.companies.suspend') && (
                                company.user.status === 'active' ? (
                                    <Tooltip content="Suspender">
                                        <button
                                            type="button"
                                            aria-label="Suspender"
                                            onClick={() => void handleToggleStatus(company.id)}
                                            disabled={isToggling}
                                            className="cursor-pointer text-yellow-400 transition-colors hover:text-yellow-300 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isToggling ? (
                                                <Loader2 size={18} className="animate-spin" />
                                            ) : (
                                                <ShieldOff size={18} />
                                            )}
                                        </button>
                                    </Tooltip>
                                ) : (
                                    <Tooltip content="Activar">
                                        <button
                                            type="button"
                                            aria-label="Activar"
                                            onClick={() => void handleToggleStatus(company.id)}
                                            disabled={isToggling}
                                            className="cursor-pointer text-green-400 transition-colors hover:text-green-300 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isToggling ? (
                                                <Loader2 size={18} className="animate-spin" />
                                            ) : (
                                                <ShieldCheck size={18} />
                                            )}
                                        </button>
                                    </Tooltip>
                                )
                            )}

                            {hasPermission(permissions, 'postula.companies.delete') && (
                                <Tooltip content="Eliminar">
                                    <button
                                        type="button"
                                        aria-label="Eliminar"
                                        onClick={() => void handleDelete(company.id)}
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
                            )}
                        </div>
                    )
                },
            },
        ],
        [
            permissions,
            verifyingId,
            togglingId,
            deletingId,
            handleView,
            handleEdit,
            handleVerify,
            handleToggleStatus,
            handleDelete,
        ],
    )

    const table = useReactTable({
        data: items,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    })

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Empresas</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        Gestion de cuentas de empresa en la plataforma
                    </p>
                </div>
                {hasPermission(permissions, 'postula.companies.create') && (
                    <Button variant="gold" onClick={() => setCreateModalOpen(true)}>
                        <Plus size={16} className="mr-2" />
                        Nueva empresa
                    </Button>
                )}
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
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder="Buscar por nombre o email..."
                            className="kf-input !pl-10"
                        />
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={verifiedFilter}
                            onChange={(e) =>
                                handleVerifiedFilterChange(
                                    (e.target.value || '') as 'true' | 'false' | '',
                                )
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todas</option>
                            <option value="true">Verificadas</option>
                            <option value="false">Sin verificar</option>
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
                            {isLoading ? (
                                <tr>
                                    <td colSpan={columns.length} className="p-0">
                                        <TableSkeleton
                                            rows={5}
                                            columns={columns.length}
                                            srLabel="Cargando empresas..."
                                        />
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No hay empresas para mostrar
                                    </td>
                                </tr>
                            ) : (
                                table.getRowModel().rows.map((row, index) => (
                                    <tr
                                        key={row.id}
                                        className={`transition-colors hover:bg-[#C9A84C]/5 ${
                                            index % 2 === 0 ? 'bg-transparent' : 'bg-[#080C10]/25'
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
                        {total > 0
                            ? `${total} empresas · Pagina ${currentPage} de ${totalPages}`
                            : 'Sin resultados'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const prev = Math.max(1, currentPage - 1)
                                setCurrentPage(prev)
                                void fetchItems(prev)
                            }}
                            disabled={currentPage <= 1 || isLoading}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Anterior
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const next = Math.min(totalPages, currentPage + 1)
                                setCurrentPage(next)
                                void fetchItems(next)
                            }}
                            disabled={currentPage >= totalPages || isLoading}
                        >
                            Siguiente
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Crear empresa modal */}
            <Modal
                isOpen={createModalOpen}
                onClose={() => {
                    setCreateModalOpen(false)
                    createForm.reset()
                }}
                title="Nueva empresa"
                size="md"
            >
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                    <Input
                        label="Nombre del representante"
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
                        label="Nombre de la empresa"
                        error={createForm.formState.errors.company_name?.message}
                        {...createForm.register('company_name')}
                    />
                    <Input
                        label="Contraseña"
                        type="password"
                        error={createForm.formState.errors.password?.message}
                        {...createForm.register('password')}
                    />
                    <Input
                        label="Confirmar contraseña"
                        type="password"
                        error={createForm.formState.errors.password_confirmation?.message}
                        {...createForm.register('password_confirmation')}
                    />
                    <div className="flex justify-end gap-3 pt-2">
                        <Button
                            type="button"
                            variant="outline-gold"
                            onClick={() => {
                                setCreateModalOpen(false)
                                createForm.reset()
                            }}
                            disabled={isCreating}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" variant="gold" disabled={isCreating}>
                            {isCreating ? (
                                <>
                                    <Loader2 size={16} className="mr-2 animate-spin" />
                                    Creando...
                                </>
                            ) : (
                                'Crear empresa'
                            )}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Ver perfil modal */}
            <Modal
                isOpen={viewingItem !== null}
                onClose={() => setViewingItem(null)}
                title="Perfil de empresa"
                size="md"
            >
                {viewingItem && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Nombre
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingItem.name}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Email representante
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingItem.user.email}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Industria
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingItem.industry || '—'}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Tamano
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingItem.size || '—'}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Verificada
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingItem.is_verified ? 'Si' : 'No'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Sitio web
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingItem.website || '—'}</p>
                            </div>
                        </div>

                        {viewingItem.description && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Descripción
                                </p>
                                <p className="mt-1 text-sm text-[#F0EDE6]">
                                    {viewingItem.description.slice(0, 200)}
                                    {viewingItem.description.length > 200 ? '…' : ''}
                                </p>
                            </div>
                        )}

                        {viewingItem.mission && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Mision
                                </p>
                                <p className="mt-1 text-sm text-[#F0EDE6]">{viewingItem.mission}</p>
                            </div>
                        )}

                        {viewingItem.vision && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Vision
                                </p>
                                <p className="mt-1 text-sm text-[#F0EDE6]">{viewingItem.vision}</p>
                            </div>
                        )}

                        <div className="flex justify-end pt-2">
                            <Button
                                variant="outline-gold"
                                onClick={() => setViewingItem(null)}
                            >
                                Cerrar
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Editar modal */}
            <Modal
                isOpen={editingItem !== null}
                onClose={() => {
                    setEditingItem(null)
                    editForm.reset()
                }}
                title="Editar empresa"
                size="md"
            >
                {editingItem && (
                    <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                        <Input
                            label="Nombre"
                            error={editForm.formState.errors.name?.message}
                            {...editForm.register('name')}
                        />

                        <Input
                            label="Industria"
                            error={editForm.formState.errors.industry?.message}
                            {...editForm.register('industry')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                Tamano
                            </label>
                            <select
                                className="kf-input cursor-pointer appearance-none"
                                {...editForm.register('size')}
                            >
                                <option value="">Sin especificar</option>
                                <option value="1-10">1-10</option>
                                <option value="11-50">11-50</option>
                                <option value="51-200">51-200</option>
                                <option value="201-500">201-500</option>
                                <option value="500+">500+</option>
                            </select>
                        </div>

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                Descripción
                            </label>
                            <textarea
                                className="kf-input resize-none"
                                rows={3}
                                {...editForm.register('description')}
                            />
                            {editForm.formState.errors.description?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {editForm.formState.errors.description.message}
                                </p>
                            )}
                        </div>

                        <Input
                            label="Sitio web"
                            type="url"
                            error={editForm.formState.errors.website?.message}
                            {...editForm.register('website')}
                        />

                        <Input
                            label="Mision"
                            error={editForm.formState.errors.mission?.message}
                            {...editForm.register('mission')}
                        />

                        <Input
                            label="Vision"
                            error={editForm.formState.errors.vision?.message}
                            {...editForm.register('vision')}
                        />

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={() => {
                                    setEditingItem(null)
                                    editForm.reset()
                                }}
                                disabled={isSubmitting}
                            >
                                Cancelar
                            </Button>

                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 size={16} className="mr-2 animate-spin" />
                                        Guardando...
                                    </>
                                ) : (
                                    'Guardar'
                                )}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    )
}

export default CompaniesAdminPage





