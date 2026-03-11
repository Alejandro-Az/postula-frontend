// src/components/feedback/ModuleErrorBoundary.tsx

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import i18n from '@/lib/i18n';

interface ModuleErrorBoundaryProps {
    children: React.ReactNode;
    /** Cuando cualquier valor en este array cambia, el boundary se reinicia automáticamente. */
    resetKeys?: unknown[];
    /** Mensaje personalizado para el usuario. */
    fallbackMessage?: string;
}

interface ModuleErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}

/**
 * Error Boundary a nivel de módulo.
 *
 * Aísla errores de renderizado dentro de su subárbol,
 * evitando que una falla en una página desmonte el shell
 * completo (Sidebar, Topbar).
 *
 * Se reinicia automáticamente al cambiar de ruta si se le
 * pasa `resetKeys={[location.pathname]}`.
 */
class ModuleErrorBoundary extends React.Component<
    ModuleErrorBoundaryProps,
    ModuleErrorBoundaryState
> {
    constructor(props: ModuleErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidUpdate(prevProps: ModuleErrorBoundaryProps): void {
        if (!this.state.hasError) return;

        const prevKeys = prevProps.resetKeys ?? [];
        const nextKeys = this.props.resetKeys ?? [];

        if (prevKeys.length !== nextKeys.length) {
            this.setState({ hasError: false, error: null });
            return;
        }

        const changed = nextKeys.some(
            (key, index) => key !== prevKeys[index],
        );

        if (changed) {
            this.setState({ hasError: false, error: null });
        }
    }

    private handleRetry = (): void => {
        this.setState({ hasError: false, error: null });
    };

    render(): React.ReactNode {
        if (!this.state.hasError) {
            return this.props.children;
        }

        const message =
            this.props.fallbackMessage ??
            i18n.t('errorBoundary.message');

        return (
            <div className="flex min-h-[400px] items-center justify-center p-6">
                <div className="glass-card w-full max-w-lg border-red-500/20 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10">
                        <AlertTriangle className="h-7 w-7 text-red-400" />
                    </div>

                    <h2 className="text-lg font-semibold text-[#F0EDE6]">
                        {i18n.t('errorBoundary.title')}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-[#7A8394]">
                        {message}
                    </p>

                    {this.state.error && (
                        <p className="mt-3 rounded-lg bg-[#0D1318] px-4 py-2 text-xs text-red-400/80">
                            {this.state.error.message}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={this.handleRetry}
                        className="btn-outline-gold mt-6 gap-2 text-sm"
                    >
                        <RefreshCw size={16} />
                        {i18n.t('errorBoundary.retry')}
                    </button>
                </div>
            </div>
        );
    }
}

export default ModuleErrorBoundary;
