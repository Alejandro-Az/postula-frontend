// src/pages/CompanyJobsAdminPage.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
    Eye,
    Loader2,
    Search,
    Star,
    StarOff,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';
import TableSkeleton from '@/components/feedback/TableSkeleton';

import {
    getCompanyJobsAdmin,
    updateCompanyJobAdmin,
    featureCompanyJob,
    deleteCompanyJobAdmin,
    type AdminCompanyJob,
    type UpdateCompanyJobAdminPayload,
} from '@/lib/api/admin/companyJobsAdminApi';
import useAuthStore from '@/lib/store/authStore';
import { hasPermission } from '@/lib/permissions';

const perPage = 15;

function formatDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
}

const editSchema = z.object({
    title: z.string().min(2, 'El título debe tener al menos 2 caracteres'),
    location: z.string().optional().or(z.literal('')),
    modality: z.string(),
    salary_min: z.string().optional().or(z.literal('')),
    salary_max: z.string().optional().or(z.literal('')),
    description: z.string().optional().or(z.literal('')),
});

type EditFormValues = z.infer<typeof editSchema>;

const CompanyJobsAdminPage: React.FC = () => {
    const permissions = useAuthStore((s) => s.permissions);

    const canEdit = hasPermission(permissions, 'postula.company_jobs.edit');
    const canFeature = hasPermission(permissions, 'postula.company_jobs.feature');
    const canDelete = hasPermission(permissions, 'postula.company_jobs.delete');

    const [jobs, setJobs] = useState<AdminCompanyJob[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalJobs, setTotalJobs] = useState(0);

    const [searchQuery, setSearchQuery] = useState('');
    const [isFeaturedFilter, setIsFeaturedFilter] = useState<'' | 'true' | 'false'>('');
    const [isActiveFilter, setIsActiveFilter] = useState<'' | 'true' | 'false'>('');

    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [togglingId, setTogglingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [viewingJob, setViewingJob] = useState<AdminCompanyJob | null>(null);
    const [editingJob, setEditingJob] = useState<AdminCompanyJob | null>(null);

    const editForm = useForm<EditFormValues>({
        resolver: zodResolver(editSchema),
        defaultValues: {
            title: '',
            location: '',
            modality: 'remoto',
            salary_min: '',
            salary_max: '',
            description: '',
        },
    });

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const fetchJobs = useCallback(
        async (
            pageOverride?: number,
            qOverride?: string,
            isFeaturedOverride?: '' | 'true' | 'false',
            isActiveOverride?: '' | 'true' | 'false',
        ) => {
            const targetPage = pageOverride ?? currentPage;
            const targetQ = qOverride !== undefined ? qOverride : searchQuery;
            const targetFeatured =
                isFeaturedOverride !== undefined ? isFeaturedOverride : isFeaturedFilter;
            const targetActive =
                isActiveOverride !== undefined ? isActiveOverride : isActiveFilter;

            setIsLoading(true);

            try {
                const params: Record<string, string | number | boolean | undefined> = {
                    page: targetPage,
                    per_page: perPage,
                };

                if (targetQ) params.q = targetQ;
                if (targetFeatured !== '') params.is_featured = targetFeatured === 'true';
                if (targetActive !== '') params.is_active = targetActive === 'true';

                const result = await getCompanyJobsAdmin(params);

                if (!result.ok) {
                    toast.error(
                        result.error.message || 'Error al cargar las vacantes de empresas',
                    );
                    return;
                }

                setJobs(result.data.data);
                setCurrentPage(result.data.meta.current_page);
                setTotalPages(result.data.meta.last_page);
                setTotalJobs(result.data.meta.total);
            } finally {
                setIsLoading(false);
            }
        },
        [currentPage, searchQuery, isFeaturedFilter, isActiveFilter],
    );

    useEffect(() => {
        void fetchJobs();
    }, [fetchJobs]);

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value);
            setCurrentPage(1);
            void fetchJobs(1, value, isFeaturedFilter, isActiveFilter);
        }, 300);
    };

    const handleIsFeaturedChange = (value: '' | 'true' | 'false') => {
        setIsFeaturedFilter(value);
        setCurrentPage(1);
        void fetchJobs(1, searchQuery, value, isActiveFilter);
    };

    const handleIsActiveChange = (value: '' | 'true' | 'false') => {
        setIsActiveFilter(value);
        setCurrentPage(1);
        void fetchJobs(1, searchQuery, isFeaturedFilter, value);
    };

    const openEditModal = useCallback((job: AdminCompanyJob) => {
        setEditingJob(job);
        editForm.reset({
            title: job.title,
            location: job.location ?? '',
            modality: job.modality,
            salary_min: job.salary_min != null ? String(job.salary_min) : '',
            salary_max: job.salary_max != null ? String(job.salary_max) : '',
            description: job.description ?? '',
        });
    }, [editForm]);

    const closeEditModal = () => {
        setEditingJob(null);
        setIsSubmitting(false);
        editForm.reset();
    };

    const onEditSubmit = async (data: EditFormValues) => {
        if (!editingJob) return;

        setIsSubmitting(true);

        try {
            const payload: UpdateCompanyJobAdminPayload = {
                title: data.title.trim(),
                location: data.location?.trim() || null,
                modality: data.modality,
                salary_min:
                    data.salary_min && data.salary_min.trim() !== ''
                        ? Number(data.salary_min)
                        : null,
                salary_max:
                    data.salary_max && data.salary_max.trim() !== ''
                        ? Number(data.salary_max)
                        : null,
                description: data.description?.trim() || null,
            };

            const result = await updateCompanyJobAdmin(editingJob.id, payload);

            if (!result.ok) {
                toast.error(result.error.message || 'Error al actualizar la vacante');
                return;
            }

            toast.success('Vacante actualizada.');
            closeEditModal();
            await fetchJobs();
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFeatureToggle = useCallback(
        async (job: AdminCompanyJob) => {
            setTogglingId(job.id);

            // Optimistic update
            setJobs((prev) =>
                prev.map((j) =>
                    j.id === job.id ? { ...j, is_featured: !job.is_featured } : j,
                ),
            );

            try {
                const result = await featureCompanyJob(job.id);

                if (!result.ok) {
                    // Revert on failure
                    setJobs((prev) =>
                        prev.map((j) =>
                            j.id === job.id ? { ...j, is_featured: job.is_featured } : j,
                        ),
                    );
                    toast.error(result.error.message || 'Error al actualizar la vacante');
                    return;
                }

                toast.success('Vacante actualizada.');
            } finally {
                setTogglingId(null);
            }
        },
        [],
    );

    const handleDelete = useCallback(
        async (id: string) => {
            const confirmed = window.confirm('¿Eliminar esta vacante de empresa?');
            if (!confirmed) return;

            setDeletingId(id);

            try {
                const result = await deleteCompanyJobAdmin(id);

                if (!result.ok) {
                    toast.error(result.error.message || 'Error al eliminar la vacante');
                    return;
                }

                toast.success('Vacante eliminada.');

                if (jobs.length === 1 && currentPage > 1) {
                    setCurrentPage((prev) => prev - 1);
                    return;
                }

                await fetchJobs();
            } finally {
                setDeletingId(null);
            }
        },
        [jobs.length, currentPage, fetchJobs],
    );

    const columns = useMemo<ColumnDef<AdminCompanyJob>[]>(
        () => [
            {
                id: 'vacante',
                header: 'Vacante',
                cell: ({ row }) => (
                    <div>
                        <p className="font-medium text-[#F0EDE6]">{row.original.title}</p>
                        <p className="text-xs text-[#7A8394]">{row.original.company_name}</p>
                    </div>
                ),
            },
            {
                accessorKey: 'modality',
                header: 'Modalidad',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">{getValue() as string}</span>
                ),
            },
            {
                accessorKey: 'is_featured',
                header: 'Destacada',
                cell: ({ getValue }) =>
                    getValue() ? (
                        <Badge variant="info">Destacada</Badge>
                    ) : (
                        <Badge variant="warning">Normal</Badge>
                    ),
            },
            {
                accessorKey: 'is_active',
                header: 'Activa',
                cell: ({ getValue }) =>
                    getValue() ? (
                        <Badge variant="active">Activa</Badge>
                    ) : (
                        <Badge variant="suspended">Inactiva</Badge>
                    ),
            },
            {
                accessorKey: 'created_at',
                header: 'Publicación',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {formatDate(getValue() as string)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Acciones',
                cell: ({ row }) => {
                    const job = row.original;
                    const isToggling = togglingId === job.id;
                    const isDeleting = deletingId === job.id;

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content="Ver detalle">
                                <button
                                    type="button"
                                    aria-label="Ver detalle"
                                    onClick={() => setViewingJob(job)}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Eye size={18} />
                                </button>
                            </Tooltip>

                            {canEdit && (
                                <Tooltip content="Editar">
                                    <button
                                        type="button"
                                        aria-label="Editar"
                                        onClick={() => openEditModal(job)}
                                        className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                    >
                                        <Edit size={18} />
                                    </button>
                                </Tooltip>
                            )}

                            {canFeature && (
                                <Tooltip
                                    content={job.is_featured ? 'Quitar destaque' : 'Destacar'}
                                >
                                    <button
                                        type="button"
                                        aria-label={job.is_featured ? 'Quitar destaque' : 'Destacar'}
                                        onClick={() => void handleFeatureToggle(job)}
                                        disabled={isToggling}
                                        className="cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {isToggling ? (
                                            <Loader2 size={18} className="animate-spin text-[#7A8394]" />
                                        ) : job.is_featured ? (
                                            <StarOff
                                                size={18}
                                                className="text-[#7A8394] hover:text-[#9CA3B0]"
                                            />
                                        ) : (
                                            <Star
                                                size={18}
                                                className="text-[#C9A84C] hover:text-[#E5C56B]"
                                            />
                                        )}
                                    </button>
                                </Tooltip>
                            )}

                            {canDelete && (
                                <Tooltip content="Eliminar">
                                    <button
                                        type="button"
                                        aria-label="Eliminar"
                                        onClick={() => void handleDelete(job.id)}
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
                    );
                },
            },
        ],
        [
            togglingId,
            deletingId,
            canEdit,
            canFeature,
            canDelete,
            openEditModal,
            handleFeatureToggle,
            handleDelete,
        ],
    );

    const table = useReactTable({
        data: jobs,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Vacantes de empresas</h1>
                <p className="mt-2 text-sm text-[#7A8394]">
                    Vacantes publicadas directamente por empresas en la plataforma
                </p>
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
                            placeholder="Buscar por título o empresa…"
                            className="kf-input !pl-10"
                        />
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={isFeaturedFilter}
                            onChange={(e) =>
                                handleIsFeaturedChange(e.target.value as '' | 'true' | 'false')
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todas</option>
                            <option value="true">Destacadas</option>
                            <option value="false">No destacadas</option>
                        </select>
                    </div>

                    <div className="w-full lg:w-48">
                        <select
                            value={isActiveFilter}
                            onChange={(e) =>
                                handleIsActiveChange(e.target.value as '' | 'true' | 'false')
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todas</option>
                            <option value="true">Activas</option>
                            <option value="false">Inactivas</option>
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
                                            srLabel="Cargando vacantes de empresas…"
                                        />
                                    </td>
                                </tr>
                            ) : jobs.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No hay vacantes de empresas para mostrar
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
                        {totalJobs > 0
                            ? `${totalJobs} vacantes · Página ${currentPage} de ${totalPages}`
                            : 'Sin resultados'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const prev = Math.max(1, currentPage - 1);
                                setCurrentPage(prev);
                                void fetchJobs(prev);
                            }}
                            disabled={currentPage <= 1 || isLoading}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Anterior
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const next = Math.min(totalPages, currentPage + 1);
                                setCurrentPage(next);
                                void fetchJobs(next);
                            }}
                            disabled={currentPage >= totalPages || isLoading}
                        >
                            Siguiente
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* View detail modal */}
            <Modal
                isOpen={viewingJob !== null}
                onClose={() => setViewingJob(null)}
                title="Detalle de vacante"
                size="md"
            >
                {viewingJob && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Título
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingJob.title}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Empresa
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingJob.company_name}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Modalidad
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingJob.modality}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Ubicación
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingJob.location || '—'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Destacada
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingJob.is_featured ? 'Sí' : 'No'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Activa
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingJob.is_active ? 'Sí' : 'No'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Publicación
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {formatDate(viewingJob.created_at)}
                                </p>
                            </div>
                        </div>

                        {viewingJob.description && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Descripción
                                </p>
                                <p className="mt-1 text-sm text-[#7A8394]">
                                    {viewingJob.description.slice(0, 500)}
                                </p>
                            </div>
                        )}

                        <div className="flex justify-end pt-2">
                            <Button
                                variant="outline-gold"
                                onClick={() => setViewingJob(null)}
                            >
                                Cerrar
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Edit modal */}
            <Modal
                isOpen={editingJob !== null}
                onClose={closeEditModal}
                title="Editar vacante"
                size="md"
            >
                {editingJob && (
                    <form
                        onSubmit={editForm.handleSubmit(onEditSubmit)}
                        className="space-y-4"
                    >
                        <Input
                            label="Título"
                            error={editForm.formState.errors.title?.message}
                            {...editForm.register('title')}
                        />

                        <Input
                            label="Ubicación"
                            error={editForm.formState.errors.location?.message}
                            {...editForm.register('location')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                Modalidad
                            </label>
                            <select
                                className="kf-input cursor-pointer appearance-none"
                                {...editForm.register('modality')}
                            >
                                <option value="remoto">Remoto</option>
                                <option value="híbrido">Híbrido</option>
                                <option value="presencial">Presencial</option>
                            </select>
                            {editForm.formState.errors.modality?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {editForm.formState.errors.modality.message}
                                </p>
                            )}
                        </div>

                        <Input
                            label="Salario mínimo"
                            type="number"
                            error={editForm.formState.errors.salary_min?.message}
                            {...editForm.register('salary_min')}
                        />

                        <Input
                            label="Salario máximo"
                            type="number"
                            error={editForm.formState.errors.salary_max?.message}
                            {...editForm.register('salary_max')}
                        />

                        <div className="w-full">
                            <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                                Descripción
                            </label>
                            <textarea
                                rows={5}
                                className="kf-input resize-none"
                                {...editForm.register('description')}
                            />
                            {editForm.formState.errors.description?.message && (
                                <p className="mt-1 text-sm text-red-400">
                                    {editForm.formState.errors.description.message}
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeEditModal}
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
                                        Guardando…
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
    );
};

export default CompanyJobsAdminPage;
