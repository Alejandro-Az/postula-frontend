// src/components/feedback/InlineAlert.tsx

import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

interface InlineAlertProps {
    variant: AlertVariant;
    title: string;
    message?: string;
    className?: string;
}

const variantConfig: Record<AlertVariant, { icon: React.ElementType; classes: string }> = {
    info: {
        icon: Info,
        classes: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
    },
    success: {
        icon: CheckCircle2,
        classes: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    },
    warning: {
        icon: AlertTriangle,
        classes: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    },
    error: {
        icon: AlertCircle,
        classes: 'border-red-500/30 bg-red-500/10 text-red-400',
    },
};

const InlineAlert: React.FC<InlineAlertProps> = ({
    variant,
    title,
    message,
    className = '',
}) => {
    const { icon: Icon, classes } = variantConfig[variant];

    return (
        <div className={`flex items-start gap-4 rounded-xl border p-4 ${classes} ${className}`}>
            <Icon className="mt-0.5 shrink-0" size={20} />
            <div className="flex-1">
                <h3 className="text-sm font-medium">{title}</h3>
                {message && (
                    <p className="mt-1 text-sm leading-relaxed opacity-80">{message}</p>
                )}
            </div>
        </div>
    );
};

export default InlineAlert;
