import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps {
    variant?: 'active' | 'suspended' | 'warning' | 'info' | 'inactive';
    children: React.ReactNode;
    className?: string;
}

const Badge: React.FC<BadgeProps> = ({ variant = 'active', children, className }) => {
    const variants = {
        active: 'badge-active',
        suspended: 'badge-suspended',
        warning: 'inline-flex items-center rounded-full border border-amber-500/50 bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-500',
        info: 'inline-flex items-center rounded-full border border-blue-500/50 bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-400',
        inactive: 'inline-flex items-center rounded-full border border-[#7A8394]/40 bg-[#7A8394]/15 px-3 py-1 text-xs font-semibold text-[#7A8394]',
    };

    return (
        <span className={cn(variants[variant], className)}>
            {children}
        </span>
    );
};

export default Badge;
