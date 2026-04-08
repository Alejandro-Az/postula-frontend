// src/pages/ReviewsAdminPage.tsx

import { useCallback, useEffect, useMemo, useState } from 'react';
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
    Star,
    StarOff,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Tooltip from '@/components/ui/Tooltip';
import TableSkeleton from '@/components/feedback/TableSkeleton';

import {
    getReviewsAdmin,
    toggleFeatureReview,
    deleteReview,
    type AdminReview,
    type GetReviewsAdminParams,
} from '@/lib/api/admin/reviewsAdminApi';
import useAuthStore from '@/lib/store/authStore';
import { hasPermission } from '@/lib/permissions';

const perPage = 15;

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
}

function renderStars(rating: number): string {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

const ReviewsAdminPage: React.FC = () => {
    const permissions = useAuthStore((s) => s.permissions);

    const canFeature = hasPermission(permissions, 'postula.reviews.feature');
    const canDelete = hasPermission(permissions, 'postula.reviews.delete');

    const [reviews, setReviews] = useState<AdminReview[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalReviews, setTotalReviews] = useState(0);

    const [ratingFilter, setRatingFilter] = useState<number | ''>('');
    const [isFeaturedFilter, setIsFeaturedFilter] = useState<boolean | ''>('');

    const [togglingId, setTogglingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [viewingReview, setViewingReview] = useState<AdminReview | null>(null);

    const fetchReviews = useCallback(
        async (
            pageOverride?: number,
            ratingOverride?: number | '',
            isFeaturedOverride?: boolean | '',
        ) => {
            const targetPage = pageOverride ?? currentPage;
            const targetRating = ratingOverride !== undefined ? ratingOverride : ratingFilter;
            const targetFeatured =
                isFeaturedOverride !== undefined ? isFeaturedOverride : isFeaturedFilter;

            setIsLoading(true);

            try {
                const params: GetReviewsAdminParams = {
                    page: targetPage,
                    per_page: perPage,
                };

                if (targetRating !== '') params.rating = targetRating;
                if (targetFeatured !== '') params.is_featured = targetFeatured;

                const result = await getReviewsAdmin(params);

                if (!result.ok) {
                    toast.error(result.error.message || 'Error al cargar las reviews');
                    return;
                }

                setReviews(result.data.data);
                setCurrentPage(result.data.meta.current_page);
                setTotalPages(result.data.meta.last_page);
                setTotalReviews(result.data.meta.total);
            } finally {
                setIsLoading(false);
            }
        },
        [currentPage, ratingFilter, isFeaturedFilter],
    );

    useEffect(() => {
        void fetchReviews();
    }, [fetchReviews]);

    const handleRatingChange = (value: number | '') => {
        setRatingFilter(value);
        setCurrentPage(1);
        void fetchReviews(1, value, isFeaturedFilter);
    };

    const handleFeaturedChange = (value: boolean | '') => {
        setIsFeaturedFilter(value);
        setCurrentPage(1);
        void fetchReviews(1, ratingFilter, value);
    };

    const handleToggleFeature = useCallback(
        async (review: AdminReview) => {
            setTogglingId(review.public_id);

            // Optimistic update
            setReviews((prev) =>
                prev.map((r) =>
                    r.public_id === review.public_id ? { ...r, is_featured: !review.is_featured } : r,
                ),
            );

            try {
                const result = await toggleFeatureReview(review.public_id, !review.is_featured);

                if (!result.ok) {
                    // Revert on failure
                    setReviews((prev) =>
                        prev.map((r) =>
                            r.public_id === review.public_id ? { ...r, is_featured: review.is_featured } : r,
                        ),
                    );
                    toast.error(result.error.message || 'Error al actualizar la review');
                    return;
                }

                toast.success(
                    review.is_featured ? 'Review quitada de destacados' : 'Review destacada',
                );
            } finally {
                setTogglingId(null);
            }
        },
        [],
    );

    const handleDelete = useCallback(
        async (id: string) => {
            const confirmed = window.confirm('Eliminar esta review?');
            if (!confirmed) return;

            setDeletingId(id);

            try {
                const result = await deleteReview(id);

                if (!result.ok) {
                    toast.error(result.error.message || 'Error al eliminar la review');
                    return;
                }

                toast.success('Review eliminada');

                if (reviews.length === 1 && currentPage > 1) {
                    setCurrentPage((prev) => prev - 1);
                    return;
                }

                await fetchReviews();
            } finally {
                setDeletingId(null);
            }
        },
        [reviews.length, currentPage, fetchReviews],
    );

    const columns = useMemo<ColumnDef<AdminReview>[]>(
        () => [
            {
                id: 'user_name',
                header: 'Usuario',
                accessorFn: (row) => row.user.name,
                cell: ({ getValue }) => (
                    <span className="font-medium text-[#F0EDE6]">{getValue() as string}</span>
                ),
            },
            {
                accessorKey: 'rating',
                header: 'Rating',
                cell: ({ getValue }) => (
                    <span className="text-[#C9A84C]">{renderStars(getValue() as number)}</span>
                ),
            },
            {
                accessorKey: 'content',
                header: 'Contenido',
                cell: ({ getValue }) => {
                    const text = getValue() as string;
                    return (
                        <span className="text-[#7A8394]">
                            {text.length > 80 ? text.slice(0, 80) + '…' : text}
                        </span>
                    );
                },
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
                accessorKey: 'created_at',
                header: 'Fecha',
                cell: ({ getValue }) => (
                    <span className="text-[#7A8394]">{formatDate(getValue() as string)}</span>
                ),
            },
            {
                id: 'actions',
                header: 'Acciones',
                cell: ({ row }) => {
                    const review = row.original;
                    const isToggling = togglingId === review.public_id;
                    const isDeleting = deletingId === review.public_id;

                    return (
                        <div className="flex items-center gap-3">
                            <Tooltip content="Ver completa">
                                <button
                                    type="button"
                                    aria-label="Ver completa"
                                    onClick={() => setViewingReview(review)}
                                    className="cursor-pointer text-[#C9A84C] transition-colors hover:text-[#E5C56B]"
                                >
                                    <Eye size={18} />
                                </button>
                            </Tooltip>

                            {canFeature && (
                                <Tooltip
                                    content={review.is_featured ? 'Quitar destaque' : 'Destacar'}
                                >
                                    <button
                                        type="button"
                                        aria-label={review.is_featured ? 'Quitar destaque' : 'Destacar'}
                                        onClick={() => void handleToggleFeature(review)}
                                        disabled={isToggling}
                                        className="cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {isToggling ? (
                                            <Loader2 size={18} className="animate-spin text-[#7A8394]" />
                                        ) : review.is_featured ? (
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
                                        onClick={() => void handleDelete(review.public_id)}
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
        [togglingId, deletingId, canFeature, canDelete, handleToggleFeature, handleDelete],
    );

    const table = useReactTable({
        data: reviews,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualPagination: true,
        pageCount: totalPages,
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-[#F0EDE6]">Reviews</h1>
                <p className="mt-2 text-sm text-[#7A8394]">
                    Resenas de candidatos sobre la plataforma
                </p>
            </div>

            <div className="glass-card border-[#C9A84C]/20 p-6">
                <div className="flex flex-col gap-4 lg:flex-row">
                    <div className="w-full lg:w-56">
                        <select
                            value={ratingFilter}
                            onChange={(e) => {
                                const val = e.target.value;
                                handleRatingChange(val === '' ? '' : Number(val));
                            }}
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todos los ratings</option>
                            <option value="1">⭐ 1</option>
                            <option value="2">⭐⭐ 2</option>
                            <option value="3">⭐⭐⭐ 3</option>
                            <option value="4">⭐⭐⭐⭐ 4</option>
                            <option value="5">⭐⭐⭐⭐⭐ 5</option>
                        </select>
                    </div>

                    <div className="w-full lg:w-56">
                        <select
                            value={
                                isFeaturedFilter === ''
                                    ? ''
                                    : isFeaturedFilter
                                    ? 'true'
                                    : 'false'
                            }
                            onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') handleFeaturedChange('');
                                else handleFeaturedChange(val === 'true');
                            }}
                            className="kf-input cursor-pointer appearance-none"
                        >
                            <option value="">Todas</option>
                            <option value="true">Destacadas</option>
                            <option value="false">No destacadas</option>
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
                                            srLabel="Cargando reviews..."
                                        />
                                    </td>
                                </tr>
                            ) : reviews.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="px-6 py-12 text-center text-[#7A8394]"
                                    >
                                        No hay reviews para mostrar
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
                        {totalReviews > 0
                            ? `${totalReviews} reviews encontradas · Página ${currentPage} de ${totalPages}`
                            : 'Sin resultados'}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline-gold"
                            onClick={() => {
                                const prev = Math.max(1, currentPage - 1);
                                setCurrentPage(prev);
                                void fetchReviews(prev);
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
                                void fetchReviews(next);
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
                isOpen={viewingReview !== null}
                onClose={() => setViewingReview(null)}
                title="Review completa"
                size="md"
            >
                {viewingReview && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Usuario
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">{viewingReview.user.name}</p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Rating
                                </p>
                                <p className="mt-1 text-[#C9A84C]">
                                    {renderStars(viewingReview.rating)}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Destacada
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {viewingReview.is_featured ? 'Sí' : 'No'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                    Fecha
                                </p>
                                <p className="mt-1 text-[#F0EDE6]">
                                    {formatDate(viewingReview.created_at)}
                                </p>
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#7A8394]">
                                Contenido
                            </p>
                            <p className="mt-1 text-[#F0EDE6] leading-relaxed">
                                {viewingReview.content}
                            </p>
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button
                                variant="outline-gold"
                                onClick={() => setViewingReview(null)}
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

export default ReviewsAdminPage;

