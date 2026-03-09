import React, { useState, useEffect, useCallback } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import { FileText, Search, ChevronLeft, ChevronRight, Loader2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Tooltip from '@/components/ui/Tooltip';
import Modal from '@/components/ui/Modal';
import { getAuditLogs, type AuditLog, type AuditLogsFilters } from '@/lib/api/auditLogsApi';

const AuditLogsPage: React.FC = () => {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [actionFilter, setActionFilter] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

    const fetchLogs = useCallback(
        async (overrides: AuditLogsFilters = {}) => {
            setIsLoading(true);
            const result = await getAuditLogs({
                page: overrides.page ?? currentPage,
                per_page: 15,
                q: 'q' in overrides ? overrides.q : (searchQuery || undefined),
                action: 'action' in overrides ? overrides.action : (actionFilter || undefined),
                from: 'from' in overrides ? overrides.from : (fromDate || undefined),
                to: 'to' in overrides ? overrides.to : (toDate || undefined),
            });

            if (result.ok) {
                setLogs(result.data.data);
                setTotalPages(result.data.meta.last_page);
                setTotalItems(result.data.meta.total);
                setCurrentPage(result.data.meta.current_page);
            } else {
                toast.error(result.error.message);
            }
            setIsLoading(false);
        },
        [currentPage, searchQuery, actionFilter, fromDate, toDate],
    );

    useEffect(() => {
        fetchLogs();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        if (searchTimeout) clearTimeout(searchTimeout);
        const timeout = setTimeout(() => {
            setCurrentPage(1);
            fetchLogs({ q: value || undefined, page: 1 });
        }, 400);
        setSearchTimeout(timeout);
    };

    const handleFilterChange = (field: string, value: string) => {
        const overrides: AuditLogsFilters = { page: 1 };
        if (field === 'action') {
            setActionFilter(value);
            overrides.action = value || undefined;
        } else if (field === 'from') {
            setFromDate(value);
            overrides.from = value || undefined;
        } else if (field === 'to') {
            setToDate(value);
            overrides.to = value || undefined;
        }
        setCurrentPage(1);
        fetchLogs(overrides);
    };

    const getActionColor = (action: string): 'active' | 'suspended' | 'warning' | 'info' => {
        if (action.includes('delete') || action.includes('revoked')) return 'suspended';
        if (action.includes('create') || action.includes('login')) return 'active';
        if (action.includes('update') || action.includes('changed')) return 'warning';
        return 'info';
    };

    const formatDate = (iso: string) => new Date(iso).toLocaleString();

    const columns: ColumnDef<AuditLog>[] = [
        {
            accessorKey: 'action',
            header: 'Action',
            cell: ({ getValue }) => (
                <Badge variant={getActionColor(getValue() as string)}>
                    {getValue() as string}
                </Badge>
            ),
        },
        {
            accessorKey: 'user',
            header: 'User',
            cell: ({ row }) => {
                const u = row.original.user;
                return u ? (
                    <div>
                        <p className="text-sm font-medium text-[#F0EDE6]">{u.name}</p>
                        <p className="text-xs text-[#7A8394]">{u.email}</p>
                    </div>
                ) : (
                    <span className="text-[#7A8394]">System</span>
                );
            },
        },
        {
            accessorKey: 'ip_address',
            header: 'IP',
            cell: ({ getValue }) => (
                <span className="text-xs text-[#7A8394] font-mono">{(getValue() as string) || '—'}</span>
            ),
        },
        {
            accessorKey: 'details',
            header: 'Details',
            cell: ({ getValue }) => {
                const details = getValue() as Record<string, unknown> | null;
                if (!details) return <span className="text-[#7A8394]">—</span>;
                const text = JSON.stringify(details);
                return (
                    <span className="text-xs text-[#7A8394] max-w-[200px] truncate block" title={text}>
                        {text.length > 60 ? text.substring(0, 60) + '…' : text}
                    </span>
                );
            },
        },
        {
            accessorKey: 'created_at',
            header: 'Date',
            cell: ({ getValue }) => (
                <span className="text-xs text-[#7A8394]">{formatDate(getValue() as string)}</span>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                <Tooltip content="View Details">
                    <button
                        onClick={() => {
                            setSelectedLog(row.original);
                            setIsModalOpen(true);
                        }}
                        className="text-[#C9A84C] transition-colors hover:text-[#C9A84C]/80 cursor-pointer"
                    >
                        <Eye size={18} />
                    </button>
                </Tooltip>
            ),
        },
    ];

    // eslint-disable-next-line
    const table = useReactTable({
        data: logs,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div>
            <div className="mb-8 flex items-center gap-3">
                <FileText size={28} className="text-[#C9A84C]" />
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Audit Logs</h1>
            </div>

            {/* Filters */}
            <div className="glass-card mb-6 border-[#C9A84C]/20 p-6">
                <div className="flex flex-wrap gap-4">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]" size={20} />
                        <input
                            type="text"
                            placeholder="Search by action, user..."
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="kf-input !pl-10"
                        />
                    </div>
                    <input
                        type="text"
                        placeholder="Filter by action"
                        value={actionFilter}
                        onChange={(e) => handleFilterChange('action', e.target.value)}
                        className="kf-input !w-48"
                    />
                    <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => handleFilterChange('from', e.target.value)}
                        className="kf-input !w-40"
                        placeholder="From"
                    />
                    <input
                        type="date"
                        value={toDate}
                        onChange={(e) => handleFilterChange('to', e.target.value)}
                        className="kf-input !w-40"
                        placeholder="To"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="glass-card overflow-hidden border-[#C9A84C]/20">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="border-b border-[#C9A84C]/20 bg-[#080C10]/50">
                            <tr>
                                {table.getHeaderGroups()[0].headers.map((header) => (
                                    <th key={header.id} className="px-6 py-4 text-left text-sm font-semibold text-[#F0EDE6]">
                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {isLoading ? (
                                <tr>
                                    <td colSpan={columns.length} className="px-6 py-12 text-center">
                                        <Loader2 className="mx-auto h-6 w-6 text-[#C9A84C] animate-spin" />
                                    </td>
                                </tr>
                            ) : logs.length === 0 ? (
                                <tr>
                                    <td colSpan={columns.length} className="px-6 py-12 text-center text-[#7A8394]">
                                        No audit logs found.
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
                        {totalItems > 0
                            ? `Page ${currentPage} of ${totalPages} — ${totalItems} total entries`
                            : 'No results'}
                    </p>
                    <div className="flex space-x-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => { setCurrentPage(currentPage - 1); fetchLogs({ page: currentPage - 1 }); }}
                            disabled={currentPage <= 1}
                        >
                            <ChevronLeft size={16} className="mr-1" /> Previous
                        </Button>
                        <Button
                            variant="outline-gold"
                            onClick={() => { setCurrentPage(currentPage + 1); fetchLogs({ page: currentPage + 1 }); }}
                            disabled={currentPage >= totalPages}
                        >
                            Next <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Details Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Audit Log Details"
            >
                {selectedLog && (
                    <div className="space-y-4 text-sm text-[#F0EDE6]">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-[#7A8394] mb-1">Action</p>
                                <Badge variant={getActionColor(selectedLog.action)}>
                                    {selectedLog.action}
                                </Badge>
                            </div>
                            <div>
                                <p className="text-[#7A8394] mb-1">Date</p>
                                <p>{formatDate(selectedLog.created_at)}</p>
                            </div>
                            <div>
                                <p className="text-[#7A8394] mb-1">User</p>
                                <p>{selectedLog.user ? `${selectedLog.user.name} (${selectedLog.user.email})` : 'System'}</p>
                            </div>
                            <div>
                                <p className="text-[#7A8394] mb-1">IP Address</p>
                                <p className="font-mono">{selectedLog.ip_address || '—'}</p>
                            </div>
                        </div>

                        <div>
                            <p className="text-[#7A8394] mb-1">Model / Resource</p>
                            <p className="p-2 bg-[#080C10]/50 rounded border border-[#C9A84C]/10 font-mono">
                                {selectedLog.model.type || '—'} {selectedLog.model.id ? `#${selectedLog.model.id}` : ''}
                            </p>
                        </div>

                        <div>
                            <p className="text-[#7A8394] mb-1">User Agent</p>
                            <p className="p-2 bg-[#080C10]/50 rounded border border-[#C9A84C]/10 font-mono text-xs break-all">
                                {selectedLog.user_agent || '—'}
                            </p>
                        </div>

                        <div>
                            <p className="text-[#7A8394] mb-1">Raw Details</p>
                            <pre className="p-3 bg-[#080C10]/50 rounded border border-[#C9A84C]/10 overflow-x-auto text-xs font-mono text-[#C9A84C]">
                                {selectedLog.details ? JSON.stringify(selectedLog.details, null, 2) : 'No additional details provided.'}
                            </pre>
                        </div>

                        <div className="flex justify-end pt-4">
                            <Button variant="outline-gold" onClick={() => setIsModalOpen(false)}>
                                Close
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default AuditLogsPage;
