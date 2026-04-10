// src/pages/CatalogJobsAdminPage.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    Loader2,
    Search,
    ToggleLeft,
    ToggleRight,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';
import TableSkeleton from '@/components/feedback/TableSkeleton';

import {
    getCatalogJobs,
    toggleCatalogJob,
    deleteCatalogJob,
    type AdminCatalogJob,
} from '@/lib/api/admin/catalogJobsAdminApi';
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

function capitalizeFirst(str: string): string {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getSourceBadgeVariant(source: string): 'info' | 'warning' {
    if (source === 'computrabajo') return 'info';
    return 'warning';
}

function getSourceLabel(source: string): string {
    if (source === 'user_submitted') return 'Enviada';
    return capitalizeFirst(source);
}

const CatalogJobsAdminPage: React.FC = () => {
    const permissions = useAuthStore((s) => s.permissions);

    const canToggle = hasPermission(permissions, 'postula.jobs.toggle');
    const canDelete = hasPermission(permissions, 'postula.jobs.delete');

    const [jobs, setJobs] = useState<AdminCatalogJob[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalJobs, setTotalJobs] = useState(0);

    const [searchQuery, setSearchQuery] = useState('');
    const [sourceFilter, setSourceFilter] = useState('');
    const [isActiveFilter, setIsActiveFilter] = useState<'' | 'true' | 'false'>('');
    const [isReportedFilter, setIsReportedFilter] = useState<'' | 'true'>('');

    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [togglingId, setTogglingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [viewingJob, setViewingJob] = useState<AdminCatalogJob | null>(null);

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
            sourceOverride?: string,
            isActiveOverride?: '' | 'true' | 'false',
            isReportedOverride?: '' | 'true',
        ) => {
            const targetPage = pageOverride ?? currentPage;
            const targetQ = qOverride !== undefined ? qOverride : searchQuery;
            const targetSource = sourceOverride !== undefined ? sourceOverride : sourceFilter;
            const targetActive = isActiveOverride !== undefined ? isActiveOverride : isActiveFilter;
            const targetReported = isReportedOverride !== undefined ? isReportedOverride : isReportedFilter;

            setIsLoading(true);

            try {
                const params: Record<string, string | number | boolean | undefined> = {
                    page: targetPage,
                    per_page: perPage,
                };

                if (targetQ) params.q = targetQ;
                if (targetSource) params.source = targetSource;
                if (targetActive !== '') params.is_active = targetActive === 'true';
                if (targetReported !== '') params.has_reports = true;

                const result = await getCatalogJobs(params);

                if (!result.ok) {
                    toast.error(result.error.message || 'Error al cargar el catálogo de vacantes');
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
        [currentPage, searchQuery, sourceFilter, isActiveFilter, isReportedFilter],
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
            void fetchJobs(1, value, sourceFilter, isActiveFilter, isReportedFilter);
        }, 300);
    };

    const handleSourceChange = (value: string) => {
        setSourceFilter(value);
        setCurrentPage(1);
        void fetchJobs(1, searchQuery, value, isActiveFilter, isReportedFilter);
    };

    const handleIsActiveChange = (value: '' | 'true' | 'false') => {
        setIsActiveFilter(value);
        setCurrentPage(1);
        void fetchJobs(1, searchQuery, sourceFilter, value, isReportedFilter);
    };

    const handleIsReportedChange = (value: '' | 'true') => {
        setIsReportedFilter(value);
        setCurrentPage(1);
        void fetchJobs(1, searchQuery, sourceFilter, isActiveFilter, value);
    };

    const handleToggle = useCallback(
        async (job: AdminCatalogJob) => {
            setTogglingId(job.id);

            // Optimistic update
            setJobs((prev) =>
                prev.map((j) =>
                    j.id === job.id ? { ...j, is_active: !job.is_active } : j,
                ),
            );

            try {
                const result = await toggleCatalogJob(job.id);

                if (!result.ok) {
                    // Revert on failure
                    setJobs((prev) =>
                        prev.map((j) =>
                            j.id === job.id ? { ...j, is_active: job.is_active } : j,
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
            const confirmed = window.confirm('¿Eliminar esta vacante del catálogo?');
            if (!confirmed) return;

            setDeletingId(id);

            try {
                const result = await deleteCatalogJob(id);

                if (!result.ok) {
                    toast.error(result.error.message || 'Error al eliminar la vacante');
                    return;
                }

                toast.success('Vacante eliminada del catálogo.');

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

    const columns = useMemo<ColumnDef<AdminCatalogJob>[]>(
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
                accessorKey: 'source',
                header: 'Fuente',
                cell: ({ getValue }) => {
                    const source = getValue() as string;
                    return (
                        <Badge variant={getSourceBadgeVariant(source)}>
                            {getSourceLabel(source)}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'location',
                header: 'Ubicación',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {(getValue() as string | null) || 'Remoto'}
                    </span>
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
                accessorKey: 'reports_count',
                header: 'Reportes',
                cell: ({ getValue }) => {
                    const count = (getValue() as number) ?? 0;
                    if (count === 0) return <Badge variant="info">Sin reportes</Badge>;
                    return (
                        <Badge variant={count >= 3 ? 'suspended' : 'warning'}>
                            {count} {count === 1 ? 'reporte' : 'reportes'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'scraped_at',
                header: 'Fecha scraping',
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

                            {canToggle && (
                                <Tooltip content={job.is_active ? 'Desactivar' : 'Activar'}>
                                    <button
                                        type="button"
                                        aria-label={job.is_active ? 'Desactivar' : 'Activar'}
                                        onClick={() => void handleToggle(job)}
                                        disabled={isToggling}
                                        className="cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {isToggling ? (
                                            <Loader2 size={18} className="animate-spin text-[#7A8394]" />
                                        ) : job.is_active ? (
                                            <ToggleRight
                                                size={18}
                                                className="text-green-400 hover:text-green-300"
                                            />
                                        ) : (
                                            <ToggleLeft
                                                size={18}
                                                className="text-[#7A8394] hover:text-[#9CA3B0]"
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
        [togglingId, deletingId, canToggle, canDelete, handleToggle, handleDelete],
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
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Catálogo de vacantes</h1>
                <p className="mt-2 text-sm text-[#7A8394]">
                    Vacantes scrapeadas de fuentes externas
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
                            value={sourceFilter}
                            onChange={(e) => handleSourceChange(e.target.value)}
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todas las fuentes</option>
                            <option value="computrabajo">Computrabajo</option>
                            <option value="user_submitted">Enviadas</option>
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

                    <div className="w-full lg:w-48">
                        <select
                            value={isReportedFilter}
                            onChange={(e) =>
                                handleIsReportedChange(e.target.value as '' | 'true')
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todos los reportes</option>
                            <option value="true">Con reportes</option>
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
                                            srLabel="Cargando catálogo de vacantes…"
                                        />
                                    </td>
                                </tr>
                            ) : jobs.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No hay vacantes en el catálogo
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
                                    Fuente
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{getSourceLabel(viewingJob.source)}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Ubicación
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingJob.location || 'Remoto'}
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
                                    Fecha scraping
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {formatDate(viewingJob.scraped_at)}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Reportes
                                </p>
                                <p className={`mt-1 font-medium ${(viewingJob.reports_count ?? 0) >= 3 ? 'text-red-400' : (viewingJob.reports_count ?? 0) > 0 ? 'text-yellow-400' : 'text-[#7A8394]'}`}>
                                    {viewingJob.reports_count ?? 0}
                                    {(viewingJob.reports_count ?? 0) >= 3 && (
                                        <span className="ml-2 text-xs font-normal text-red-400">— Se recomienda revisar</span>
                                    )}
                                </p>
                            </div>
                        </div>

                        {viewingJob.description && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Descripción
                                </p>
                                <p
                                    className="mt-1 whitespace-pre-wrap text-sm text-[#7A8394]"
                                >
                                    {viewingJob.description.slice(0, 500)}
                                </p>
                            </div>
                        )}

                        {viewingJob.apply_url && (
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Enlace de aplicación
                                </p>
                                <a
                                    href={viewingJob.apply_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-1 block break-all text-sm text-[#C9A84C] underline hover:text-[#E5C56B]"
                                >
                                    {viewingJob.apply_url}
                                </a>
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
        </div>
    );
};

export default CatalogJobsAdminPage;
