// src/pages/AuditLogsPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
    FileText,
    Loader2,
    Search,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';

import {
    getAuditLogs,
    type AuditLog,
} from '@/lib/api/auditLogsApi';
import { formatDate, stringifyJson } from '@/lib/formatters';

const PER_PAGE = 15;

function getActionVariant(action: string): 'active' | 'suspended' | 'warning' | 'info' {
    const normalized = action.toLowerCase();

    if (
        normalized.includes('delete') ||
        normalized.includes('revoke') ||
        normalized.includes('logout')
    ) {
        return 'suspended';
    }

    if (
        normalized.includes('create') ||
        normalized.includes('login') ||
        normalized.includes('store')
    ) {
        return 'active';
    }

    if (
        normalized.includes('update') ||
        normalized.includes('change') ||
        normalized.includes('sync')
    ) {
        return 'warning';
    }

    return 'info';
}

function buildModelLabel(log: AuditLog): string {
    if (!log.model.type && !log.model.id) {
        return '—';
    }

    const type = log.model.type ?? 'Unknown';
    const id = log.model.id ?? '—';

    return `${type} #${id}`;
}

const AuditLogsPage: React.FC = () => {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [actionFilter, setActionFilter] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    const fetchLogs = useCallback(
        async (qOverride?: string, actionOverride?: string) => {
            setIsLoading(true);

            try {
                const targetQuery = qOverride !== undefined ? qOverride : searchQuery;
                const targetAction = actionOverride !== undefined ? actionOverride : actionFilter;

                const result = await getAuditLogs({
                    page: currentPage,
                    per_page: PER_PAGE,
                    q: targetQuery || undefined,
                    action: targetAction.trim() || undefined,
                from: fromDate || undefined,
                to: toDate || undefined,
            });

            if (!result.ok) {
                toast.error(result.error.message || 'Unable to load audit logs.');
                return;
            }

            setLogs(result.data.data);
            setCurrentPage(result.data.meta.current_page);
            setTotalPages(result.data.meta.last_page);
            setTotalItems(result.data.meta.total);
        } finally {
            setIsLoading(false);
        }
    }, [currentPage, searchQuery, actionFilter, fromDate, toDate]);

    useEffect(() => {
        void fetchLogs();
    }, [fetchLogs]);

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value);
            setCurrentPage(1);
            fetchLogs(value, undefined);
        }, 300);
    };

    const handleActionChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setActionFilter(value);
            setCurrentPage(1);
            fetchLogs(undefined, value);
        }, 300);
    };

    const columns = useMemo<ColumnDef<AuditLog>[]>(
        () => [
            {
                accessorKey: 'action',
                header: 'Action',
                cell: ({ row }) => (
                    <Badge variant={getActionVariant(row.original.action)}>
                        {row.original.action}
                    </Badge>
                ),
            },
            {
                id: 'user',
                header: 'User',
                cell: ({ row }) => {
                    const user = row.original.user;

                    if (!user) {
                        return <span className="text-[#7A8394]">System</span>;
                    }

                    return (
                        <div>
                            <p className="text-sm font-medium text-[#F0EDE6]">{user.name}</p>
                            <p className="text-xs text-[#7A8394]">{user.email}</p>
                        </div>
                    );
                },
            },
            {
                id: 'model',
                header: 'Model',
                cell: ({ row }) => (
                    <span className="text-sm text-[#7A8394]">
                        {buildModelLabel(row.original)}
                    </span>
                ),
            },
            {
                accessorKey: 'ip_address',
                header: 'IP',
                cell: ({ getValue }) => (
                    <span className="font-mono text-xs text-[#7A8394]">
                        {(getValue() as string | null) || '—'}
                    </span>
                ),
            },
            {
                id: 'details',
                header: 'Details',
                cell: ({ row }) => {
                    const detailsText = stringifyJson(row.original.details);

                    return (
                        <span
                            className="block max-w-[260px] truncate text-xs text-[#7A8394]"
                            title={detailsText}
                        >
                            {detailsText === '—'
                                ? '—'
                                : detailsText.length > 80
                                    ? `${detailsText.slice(0, 80)}…`
                                    : detailsText}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: 'Date',
                cell: ({ getValue }) => (
                    <span className="text-xs text-[#7A8394]">
                        {formatDate(getValue() as string)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => (
                    <Tooltip content="View details">
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedLog(row.original);
                                setIsModalOpen(true);
                            }}
                            className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                        >
                            <Eye size={18} />
                        </button>
                    </Tooltip>
                ),
            },
        ],
        [],
    );

    const table = useReactTable({
        data: logs,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <FileText size={28} className="text-[#C9A84C]" />
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Audit Logs</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        Trace administrative and system actions across the platform.
                    </p>
                </div>
            </div>

            <div className="glass-card border-[#C9A84C]/20 p-6">
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_180px_180px]">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]"
                            size={18}
                        />
                        <input
                            type="text"
                            defaultValue={searchQuery}
                            onChange={(event) => handleSearchChange(event.target.value)}
                            placeholder="Search by action, user name, or email..."
                            className="kf-input !pl-10"
                        />
                    </div>

                    <input
                        type="text"
                        defaultValue={actionFilter}
                        onChange={(event) => handleActionChange(event.target.value)}
                        placeholder="Exact action (case-sensitive)"
                        className="kf-input"
                    />

                    <input
                        type="date"
                        value={fromDate}
                        onChange={(event) => {
                            setFromDate(event.target.value);
                            setCurrentPage(1);
                        }}
                        className="kf-input"
                    />

                    <input
                        type="date"
                        value={toDate}
                        onChange={(event) => {
                            setToDate(event.target.value);
                            setCurrentPage(1);
                        }}
                        className="kf-input"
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
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        <div className="flex items-center justify-center gap-3">
                                            <Loader2 size={18} className="animate-spin text-[#C9A84C]" />
                                            Loading audit logs...
                                        </div>
                                    </td>
                                </tr>
                            ) : logs.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No audit logs found.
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
                        {totalItems > 0
                            ? `Page ${currentPage} of ${totalPages} — ${totalItems} total logs`
                            : 'No results'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            disabled={currentPage <= 1 || isLoading}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Previous
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() =>
                                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                            }
                            disabled={currentPage >= totalPages || isLoading}
                        >
                            Next
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedLog(null);
                }}
                title={selectedLog ? `Audit Log #${selectedLog.id}` : 'Audit Log Detail'}
                size="lg"
            >
                {selectedLog && (
                    <div className="space-y-5">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">Action</p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">{selectedLog.action}</p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">Date</p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {formatDate(selectedLog.created_at)}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">User</p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {selectedLog.user
                                        ? `${selectedLog.user.name} (${selectedLog.user.email})`
                                        : 'System'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">Model</p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {buildModelLabel(selectedLog)}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">IP Address</p>
                                <p className="mt-2 font-mono text-sm text-[#F0EDE6]">
                                    {selectedLog.ip_address || '—'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">User Agent</p>
                                <p className="mt-2 break-words text-sm text-[#F0EDE6]">
                                    {selectedLog.user_agent || '—'}
                                </p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                            <p className="text-xs uppercase tracking-wide text-[#7A8394]">Details</p>
                            <pre className="mt-3 max-h-[360px] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#080C10] p-4 text-xs text-[#F0EDE6]">
                                {stringifyJson(selectedLog.details)}
                            </pre>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default AuditLogsPage;
