import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'gold' | 'outline-gold' | 'danger';
}

/*
 * FIX 7: Reemplazado motion.button por un button HTML nativo.
 */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ variant = 'gold', children, className, disabled, ...props }, ref) => {
        const variants = {
            gold: 'btn-gold',
            'outline-gold': 'btn-outline-gold',
            danger: 'bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 hover:border-red-500/50 inline-flex items-center justify-center rounded-lg px-6 py-3 font-semibold cursor-pointer transition-colors',
        };

        return (
            <button
                ref={ref}
                className={cn(
                    variants[variant],
                    // CSS transform para el efecto hover/active — sin JS overhead
                    !disabled && 'hover:scale-[1.02] active:scale-[0.98]',
                    'transform transition-transform duration-100',
                    disabled && 'opacity-50 cursor-not-allowed',
                    className
                )}
                disabled={disabled}
                style={{ willChange: 'transform' }}
                {...props}
            >
                {children}
            </button>
        );
    }
);

Button.displayName = 'Button';

export default Button;
