// src/pages/ServiceAccountsPage.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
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
    Check,
    Copy,
    Edit,
    Key,
    KeyRound,
    Loader2,
    Plus,
    RotateCcw,
    Search,
    Server,
    Trash2,
    TriangleAlert,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';

import { formatDate } from '@/lib/formatters';
import { hasPermission } from '@/lib/permissions';
import useAuthStore from '@/lib/store/authStore';

import {
    createApiKey,
    createServiceAccount,
    getApiKeys,
    getServiceAccounts,
    revokeApiKey,
    rotateApiKey,
    updateServiceAccount,
    type ApiKey,
    type ServiceAccount,
} from '@/lib/api/serviceAccountsApi';

// ── Schema factories + derived types ──────────────────────────────────────────
// Factories are called inside useMemo([t]) so validation messages follow the
// active language. Types are derived via z.infer to stay in sync with schemas.

function makeSaSchema(t: (key: string) => string) {
    return z.object({
        name: z.string().trim().min(2, t('serviceAccounts.validation.nameTooShort')),
    });
}

function makeSaEditSchema(t: (key: string) => string) {
    return z.object({
        name: z.string().trim().min(2, t('serviceAccounts.validation.nameTooShort')),
        status: z.enum(['active', 'inactive']),
    });
}

function makeApiKeySchema(t: (key: string) => string) {
    return z.object({
        name: z.string().trim().min(2, t('serviceAccounts.validation.keyNameTooShort')),
    });
}

type SaFormValues = z.infer<ReturnType<typeof makeSaSchema>>;
type SaEditFormValues = z.infer<ReturnType<typeof makeSaEditSchema>>;
type ApiKeyFormValues = z.infer<ReturnType<typeof makeApiKeySchema>>;

// ── Component ─────────────────────────────────────────────────────────────────

const ServiceAccountsPage: React.FC = () => {
    const { t } = useTranslation();

    // ── Schemas ───────────────────────────────────────────────────────────────
    // z.string().trim() validates the trimmed value, so '  a' fails min(2) as
    // expected and avoids a superfluous server-side round-trip.

    const saSchema = useMemo(() => makeSaSchema(t), [t]);
    const saEditSchema = useMemo(() => makeSaEditSchema(t), [t]);
    const apiKeySchema = useMemo(() => makeApiKeySchema(t), [t]);

    const permissions = useAuthStore((state) => state.permissions);
    const canManageKeys = hasPermission(permissions, 'admin.api_keys.manage');

    // ── Service Accounts state ────────────────────────────────────────────────

    const [accounts, setAccounts] = useState<ServiceAccount[]>([]);
    const [isLoadingSA, setIsLoadingSA] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalAccounts, setTotalAccounts] = useState(0);
    const perPage = 15;

    const [searchInput, setSearchInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestLoadRequestIdRef = useRef(0);
    const latestKeysAccountIdRef = useRef<string | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    // ── SA modals ─────────────────────────────────────────────────────────────

    const [isSaModalOpen, setIsSaModalOpen] = useState(false);
    const [editingSA, setEditingSA] = useState<ServiceAccount | null>(null);
    const [isSubmittingSA, setIsSubmittingSA] = useState(false);

    const createSAForm = useForm<SaFormValues>({
        resolver: zodResolver(saSchema),
        defaultValues: { name: '' },
    });

    const editSAForm = useForm<SaEditFormValues>({
        resolver: zodResolver(saEditSchema),
        defaultValues: { name: '', status: 'active' },
    });

    // ── API Keys modal ────────────────────────────────────────────────────────

    const [isKeysModalOpen, setIsKeysModalOpen] = useState(false);
    const [keysAccount, setKeysAccount] = useState<ServiceAccount | null>(null);
    const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
    const [isLoadingKeys, setIsLoadingKeys] = useState(false);
    const [isSubmittingKey, setIsSubmittingKey] = useState(false);
    const [rotatingKeyId, setRotatingKeyId] = useState<string | null>(null);
    const [revokingKeyId, setRevokingKeyId] = useState<string | null>(null);

    const createKeyForm = useForm<ApiKeyFormValues>({
        resolver: zodResolver(apiKeySchema),
        defaultValues: { name: '' },
    });

    // ── Plain key reveal modal ────────────────────────────────────────────────

    const [isRevealModalOpen, setIsRevealModalOpen] = useState(false);
    const [revealedKey, setRevealedKey] = useState('');
    const [revealedKeyName, setRevealedKeyName] = useState('');
    const [hasCopied, setHasCopied] = useState(false);
    const [hasAcknowledged, setHasAcknowledged] = useState(false);

    // ── Load service accounts ─────────────────────────────────────────────────

    const loadAccounts = useCallback(
        async (pageOverride?: number, qOverride?: string) => {
            const requestId = ++latestLoadRequestIdRef.current;
            const targetPage = pageOverride ?? currentPage;
            const targetQuery = qOverride !== undefined ? qOverride : searchQuery;

            setIsLoadingSA(true);

            try {
                const result = await getServiceAccounts({
                    page: targetPage,
                    per_page: perPage,
                    q: targetQuery || undefined,
                });

                if (latestLoadRequestIdRef.current !== requestId) return;

                if (!result.ok) {
                    toast.error(result.error.message || t('serviceAccounts.toast.loadError'));
                    return;
                }

                setAccounts(result.data.data);
                setCurrentPage(result.data.meta.current_page);
                setTotalPages(result.data.meta.last_page);
                setTotalAccounts(result.data.meta.total);
            } finally {
                if (latestLoadRequestIdRef.current === requestId) {
                    setIsLoadingSA(false);
                }
            }
        },
        [currentPage, searchQuery, t],
    );

    useEffect(() => {
        void loadAccounts();
    }, [loadAccounts]);

    // ── SA form handlers ──────────────────────────────────────────────────────

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchInput(value);
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }
        searchTimeoutRef.current = setTimeout(() => {
            setSearchQuery(value.trim());
            setCurrentPage(1);
        }, 300);
    };

    const closeSAModal = () => {
        setIsSaModalOpen(false);
        setEditingSA(null);
        setIsSubmittingSA(false);
        createSAForm.reset({ name: '' });
        editSAForm.reset({ name: '', status: 'active' });
    };

    const handleCreateSA = () => {
        setEditingSA(null);
        createSAForm.reset({ name: '' });
        setIsSaModalOpen(true);
    };

    const handleEditSA = useCallback(
        (account: ServiceAccount) => {
            setEditingSA(account);
            editSAForm.reset({
                name: account.name,
                status: account.status === 'active' ? 'active' : 'inactive',
            });
            setIsSaModalOpen(true);
        },
        [editSAForm],
    );

    const onCreateSASubmit = async (data: SaFormValues) => {
        setIsSubmittingSA(true);

        try {
            const result = await createServiceAccount({ name: data.name.trim() });

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    const details = result.error.details as Record<string, string[]>;
                    if (details.name?.[0]) {
                        createSAForm.setError('name', { message: details.name[0] });
                        return;
                    }
                }
                toast.error(result.error.message || t('serviceAccounts.toast.createError'));
                return;
            }

            toast.success(t('serviceAccounts.toast.createSuccess'));
            closeSAModal();
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
                searchTimeoutRef.current = null;
            }
            setSearchInput('');
            setSearchQuery('');
            await loadAccounts(1, '');
        } finally {
            setIsSubmittingSA(false);
        }
    };

    const onEditSASubmit = async (data: SaEditFormValues) => {
        if (!editingSA) return;

        setIsSubmittingSA(true);

        try {
            const result = await updateServiceAccount(editingSA.id, {
                name: data.name.trim(),
                status: data.status,
            });

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    const details = result.error.details as Record<string, string[]>;
                    if (details.name?.[0]) {
                        editSAForm.setError('name', { message: details.name[0] });
                        return;
                    }
                }
                toast.error(result.error.message || t('serviceAccounts.toast.updateError'));
                return;
            }

            toast.success(t('serviceAccounts.toast.updateSuccess'));
            closeSAModal();
            await loadAccounts();
        } finally {
            setIsSubmittingSA(false);
        }
    };

    // ── API Keys handlers ─────────────────────────────────────────────────────

    const loadApiKeys = useCallback(
        async (accountId: string) => {
            latestKeysAccountIdRef.current = accountId;
            setIsLoadingKeys(true);

            try {
                const result = await getApiKeys(accountId);

                // Discard stale responses if the user switched to a different account
                if (latestKeysAccountIdRef.current !== accountId) return;

                if (!result.ok) {
                    toast.error(result.error.message || t('serviceAccounts.toast.keysLoadError'));
                    return;
                }

                setApiKeys(result.data.data);
            } finally {
                if (latestKeysAccountIdRef.current === accountId) {
                    setIsLoadingKeys(false);
                }
            }
        },
        [t],
    );

    const handleOpenKeysModal = useCallback(
        (account: ServiceAccount) => {
            setKeysAccount(account);
            setApiKeys([]);
            createKeyForm.reset({ name: '' });
            setIsKeysModalOpen(true);
            void loadApiKeys(account.id);
        },
        [loadApiKeys, createKeyForm],
    );

    const closeKeysModal = () => {
        latestKeysAccountIdRef.current = null;
        setIsKeysModalOpen(false);
        setKeysAccount(null);
        setApiKeys([]);
        setIsLoadingKeys(false);
        setIsSubmittingKey(false);
        setRotatingKeyId(null);
        setRevokingKeyId(null);
        createKeyForm.reset({ name: '' });
    };

    const onCreateKeySubmit = async (data: ApiKeyFormValues) => {
        if (!keysAccount) return;

        setIsSubmittingKey(true);

        try {
            const result = await createApiKey(keysAccount.id, { name: data.name.trim() });

            if (!result.ok) {
                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    const details = result.error.details as Record<string, string[]>;
                    if (details.name?.[0]) {
                        createKeyForm.setError('name', { message: details.name[0] });
                        return;
                    }
                }
                toast.error(result.error.message || t('serviceAccounts.toast.keyCreateError'));
                return;
            }

            createKeyForm.reset({ name: '' });
            void loadApiKeys(keysAccount.id);

            setRevealedKey(result.data.plain_key);
            setRevealedKeyName(result.data.api_key.name);
            setHasCopied(false);
            setHasAcknowledged(false);
            setIsRevealModalOpen(true);
        } finally {
            setIsSubmittingKey(false);
        }
    };

    const handleRotateKey = useCallback(async (key: ApiKey) => {
        const confirmed = window.confirm(
            t('serviceAccounts.confirm.rotateMessage', { name: key.name }),
        );

        if (!confirmed) return;

        setRotatingKeyId(key.id);

        try {
            const result = await rotateApiKey(key.id);

            if (!result.ok) {
                toast.error(result.error.message || t('serviceAccounts.toast.keyRotateError'));
                return;
            }

            if (keysAccount) void loadApiKeys(keysAccount.id);

            setRevealedKey(result.data.plain_key);
            setRevealedKeyName(result.data.api_key.name);
            setHasCopied(false);
            setHasAcknowledged(false);
            setIsRevealModalOpen(true);
        } finally {
            setRotatingKeyId(null);
        }
    }, [t, keysAccount, loadApiKeys]);

    const handleRevokeKey = useCallback(async (key: ApiKey) => {
        const confirmed = window.confirm(
            t('serviceAccounts.confirm.revokeMessage', { name: key.name }),
        );

        if (!confirmed) return;

        setRevokingKeyId(key.id);

        try {
            const result = await revokeApiKey(key.id);

            if (!result.ok) {
                toast.error(result.error.message || t('serviceAccounts.toast.keyRevokeError'));
                return;
            }

            toast.success(t('serviceAccounts.toast.keyRevokeSuccess'));
            if (keysAccount) void loadApiKeys(keysAccount.id);
        } finally {
            setRevokingKeyId(null);
        }
    }, [t, keysAccount, loadApiKeys]);

    const handleCopyKey = async () => {
        try {
            await navigator.clipboard.writeText(revealedKey);
            setHasCopied(true);
            toast.success(t('serviceAccounts.reveal.copied'));
        } catch {
            toast.error(t('serviceAccounts.reveal.copyFailed'));
        }
    };

    const closeRevealModal = () => {
        if (!hasAcknowledged) return;
        setIsRevealModalOpen(false);
        setRevealedKey('');
        setRevealedKeyName('');
        setHasCopied(false);
        setHasAcknowledged(false);
    };

    // ── Table columns ─────────────────────────────────────────────────────────

    const columns = useMemo<ColumnDef<ServiceAccount>[]>(
        () => [
            {
                accessorKey: 'name',
                header: t('serviceAccounts.table.name'),
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C9A84C]/20 bg-[#C9A84C]/10">
                            <Server size={15} className="text-[#C9A84C]" />
                        </div>
                        <div>
                            <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                            <p className="text-xs text-[#7A8394]">{row.original.id}</p>
                        </div>
                    </div>
                ),
            },
            {
                accessorKey: 'status',
                header: t('serviceAccounts.table.status'),
                cell: ({ row }) => {
                    const status = row.original.status;
                    return status === 'active' ? (
                        <Badge variant="active">{t('serviceAccounts.status.active')}</Badge>
                    ) : (
                        <Badge variant="inactive">{t('serviceAccounts.status.inactive')}</Badge>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: t('serviceAccounts.table.createdAt'),
                cell: ({ row }) => (
                    <span className="text-sm text-[#7A8394]">{formatDate(row.original.created_at, '—')}</span>
                ),
            },
            {
                id: 'actions',
                header: t('serviceAccounts.table.actions'),
                cell: ({ row }) => (
                    <div className="flex items-center gap-3">
                        <Tooltip
                            content={
                                canManageKeys
                                    ? t('serviceAccounts.tooltips.manageKeys')
                                    : t('serviceAccounts.tooltips.noKeysPermission')
                            }
                        >
                            <button
                                type="button"
                                onClick={() => handleOpenKeysModal(row.original)}
                                disabled={!canManageKeys}
                                aria-label={
                                    canManageKeys
                                        ? t('serviceAccounts.tooltips.manageKeys')
                                        : t('serviceAccounts.tooltips.noKeysPermission')
                                }
                                className="cursor-pointer text-[#1AAE7A] transition-colors hover:text-[#3fd6a4] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <KeyRound size={18} />
                            </button>
                        </Tooltip>

                        <Tooltip content={t('serviceAccounts.tooltips.editAccount')}>
                            <button
                                type="button"
                                onClick={() => handleEditSA(row.original)}
                                aria-label={t('serviceAccounts.tooltips.editAccount')}
                                className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                            >
                                <Edit size={18} />
                            </button>
                        </Tooltip>
                    </div>
                ),
            },
        ],
        [t, handleOpenKeysModal, handleEditSA, canManageKeys],
    );

    const table = useReactTable({
        data: accounts,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    // ── API Keys sub-table columns ────────────────────────────────────────────

    const keyColumns = useMemo<ColumnDef<ApiKey>[]>(
        () => [
            {
                accessorKey: 'name',
                header: t('serviceAccounts.keysTable.name'),
                cell: ({ row }) => (
                    <div className="flex items-center gap-2">
                        <Key size={14} className="shrink-0 text-[#C9A84C]" />
                        <div>
                            <p className="font-medium text-[#F0EDE6]">{row.original.name}</p>
                            <p className="font-mono text-xs text-[#7A8394]">{row.original.key_prefix}…</p>
                        </div>
                    </div>
                ),
            },
            {
                id: 'state',
                header: t('serviceAccounts.keysTable.state'),
                cell: ({ row }) => {
                    if (row.original.revoked_at) {
                        return <Badge variant="inactive">{t('serviceAccounts.keyState.revoked')}</Badge>;
                    }
                    if (row.original.expires_at && new Date(row.original.expires_at) < new Date()) {
                        return <Badge variant="inactive">{t('serviceAccounts.keyState.expired')}</Badge>;
                    }
                    return <Badge variant="active">{t('serviceAccounts.keyState.active')}</Badge>;
                },
            },
            {
                accessorKey: 'last_used_at',
                header: t('serviceAccounts.keysTable.lastUsed'),
                cell: ({ row }) => (
                    <span className="text-xs text-[#7A8394]">{formatDate(row.original.last_used_at, '—')}</span>
                ),
            },
            {
                id: 'keyActions',
                header: t('serviceAccounts.keysTable.actions'),
                cell: ({ row }) => {
                    const isRevoked = !!row.original.revoked_at;
                    const isRotating = rotatingKeyId === row.original.id;
                    const isRevoking = revokingKeyId === row.original.id;

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip
                                content={
                                    isRevoked
                                        ? t('serviceAccounts.tooltips.alreadyRevoked')
                                        : t('serviceAccounts.tooltips.rotateKey')
                                }
                            >
                                <button
                                    type="button"
                                    onClick={() => void handleRotateKey(row.original)}
                                    disabled={isRevoked || isRotating || isRevoking}
                                    aria-label={
                                        isRevoked
                                            ? t('serviceAccounts.tooltips.alreadyRevoked')
                                            : t('serviceAccounts.tooltips.rotateKey')
                                    }
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {isRotating ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <RotateCcw size={16} />
                                    )}
                                </button>
                            </Tooltip>

                            <Tooltip
                                content={
                                    isRevoked
                                        ? t('serviceAccounts.tooltips.alreadyRevoked')
                                        : t('serviceAccounts.tooltips.revokeKey')
                                }
                            >
                                <button
                                    type="button"
                                    onClick={() => void handleRevokeKey(row.original)}
                                    disabled={isRevoked || isRevoking || isRotating}
                                    aria-label={
                                        isRevoked
                                            ? t('serviceAccounts.tooltips.alreadyRevoked')
                                            : t('serviceAccounts.tooltips.revokeKey')
                                    }
                                    className="cursor-pointer text-red-400 transition-colors hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {isRevoking ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Trash2 size={16} />
                                    )}
                                </button>
                            </Tooltip>
                        </div>
                    );
                },
            },
        ],
        [t, rotatingKeyId, revokingKeyId, handleRotateKey, handleRevokeKey],
    );

    const keysTable = useReactTable({
        data: apiKeys,
        columns: keyColumns,
        getCoreRowModel: getCoreRowModel(),
    });

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('serviceAccounts.title')}</h1>
                    <p className="mt-2 text-sm text-[#7A8394]">{t('serviceAccounts.subtitle')}</p>
                </div>

                <Button variant="gold" onClick={handleCreateSA}>
                    <Plus size={20} className="mr-2" />
                    {t('serviceAccounts.actions.create')}
                </Button>
            </div>

            {/* Search */}
            <div className="glass-card border-[#C9A84C]/20 p-6">
                <div className="relative max-w-xl">
                    <Search
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7A8394]"
                        size={18}
                    />
                    <input
                        type="text"
                        value={searchInput}
                        onChange={handleSearchChange}
                        placeholder={t('serviceAccounts.search.placeholder')}
                        aria-label={t('serviceAccounts.search.placeholder')}
                        className="kf-input !pl-10"
                    />
                </div>
            </div>

            {/* Table */}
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
                            {isLoadingSA ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        <div className="flex items-center justify-center gap-3">
                                            <Loader2 size={18} className="animate-spin text-[#C9A84C]" />
                                            {t('serviceAccounts.table.loading')}
                                        </div>
                                    </td>
                                </tr>
                            ) : accounts.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        {t('serviceAccounts.table.noResults')}
                                    </td>
                                </tr>
                            ) : (
                                table.getRowModel().rows.map((row, index) => (
                                    <tr
                                        key={row.id}
                                        className={`transition-colors hover:bg-[#C9A84C]/5 ${index % 2 === 0 ? 'bg-transparent' : 'bg-[#080C10]/25'}`}
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <td
                                                key={cell.id}
                                                className="px-6 py-4 text-sm text-[#F0EDE6]"
                                            >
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
                <div className="flex flex-col gap-4 border-t border-[#C9A84C]/20 p-4 md:flex-row md:items-center md:justify-between">
                    <p className="text-sm text-[#7A8394]">
                        {totalAccounts > 0
                            ? t('serviceAccounts.pagination.page', {
                                current: currentPage,
                                total: totalPages,
                                count: totalAccounts,
                            })
                            : t('serviceAccounts.pagination.noResults')}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage <= 1 || isLoadingSA}
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            {t('serviceAccounts.pagination.previous')}
                        </Button>

                        <Button
                            variant="outline-gold"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage >= totalPages || isLoadingSA}
                        >
                            {t('serviceAccounts.pagination.next')}
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* ── Create / Edit SA Modal ───────────────────────────────────────── */}
            <Modal
                isOpen={isSaModalOpen}
                onClose={closeSAModal}
                title={
                    editingSA
                        ? t('serviceAccounts.form.editTitle')
                        : t('serviceAccounts.form.createTitle')
                }
                size="md"
            >
                {editingSA ? (
                    <form onSubmit={editSAForm.handleSubmit(onEditSASubmit)} className="space-y-4">
                        <Input
                            label={t('serviceAccounts.form.name')}
                            error={editSAForm.formState.errors.name?.message}
                            {...editSAForm.register('name')}
                        />

                        <div className="space-y-1">
                            <label htmlFor="sa-edit-status" className="block text-sm font-medium text-[#F0EDE6]">
                                {t('serviceAccounts.form.status')}
                            </label>
                            <select
                                id="sa-edit-status"
                                {...editSAForm.register('status')}
                                className="kf-input"
                            >
                                <option value="active">{t('serviceAccounts.status.active')}</option>
                                <option value="inactive">{t('serviceAccounts.status.inactive')}</option>
                            </select>
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeSAModal}
                                disabled={isSubmittingSA}
                            >
                                {t('serviceAccounts.actions.cancel')}
                            </Button>

                            <Button type="submit" variant="gold" disabled={isSubmittingSA}>
                                {isSubmittingSA
                                    ? t('serviceAccounts.actions.saving')
                                    : t('serviceAccounts.actions.updateAccount')}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={createSAForm.handleSubmit(onCreateSASubmit)} className="space-y-4">
                        <Input
                            label={t('serviceAccounts.form.name')}
                            error={createSAForm.formState.errors.name?.message}
                            {...createSAForm.register('name')}
                        />

                        <div className="flex justify-end gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline-gold"
                                onClick={closeSAModal}
                                disabled={isSubmittingSA}
                            >
                                {t('serviceAccounts.actions.cancel')}
                            </Button>

                            <Button type="submit" variant="gold" disabled={isSubmittingSA}>
                                {isSubmittingSA
                                    ? t('serviceAccounts.actions.creating')
                                    : t('serviceAccounts.actions.create')}
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* ── API Keys Modal ───────────────────────────────────────────────── */}
            <Modal
                isOpen={isKeysModalOpen}
                onClose={closeKeysModal}
                title={
                    keysAccount
                        ? t('serviceAccounts.keysModal.titleWithAccount', { name: keysAccount.name })
                        : t('serviceAccounts.keysModal.title')
                }
                size="lg"
            >
                <div className="space-y-6">
                    {/* Create new key form */}
                    <div className="rounded-xl border border-[#C9A84C]/20 bg-[#080C10]/40 p-4">
                        <p className="mb-3 text-sm font-medium text-[#F0EDE6]">
                            {t('serviceAccounts.keysModal.createKeyTitle')}
                        </p>
                        <form
                            onSubmit={createKeyForm.handleSubmit(onCreateKeySubmit)}
                            className="flex items-end gap-3"
                        >
                            <div className="flex-1">
                                <Input
                                    label={t('serviceAccounts.form.keyName')}
                                    error={createKeyForm.formState.errors.name?.message}
                                    {...createKeyForm.register('name')}
                                />
                            </div>
                            <Button
                                type="submit"
                                variant="gold"
                                disabled={isSubmittingKey}
                                className="shrink-0"
                            >
                                {isSubmittingKey ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <Plus size={16} />
                                )}
                                <span className="ml-2">
                                    {isSubmittingKey
                                        ? t('serviceAccounts.actions.creating')
                                        : t('serviceAccounts.keysModal.addKey')}
                                </span>
                            </Button>
                        </form>
                    </div>

                    {/* Keys sub-table */}
                    <div className="overflow-hidden rounded-xl border border-[#C9A84C]/15">
                        <table className="w-full">
                            <thead className="border-b border-[#C9A84C]/20 bg-[#080C10]/50">
                                {keysTable.getHeaderGroups().map((headerGroup) => (
                                    <tr key={headerGroup.id}>
                                        {headerGroup.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="px-4 py-3 text-left text-xs font-semibold text-[#F0EDE6]"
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
                                {isLoadingKeys ? (
                                    <tr>
                                        <td
                                            colSpan={keyColumns.length}
                                            className="px-4 py-8 text-center text-[#7A8394]"
                                        >
                                            <div className="flex items-center justify-center gap-3">
                                                <Loader2 size={16} className="animate-spin text-[#C9A84C]" />
                                                {t('serviceAccounts.keysTable.loading')}
                                            </div>
                                        </td>
                                    </tr>
                                ) : apiKeys.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={keyColumns.length}
                                            className="px-4 py-8 text-center text-sm text-[#7A8394]"
                                        >
                                            {t('serviceAccounts.keysTable.noKeys')}
                                        </td>
                                    </tr>
                                ) : (
                                    keysTable.getRowModel().rows.map((row, index) => (
                                        <tr
                                            key={row.id}
                                            className={`transition-colors hover:bg-[#C9A84C]/5 ${index % 2 === 0 ? 'bg-transparent' : 'bg-[#080C10]/25'}`}
                                        >
                                            {row.getVisibleCells().map((cell) => (
                                                <td
                                                    key={cell.id}
                                                    className="px-4 py-3 text-sm text-[#F0EDE6]"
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

                    <div className="flex justify-end">
                        <Button type="button" variant="outline-gold" onClick={closeKeysModal}>
                            {t('serviceAccounts.actions.close')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* ── Plain Key Reveal Modal ───────────────────────────────────────── */}
            <Modal
                isOpen={isRevealModalOpen}
                onClose={closeRevealModal}
                title={t('serviceAccounts.reveal.title')}
                size="md"
            >
                <div className="space-y-4">
                    <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                        <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-400" />
                        <p className="text-sm text-amber-300">{t('serviceAccounts.reveal.warning')}</p>
                    </div>

                    <div>
                        <p className="mb-2 text-sm text-[#7A8394]">
                            {t('serviceAccounts.reveal.keyLabel', { name: revealedKeyName })}
                        </p>
                        <div className="flex items-center gap-2 rounded-lg border border-[#C9A84C]/20 bg-[#080C10]/80 p-3">
                            <code className="flex-1 break-all font-mono text-sm text-[#C9A84C]">
                                {revealedKey}
                            </code>
                            <button
                                type="button"
                                onClick={() => void handleCopyKey()}
                                className="shrink-0 cursor-pointer text-[#7A8394] transition-colors hover:text-[#C9A84C]"
                                aria-label={t('serviceAccounts.reveal.copy')}
                            >
                                {hasCopied ? (
                                    <Check size={16} className="text-[#1AAE7A]" />
                                ) : (
                                    <Copy size={16} />
                                )}
                            </button>
                        </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-3">
                        <input
                            type="checkbox"
                            checked={hasAcknowledged}
                            onChange={(e) => setHasAcknowledged(e.target.checked)}
                            className="h-4 w-4 accent-[#C9A84C]"
                        />
                        <span className="text-sm text-[#F0EDE6]">
                            {t('serviceAccounts.reveal.acknowledge')}
                        </span>
                    </label>

                    <div className="flex justify-end">
                        <Button
                            type="button"
                            variant="gold"
                            disabled={!hasAcknowledged}
                            onClick={closeRevealModal}
                        >
                            {t('serviceAccounts.reveal.done')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default ServiceAccountsPage;
