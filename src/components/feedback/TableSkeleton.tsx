// src/components/feedback/TableSkeleton.tsx

import React from 'react';

interface TableSkeletonProps {
    /** Número de filas simuladas (default: 5). */
    rows?: number;
    /** Número de columnas simuladas (default: 4). */
    columns?: number;
    /** Texto accesible para lectores de pantalla. */
    srLabel?: string;
}

/**
 * Skeleton loader para tablas con paginación server-side.
 *
 * Replica la estructura visual de las tablas del core
 * (alto de fila, padding, alternancia) para evitar
 * layout shift cuando los datos reales llegan.
 */
const TableSkeleton: React.FC<TableSkeletonProps> = ({
    rows = 5,
    columns = 4,
    srLabel = 'Cargando datos...',
}) => {
    return (
        <div aria-busy="true" role="status">
            <span className="sr-only">{srLabel}</span>

            {Array.from({ length: rows }).map((_, rowIndex) => (
                <div
                    key={rowIndex}
                    className={`flex items-center gap-6 px-6 py-4 ${
                        rowIndex % 2 === 0 ? 'bg-transparent' : 'bg-[#080C10]/25'
                    }`}
                >
                    {Array.from({ length: columns }).map((_, colIndex) => {
                        // Layout flexible para adaptarse al número de columnas
                        // Última columna: ancho fijo para acciones
                        // El resto: crecen equitativamente (flex-1)
                        const isLastColumn = colIndex === columns - 1;
                        const widthClass = isLastColumn ? 'w-16 flex-none' : 'flex-1 min-w-0';

                        return (
                            <div key={colIndex} className={`${widthClass} space-y-2`}>
                                <div className="h-3.5 animate-pulse rounded bg-[#7A8394]/15" />
                                {colIndex === 0 && (
                                    <div className="h-2.5 w-2/3 animate-pulse rounded bg-[#7A8394]/10" />
                                )}
                            </div>
                        );
                    })}
                </div>
            ))}
        </div>
    );
};

export default TableSkeleton;
