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
    createCandidate,
    getCandidates,
    getCandidate,
    updateCandidate,
    toggleCandidateStatus,
    deleteCandidate,
    type AdminCandidate,
    type CandidateAdminStatus,
} from '@/lib/api/admin/candidatesAdminApi'

const perPage = 15

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

const createSchema = z
    .object({
        name: z.string().min(2, 'Mínimo 2 caracteres'),
        email: z.string().email('Email inválido'),
        password: z.string().min(8, 'Mínimo 8 caracteres'),
        password_confirmation: z.string().min(1, 'Campo requerido'),
    })
    .refine((d) => d.password === d.password_confirmation, {
        message: 'Las contraseñas no coinciden',
        path: ['password_confirmation'],
    })

type CreateFormValues = z.infer<typeof createSchema>

const editSchema = z.object({
    name: z.string().min(2, 'Minimo 2 caracteres'),
    email: z.string().email('Email invalido'),
})

type EditFormValues = z.infer<typeof editSchema>

const CandidatesAdminPage: React.FC = () => {
    const permissions = useAuthStore((s) => s.permissions)

    const [items, setItems] = useState<AdminCandidate[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [total, setTotal] = useState(0)

    const [searchQuery, setSearchQuery] = useState('')
    const [openToWorkFilter, setOpenToWorkFilter] = useState<'true' | 'false' | ''>('')
    const [statusFilter, setStatusFilter] = useState<CandidateAdminStatus | ''>('')

    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)

    const [createModalOpen, setCreateModalOpen] = useState(false)
    const [isCreating, setIsCreating] = useState(false)
    const [viewingItem, setViewingItem] = useState<AdminCandidate | null>(null)
    const [viewLoading, setViewLoading] = useState(false)
    const [editingItem, setEditingItem] = useState<AdminCandidate | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const createForm = useForm<CreateFormValues>({
        resolver: zodResolver(createSchema),
        defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
    })
    const [togglingId, setTogglingId] = useState<string | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const editForm = useForm<EditFormValues>({
        resolver: zodResolver(editSchema),
        defaultValues: { name: '', email: '' },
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
            openToWorkOverride?: 'true' | 'false' | '',
            statusOverride?: CandidateAdminStatus | '',
        ) => {
            const targetPage = pageOverride ?? currentPage
            const targetQ = qOverride !== undefined ? qOverride : searchQuery
            const targetOpenToWork =
                openToWorkOverride !== undefined ? openToWorkOverride : openToWorkFilter
            const targetStatus = statusOverride !== undefined ? statusOverride : statusFilter

            setIsLoading(true)

            try {
                const params: Record<string, string | number | boolean | undefined> = {
                    page: targetPage,
                    per_page: perPage,
                }
                if (targetQ) params.q = targetQ
                if (targetOpenToWork !== '') params.is_open_to_work = targetOpenToWork === 'true'
                if (targetStatus) params.status = targetStatus

                const result = await getCandidates(params)

                if (!result.ok) {
                    showApiError(result.error, 'Error al cargar los candidatos')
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
        [currentPage, searchQuery, openToWorkFilter, statusFilter],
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
            void fetchItems(1, value, openToWorkFilter, statusFilter)
        }, 300)
    }

    const handleOpenToWorkChange = (value: 'true' | 'false' | '') => {
        setOpenToWorkFilter(value)
        setCurrentPage(1)
        void fetchItems(1, searchQuery, value, statusFilter)
    }

    const handleStatusFilterChange = (value: CandidateAdminStatus | '') => {
        setStatusFilter(value)
        setCurrentPage(1)
        void fetchItems(1, searchQuery, openToWorkFilter, value)
    }

    const handleView = useCallback(async (id: string) => {
        setViewLoading(true)
        setViewingItem(null)

        try {
            const result = await getCandidate(id)
            if (!result.ok) {
                showApiError(result.error, 'Error al cargar el perfil')
                return
            }
            setViewingItem(result.data)
        } finally {
            setViewLoading(false)
        }
    }, [])

    const handleEdit = useCallback((candidate: AdminCandidate) => {
        setEditingItem(candidate)
        editForm.reset({
            name: candidate.name,
            email: candidate.email,
        })
    }, [editForm])

    const handleToggleStatus = useCallback(async (id: string) => {
        setTogglingId(id)

        try {
            const result = await toggleCandidateStatus(id)
            if (!result.ok) {
                showApiError(result.error, 'Error al cambiar el estado')
                return
            }

            setItems((prev) =>
                prev.map((candidate) =>
                    candidate.id === id
                        ? {
                            ...candidate,
                            status: candidate.status === 'active' ? 'suspended' : 'active',
                        }
                        : candidate,
                ),
            )
            toast.success('Estado actualizado.')
        } finally {
            setTogglingId(null)
        }
    }, [])

    const handleDelete = useCallback(async (id: string) => {
        const confirmed = window.confirm(
            'Eliminar la cuenta de este candidato? Esta accion no se puede deshacer.',
        )
        if (!confirmed) return

        setDeletingId(id)

        try {
            const result = await deleteCandidate(id)
            if (!result.ok) {
                showApiError(result.error, 'Error al eliminar el candidato')
                return
            }

            toast.success('Candidato eliminado.')
            await fetchItems()
        } finally {
            setDeletingId(null)
        }
    }, [fetchItems])

    const onCreateSubmit = async (data: CreateFormValues) => {
        setIsCreating(true)
        try {
            const result = await createCandidate({
                name: data.name.trim(),
                email: data.email.trim(),
                password: data.password,
                password_confirmation: data.password_confirmation,
            })
            if (!result.ok) {
                showApiError(result.error, 'Error al crear el candidato')
                return
            }
            toast.success('Candidato creado.')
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
            const result = await updateCandidate(editingItem.id, {
                name: data.name.trim(),
                email: data.email.trim(),
            })

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR') {
                    showApiError(result.error, 'Error de validacion')
                    return
                }
                showApiError(result.error, 'Error al guardar')
                return
            }

            toast.success('Candidato actualizado.')
            setEditingItem(null)
            editForm.reset()
            await fetchItems()
        } finally {
            setIsSubmitting(false)
        }
    }

    const columns = useMemo<ColumnDef<AdminCandidate>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Candidato',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                        <p className="text-xs text-[#7A8394]">{row.original.email}</p>
                    </div>
                ),
            },
            {
                id: 'seniority_level',
                header: 'Seniority',
                accessorFn: (row) => row.profile?.seniority_level ?? null,
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">{(getValue() as string | null) || '-'}</span>
                ),
            },
            {
                id: 'is_open_to_work',
                header: 'Abierto a ofertas',
                accessorFn: (row) => row.profile?.is_open_to_work ?? false,
                cell: ({ getValue }) =>
                    getValue() ? (
                        <Badge variant="active">Si</Badge>
                    ) : (
                        <Badge variant="warning">No</Badge>
                    ),
            },
            {
                id: 'has_cv',
                header: 'CV',
                accessorFn: (row) => row.profile?.has_cv ?? false,
                cell: ({ getValue }) =>
                    getValue() ? (
                        <Badge variant="info">Tiene CV</Badge>
                    ) : (
                        <Badge variant="warning">Sin CV</Badge>
                    ),
            },
            {
                accessorKey: 'registered_at',
                header: 'Registro',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">{formatDate(getValue() as string)}</span>
                ),
            },
            {
                accessorKey: 'strike_count',
                header: 'Strikes',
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
                accessorKey: 'status',
                header: 'Status',
                cell: ({ getValue }) => {
                    const status = getValue() as CandidateAdminStatus
                    return status === 'active' ? (
                        <Badge variant="active">Activo</Badge>
                    ) : (
                        <Badge variant="suspended">Suspendido</Badge>
                    )
                },
            },
            {
                id: 'actions',
                header: 'Acciones',
                cell: ({ row }) => {
                    const candidate = row.original
                    const isToggling = togglingId === candidate.id
                    const isDeleting = deletingId === candidate.id

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content="Ver perfil">
                                <button
                                    type="button"
                                    aria-label="Ver perfil"
                                    onClick={() => void handleView(candidate.id)}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Eye size={18} />
                                </button>
                            </Tooltip>

                            {hasPermission(permissions, 'postula.candidates.edit') && (
                                <Tooltip content="Editar">
                                    <button
                                        type="button"
                                        aria-label="Editar"
                                        onClick={() => handleEdit(candidate)}
                                        className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                    >
                                        <Edit size={18} />
                                    </button>
                                </Tooltip>
                            )}

                            {hasPermission(permissions, 'postula.candidates.suspend') && (
                                candidate.status === 'active' ? (
                                    <Tooltip content="Suspender">
                                        <button
                                            type="button"
                                            aria-label="Suspender"
                                            onClick={() => void handleToggleStatus(candidate.id)}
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
                                            onClick={() => void handleToggleStatus(candidate.id)}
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

                            {hasPermission(permissions, 'postula.candidates.delete') && (
                                <Tooltip content="Eliminar">
                                    <button
                                        type="button"
                                        aria-label="Eliminar"
                                        onClick={() => void handleDelete(candidate.id)}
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
        [permissions, togglingId, deletingId, handleView, handleEdit, handleToggleStatus, handleDelete],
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
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Candidatos</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        Gestion de cuentas de candidatos en la plataforma
                    </p>
                </div>
                {hasPermission(permissions, 'postula.candidates.create') && (
                    <Button variant="gold" onClick={() => setCreateModalOpen(true)}>
                        <Plus size={16} className="mr-2" />
                        Nuevo candidato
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
                            onChange={(event) => handleSearchChange(event.target.value)}
                            placeholder="Buscar por nombre o email..."
                            className="kf-input !pl-10"
                        />
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={openToWorkFilter}
                            onChange={(event) =>
                                handleOpenToWorkChange(
                                    (event.target.value || '') as 'true' | 'false' | '',
                                )
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todos</option>
                            <option value="true">Abiertos a trabajo</option>
                            <option value="false">No disponibles</option>
                        </select>
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                handleStatusFilterChange(
                                    (event.target.value || '') as CandidateAdminStatus | '',
                                )
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todos</option>
                            <option value="active">Activos</option>
                            <option value="suspended">Suspendidos</option>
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
                                            srLabel="Cargando candidatos..."
                                        />
                                    </td>
                                </tr>
                            ) : items.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No hay candidatos para mostrar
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
                            ? `${total} candidatos · Pagina ${currentPage} de ${totalPages}`
                            : 'Sin resultados'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const previousPage = Math.max(1, currentPage - 1)
                                setCurrentPage(previousPage)
                                void fetchItems(previousPage)
                            }}
                            disabled={currentPage <= 1 || isLoading}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Anterior
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const nextPage = Math.min(totalPages, currentPage + 1)
                                setCurrentPage(nextPage)
                                void fetchItems(nextPage)
                            }}
                            disabled={currentPage >= totalPages || isLoading}
                        >
                            Siguiente
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={createModalOpen}
                onClose={() => {
                    setCreateModalOpen(false)
                    createForm.reset()
                }}
                title="Nuevo candidato"
                size="md"
            >
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                    <Input
                        label="Nombre"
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
                                'Crear candidato'
                            )}
                        </Button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={viewingItem !== null || viewLoading}
                onClose={() => setViewingItem(null)}
                title="Perfil del candidato"
                size="md"
            >
                {viewLoading ? (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 size={32} className="animate-spin text-[#C9A84C]" />
                    </div>
                ) : viewingItem ? (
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
                                    Email
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingItem.email}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Seniority
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingItem.profile?.seniority_level || '-'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Abierto a ofertas
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingItem.profile?.is_open_to_work ? 'Si' : 'No'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    CV
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingItem.profile?.has_cv ? 'Tiene CV' : 'Sin CV'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Registro
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {formatDate(viewingItem.registered_at)}
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button variant="outline-gold" onClick={() => setViewingItem(null)}>
                                Cerrar
                            </Button>
                        </div>
                    </div>
                ) : null}
            </Modal>

            <Modal
                isOpen={editingItem !== null}
                onClose={() => {
                    setEditingItem(null)
                    editForm.reset()
                }}
                title="Editar candidato"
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
                            label="Email"
                            type="email"
                            error={editForm.formState.errors.email?.message}
                            {...editForm.register('email')}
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

                            <Button type="submit" variant="gold" disabled={isSubmitting}>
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

export default CandidatesAdminPage
