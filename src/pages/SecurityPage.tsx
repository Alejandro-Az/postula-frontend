// src/pages/SecurityPage.tsx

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
    Loader2,
    Search,
    ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';

import {
    getLoginAttempts,
    type LoginAttempt,
    type LoginAttemptStatus,
} from '@/lib/api/securityApi';
import { formatDate } from '@/lib/formatters';

const PER_PAGE = 15;

function getStatusVariant(status: LoginAttemptStatus): 'active' | 'suspended' | 'warning' {
    switch (status) {
        case 'success':
            return 'active';
        case 'failed':
            return 'suspended';
        case 'blocked':
            return 'warning';
        default:
            return 'warning';
    }
}

function getUserAgentPreview(value: string | null): string {
    if (!value) return '—';
    return value.length > 90 ? `${value.slice(0, 90)}…` : value;
}

const SecurityPage: React.FC = () => {
    const { t } = useTranslation();
    const [attempts, setAttempts] = useState<LoginAttempt[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);

    const [selectedAttempt, setSelectedAttempt] = useState<LoginAttempt | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [ipFilter, setIpFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState<LoginAttemptStatus | ''>('');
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

    const fetchAttempts = useCallback(
        async () => {
            setIsLoading(true);

            try {
                const result = await getLoginAttempts({
                    page: currentPage,
                    per_page: PER_PAGE,
                    q: searchQuery || undefined,
                    ip: ipFilter.trim() || undefined,
                    status: statusFilter || undefined,
                    from: fromDate || undefined,
                    to: toDate || undefined,
                });

                if (!result.ok) {
                    toast.error(result.error.message || t('security.toast.loadError'));
                    return;
                }

                setAttempts(result.data.data);
                setCurrentPage(result.data.meta.current_page);
                setTotalPages(result.data.meta.last_page);
                setTotalItems(result.data.meta.total);
            } finally {
                setIsLoading(false);
            }
        },
        [currentPage, searchQuery, ipFilter, statusFilter, fromDate, toDate, t],
    );

    useEffect(() => {
        void fetchAttempts();
    }, [fetchAttempts]);

    const handleSearchChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value);
            setCurrentPage(1);
        }, 300);
    };

    const handleIpChange = (value: string) => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setIpFilter(value);
            setCurrentPage(1);
        }, 300);
    };

    const columns = useMemo<ColumnDef<LoginAttempt>[]>(
        () => [
            {
                id: 'login',
                header: t('security.table.login'),
                cell: ({ row }) => (
                    <div>
                        <p className="font-mono text-sm font-medium text-[#F0EDE6]">
                            {row.original.login_masked}
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'status',
                header: t('security.table.status'),
                cell: ({ row }) => (
                    <Badge variant={getStatusVariant(row.original.status)}>
                        {row.original.status}
                    </Badge>
                ),
            },
            {
                accessorKey: 'ip_address',
                header: t('security.table.ipAddress'),
                cell: ({ getValue }) => (
                    <span className="font-mono text-xs text-[#7A8394]">
                        {getValue() as string}
                    </span>
                ),
            },
            {
                accessorKey: 'user_agent',
                header: t('security.table.userAgent'),
                cell: ({ getValue }) => (
                    <span
                        className="block max-w-[240px] truncate text-xs text-[#7A8394]"
                        title={(getValue() as string | null) || ''}
                    >
                        {getUserAgentPreview(getValue() as string | null)}
                    </span>
                ),
            },
            {
                accessorKey: 'blocked_until',
                header: t('security.table.blockedUntil'),
                cell: ({ row }) =>
                    row.original.blocked_until ? (
                        <span className="text-xs text-amber-300">
                            {formatDate(row.original.blocked_until)}
                        </span>
                    ) : (
                        <span className="text-[#7A8394]">—</span>
                    ),
            },
            {
                accessorKey: 'created_at',
                header: t('security.table.date'),
                cell: ({ getValue }) => (
                    <span className="text-xs text-[#7A8394]">
                        {formatDate(getValue() as string)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: t('security.table.actions'),
                cell: ({ row }) => (
                    <Tooltip content={t('security.tooltips.viewDetails')}>
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedAttempt(row.original);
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
        [t],
    );

    const table = useReactTable({
        data: attempts,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <ShieldAlert size={28} className="text-[#C9A84C]" />
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('security.title')}</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">
                        {t('security.subtitle')}
                    </p>
                </div>
            </div>

            <div className="glass-card border-[#C9A84C]/20 p-6">
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_180px_180px_180px_180px]">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]"
                            size={18}
                        />
                        <input
                            type="text"
                            defaultValue={searchQuery}
                            onChange={(event) => handleSearchChange(event.target.value)}
                            placeholder={t('security.search.placeholder')}
                            className="kf-input !pl-10"
                        />
                    </div>

                    <input
                        type="text"
                        defaultValue={ipFilter}
                        onChange={(event) => handleIpChange(event.target.value)}
                        placeholder={t('security.filters.filterByIp')}
                        className="kf-input"
                    />

                    <select
                        value={statusFilter}
                        onChange={(event) => {
                            setStatusFilter((event.target.value || '') as LoginAttemptStatus | '');
                            setCurrentPage(1);
                        }}
                        className="kf-input cursor-pointer appearance-none"
                    >
                        <option value="">{t('security.filters.allStatus')}</option>
                        <option value="success">{t('security.filters.success')}</option>
                        <option value="failed">{t('security.filters.failed')}</option>
                        <option value="blocked">{t('security.filters.blocked')}</option>
                    </select>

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
                                            {t('security.table.loading')}
                                        </div>
                                    </td>
                                </tr>
                            ) : attempts.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        {t('security.table.noResults')}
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
                            ? t('security.pagination.page', { current: currentPage, total: totalPages, count: totalItems })
                            : t('security.pagination.noResults')}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                            disabled={currentPage <= 1 || isLoading}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            {t('security.pagination.previous')}
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() =>
                                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                            }
                            disabled={currentPage >= totalPages || isLoading}
                        >
                            {t('security.pagination.next')}
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedAttempt(null);
                }}
                title={
                    selectedAttempt
                        ? t('security.modal.title', { id: selectedAttempt.id })
                        : t('security.modal.titleFallback')
                }
                size="lg"
            >
                {selectedAttempt && (
                    <div className="space-y-5">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">{t('security.modal.login')}</p>
                                <p className="mt-2 font-mono text-sm text-[#F0EDE6]">
                                    {selectedAttempt.login_masked}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">{t('security.modal.status')}</p>
                                <div className="mt-2">
                                    <Badge variant={getStatusVariant(selectedAttempt.status)}>
                                        {selectedAttempt.status}
                                    </Badge>
                                </div>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">{t('security.modal.ipAddress')}</p>
                                <p className="mt-2 font-mono text-sm text-[#F0EDE6]">
                                    {selectedAttempt.ip_address}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">{t('security.modal.createdAt')}</p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {formatDate(selectedAttempt.created_at)}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4 md:col-span-2">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">{t('security.modal.userAgent')}</p>
                                <p className="mt-2 break-words text-sm text-[#F0EDE6]">
                                    {selectedAttempt.user_agent || '—'}
                                </p>
                            </div>

                            <div className="rounded-xl border border-[#C9A84C]/15 bg-[#0B1015] p-4 md:col-span-2">
                                <p className="text-xs uppercase tracking-wide text-[#7A8394]">{t('security.modal.blockedUntil')}</p>
                                <p className="mt-2 text-sm text-[#F0EDE6]">
                                    {selectedAttempt.blocked_until
                                        ? formatDate(selectedAttempt.blocked_until)
                                        : '—'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default SecurityPage;
