import React, { useState, useEffect, useCallback } from 'react';
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
} from '@tanstack/react-table';
import type { ColumnDef } from '@tanstack/react-table';
import { ShieldAlert, Search, ChevronLeft, ChevronRight, Loader2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Tooltip from '@/components/ui/Tooltip';
import Modal from '@/components/ui/Modal';
import { getLoginAttempts, type LoginAttempt, type LoginAttemptsFilters } from '@/lib/api/securityApi';

const SecurityPage: React.FC = () => {
    const [attempts, setAttempts] = useState<LoginAttempt[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAttempt, setSelectedAttempt] = useState<LoginAttempt | null>(null);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [ipFilter, setIpFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

    const fetchAttempts = useCallback(
        async (overrides: LoginAttemptsFilters = {}) => {
            setIsLoading(true);
            const result = await getLoginAttempts({
                page: overrides.page ?? currentPage,
                per_page: 15,
                q: 'q' in overrides ? overrides.q : (searchQuery || undefined),
                ip: 'ip' in overrides ? overrides.ip : (ipFilter || undefined),
                status: 'status' in overrides ? overrides.status : (statusFilter || undefined),
                from: 'from' in overrides ? overrides.from : (fromDate || undefined),
                to: 'to' in overrides ? overrides.to : (toDate || undefined),
            });

            if (result.ok) {
                setAttempts(result.data.data);
                setTotalPages(result.data.meta.last_page);
                setTotalItems(result.data.meta.total);
                setCurrentPage(result.data.meta.current_page);
            } else {
                toast.error(result.error.message);
            }
            setIsLoading(false);
        },
        [currentPage, searchQuery, ipFilter, statusFilter, fromDate, toDate],
    );

    useEffect(() => {
        fetchAttempts();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSearchChange = (value: string) => {
        setSearchQuery(value);
        if (searchTimeout) clearTimeout(searchTimeout);
        const timeout = setTimeout(() => {
            setCurrentPage(1);
            fetchAttempts({ q: value || undefined, page: 1 });
        }, 400);
        setSearchTimeout(timeout);
    };

    const handleFilterChange = (field: string, value: string) => {
        const overrides: LoginAttemptsFilters = { page: 1 };
        if (field === 'ip') { setIpFilter(value); overrides.ip = value || undefined; }
        else if (field === 'status') { setStatusFilter(value); overrides.status = value || undefined; }
        else if (field === 'from') { setFromDate(value); overrides.from = value || undefined; }
        else if (field === 'to') { setToDate(value); overrides.to = value || undefined; }
        setCurrentPage(1);
        fetchAttempts(overrides);
    };

    const getStatusVariant = (status: string): 'active' | 'suspended' | 'warning' => {
        switch (status) {
            case 'success': return 'active';
            case 'failed': return 'suspended';
            case 'blocked': return 'warning';
            default: return 'warning';
        }
    };

    const formatDate = (iso: string) => new Date(iso).toLocaleString();

    const columns: ColumnDef<LoginAttempt>[] = [
        {
            accessorKey: 'login_masked',
            header: 'Login',
            cell: ({ row }) => (
                <p className="text-sm font-medium text-[#F0EDE6] font-mono">{row.original.login_masked}</p>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ getValue }) => (
                <Badge variant={getStatusVariant(getValue() as string)}>
                    {getValue() as string}
                </Badge>
            ),
        },
        {
            accessorKey: 'ip_address',
            header: 'IP Address',
            cell: ({ getValue }) => (
                <span className="text-xs text-[#7A8394] font-mono">{getValue() as string}</span>
            ),
        },
        {
            accessorKey: 'user_agent',
            header: 'User Agent',
            cell: ({ getValue }) => {
                const ua = getValue() as string | null;
                return (
                    <span className="text-xs text-[#7A8394] max-w-[180px] truncate block" title={ua ?? ''}>
                        {ua || '—'}
                    </span>
                );
            },
        },
        {
            accessorKey: 'blocked_until',
            header: 'Blocked Until',
            cell: ({ getValue }) => {
                const v = getValue() as string | null;
                return v ? (
                    <span className="text-xs text-red-400">{formatDate(v)}</span>
                ) : (
                    <span className="text-[#7A8394]">—</span>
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
                            setSelectedAttempt(row.original);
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
        data: attempts,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div>
            <div className="mb-8 flex items-center gap-3">
                <ShieldAlert size={28} className="text-[#C9A84C]" />
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Security Center</h1>
            </div>

            {/* Filters */}
            <div className="glass-card mb-6 border-[#C9A84C]/20 p-6">
                <div className="flex flex-wrap gap-4">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]" size={20} />
                        <input
                            type="text"
                            placeholder="Search by email..."
                            value={searchQuery}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            className="kf-input !pl-10"
                        />
                    </div>
                    <input
                        type="text"
                        placeholder="Filter by IP"
                        value={ipFilter}
                        onChange={(e) => handleFilterChange('ip', e.target.value)}
                        className="kf-input !w-40"
                    />
                    <select
                        value={statusFilter}
                        onChange={(e) => handleFilterChange('status', e.target.value)}
                        className="kf-input !w-40 appearance-none cursor-pointer"
                    >
                        <option value="">All Status</option>
                        <option value="success">Success</option>
                        <option value="failed">Failed</option>
                        <option value="blocked">Blocked</option>
                    </select>
                    <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => handleFilterChange('from', e.target.value)}
                        className="kf-input !w-40"
                    />
                    <input
                        type="date"
                        value={toDate}
                        onChange={(e) => handleFilterChange('to', e.target.value)}
                        className="kf-input !w-40"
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
                            ) : attempts.length === 0 ? (
                                <tr>
                                    <td colSpan={columns.length} className="px-6 py-12 text-center text-[#7A8394]">
                                        No login attempts found.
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
                            ? `Page ${currentPage} of ${totalPages} — ${totalItems} total attempts`
                            : 'No results'}
                    </p>
                    <div className="flex space-x-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => { setCurrentPage(currentPage - 1); fetchAttempts({ page: currentPage - 1 }); }}
                            disabled={currentPage <= 1}
                        >
                            <ChevronLeft size={16} className="mr-1" /> Previous
                        </Button>
                        <Button
                            variant="outline-gold"
                            onClick={() => { setCurrentPage(currentPage + 1); fetchAttempts({ page: currentPage + 1 }); }}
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
                title="Login Attempt Details"
            >
                {selectedAttempt && (
                    <div className="space-y-4 text-sm text-[#F0EDE6]">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-[#7A8394] mb-1">Status</p>
                                <Badge variant={getStatusVariant(selectedAttempt.status)}>
                                    {selectedAttempt.status}
                                </Badge>
                            </div>
                            <div>
                                <p className="text-[#7A8394] mb-1">Date</p>
                                <p>{formatDate(selectedAttempt.created_at)}</p>
                            </div>
                            <div>
                                <p className="text-[#7A8394] mb-1">Login (Masked)</p>
                                <p className="font-mono">{selectedAttempt.login_masked}</p>
                            </div>
                            <div>
                                <p className="text-[#7A8394] mb-1">IP Address</p>
                                <p className="font-mono">{selectedAttempt.ip_address}</p>
                            </div>
                        </div>



                        <div>
                            <p className="text-[#7A8394] mb-1">User Agent</p>
                            <p className="p-2 bg-[#080C10]/50 rounded border border-[#C9A84C]/10 font-mono text-xs break-all">
                                {selectedAttempt.user_agent || '—'}
                            </p>
                        </div>

                        {selectedAttempt.blocked_until && (
                            <div>
                                <p className="text-[#7A8394] mb-1">Blocked Until</p>
                                <p className="text-red-400 font-medium">
                                    {formatDate(selectedAttempt.blocked_until)}
                                </p>
                            </div>
                        )}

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

export default SecurityPage;
