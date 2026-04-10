// src/pages/CvRequestsAdminPage.tsx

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
    Search,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';
import TableSkeleton from '@/components/feedback/TableSkeleton';

import {
    getCvRequestsAdmin,
    type AdminCvRequest,
    type CvRequestAdminStatus,
    type GetCvRequestsAdminParams,
} from '@/lib/api/admin/cvRequestsAdminApi';

const perPage = 15;

function formatDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
}

function getStatusBadge(status: CvRequestAdminStatus) {
    switch (status) {
        case 'pending':
            return <Badge variant="warning">Pendiente</Badge>;
        case 'accepted':
            return <Badge variant="active">Aceptada</Badge>;
        case 'rejected':
            return <Badge variant="suspended">Rechazada</Badge>;
        case 'dismissed':
            return <Badge variant="warning">Descartada</Badge>;
    }
}

function getStatusText(status: CvRequestAdminStatus): string {
    switch (status) {
        case 'pending':
            return 'Pendiente';
        case 'accepted':
            return 'Aceptada';
        case 'rejected':
            return 'Rechazada';
        case 'dismissed':
            return 'Descartada';
    }
}

const CvRequestsAdminPage: React.FC = () => {
    const [requests, setRequests] = useState<AdminCvRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRequests, setTotalRequests] = useState(0);

    const [statusFilter, setStatusFilter] = useState<CvRequestAdminStatus | ''>('');
    const [searchQuery, setSearchQuery] = useState('');
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [viewingRequest, setViewingRequest] = useState<AdminCvRequest | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const fetchRequests = useCallback(
        async (
            pageOverride?: number,
            statusOverride?: CvRequestAdminStatus | '',
            qOverride?: string,
        ) => {
            const targetPage = pageOverride ?? currentPage;
            const targetStatus = statusOverride !== undefined ? statusOverride : statusFilter;
            const targetQ = qOverride !== undefined ? qOverride : searchQuery;

            setIsLoading(true);

            try {
                const params: GetCvRequestsAdminParams = {
                    page: targetPage,
                    per_page: perPage,
                };

                if (targetStatus) params.status = targetStatus;
                if (targetQ) params.q = targetQ;

                const result = await getCvRequestsAdmin(params);

                if (!result.ok) {
                    toast.error(result.error.message || 'Error al cargar las solicitudes de CV');
                    return;
                }

                setRequests(result.data.data);
                setCurrentPage(result.data.meta.current_page);
                setTotalPages(result.data.meta.last_page);
                setTotalRequests(result.data.meta.total);
            } finally {
                setIsLoading(false);
            }
        },
        [currentPage, statusFilter, searchQuery],
    );

    useEffect(() => {
        void fetchRequests();
    }, [fetchRequests]);

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value);
            setCurrentPage(1);
            void fetchRequests(1, statusFilter, value);
        }, 300);
    };

    const handleStatusChange = (value: CvRequestAdminStatus | '') => {
        setStatusFilter(value);
        setCurrentPage(1);
        void fetchRequests(1, value, searchQuery);
    };

    const columns = useMemo<ColumnDef<AdminCvRequest>[]>(
        () => [
            {
                id: 'company',
                header: 'Empresa',
                cell: ({ row }) => (
                    <span className="font-medium text-[#F0EDE6]">{row.original.company?.name ?? '—'}</span>
                ),
            },
            {
                id: 'candidate',
                header: 'Candidato',
                cell: ({ row }) => {
                    const c = row.original.candidate;
                    const label = c?.name || c?.email || 'Sin candidato';
                    return <span className="text-[#7A8394]">{label}</span>;
                },
            },
            {
                id: 'job',
                header: 'Vacante',
                cell: ({ row }) => (
                    <span className="text-[#F0EDE6]">{row.original.job?.title ?? '—'}</span>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Estado',
                cell: ({ getValue }) => getStatusBadge(getValue() as CvRequestAdminStatus),
            },
            {
                accessorKey: 'compatibility_score',
                header: 'Compatibilidad',
                cell: ({ getValue }) => (
                    <span className="text-[#C9A84C]">
                        {Math.round((getValue() as number) * 100)}%
                    </span>
                ),
            },
            {
                accessorKey: 'created_at',
                header: 'Solicitado',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">{formatDate(getValue() as string)}</span>
                ),
            },
            {
                accessorKey: 'candidate_response_at',
                header: 'Respondido',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">
                        {formatDate(getValue() as string | null)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Acciones',
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <Tooltip content="Ver detalle">
                            <button
                                type="button"
                                aria-label="Ver detalle"
                                onClick={() => setViewingRequest(row.original)}
                                className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                            >
                                <Eye size={18} />
                            </button>
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [],
    );

    const table = useReactTable({
        data: requests,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Solicitudes de CV</h1>
                <p className="mt-2 text-sm text-[#7A8394]">
                    Historial de solicitudes de acceso a CV entre empresas y candidatos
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
                            placeholder="Buscar por empresa o vacante…"
                            className="kf-input !pl-10"
                        />
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={statusFilter}
                            onChange={(e) =>
                                handleStatusChange(
                                    (e.target.value || '') as CvRequestAdminStatus | '',
                                )
                            }
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todos</option>
                            <option value="pending">Pendiente</option>
                            <option value="accepted">Aceptada</option>
                            <option value="rejected">Rechazada</option>
                            <option value="dismissed">Descartada</option>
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
                                            srLabel="Cargando solicitudes de CV…"
                                        />
                                    </td>
                                </tr>
                            ) : requests.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No hay solicitudes de CV para mostrar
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
                        {totalRequests > 0
                            ? `${totalRequests} solicitudes encontradas · Página ${currentPage} de ${totalPages}`
                            : 'Sin resultados'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const prev = Math.max(1, currentPage - 1);
                                setCurrentPage(prev);
                                void fetchRequests(prev);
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
                                void fetchRequests(next);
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
                isOpen={viewingRequest !== null}
                onClose={() => setViewingRequest(null)}
                title="Detalle de solicitud"
                size="md"
            >
                {viewingRequest && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Empresa
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingRequest.company?.name ?? '—'}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Candidato
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingRequest.candidate?.name || viewingRequest.candidate?.email || 'Sin candidato'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Vacante
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingRequest.job?.title ?? '—'}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Estado
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {getStatusText(viewingRequest.status)}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Compatibilidad
                                </p>
                                <p className="mt-1 text-[#C9A84C]">
                                    {Math.round(viewingRequest.compatibility_score * 100)}%
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Solicitado
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {formatDate(viewingRequest.created_at)}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Respondido
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {formatDate(viewingRequest.candidate_response_at)}
                                </p>
                            </div>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button
                                variant="outline-gold"
                                onClick={() => setViewingRequest(null)}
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

export default CvRequestsAdminPage;
