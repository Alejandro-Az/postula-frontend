// src/pages/ForbiddenPage.tsx

import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

const ForbiddenPage: React.FC = () => {
    return (
        <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center px-6">
            <div className="w-full max-w-2xl rounded-2xl border border-[#C9A84C]/20 bg-[#080C10]/95 p-10 text-center shadow-[0_0_40px_rgba(0,0,0,0.35)] backdrop-blur-xl">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10">
                    <ShieldAlert className="h-8 w-8 text-red-400" />
                </div>

                <p className="text-sm font-medium uppercase tracking-[0.2em] text-[#C9A84C]">
                    Acceso denegado
                </p>

                <h1 className="mt-3 text-3xl font-semibold text-[#F0EDE6]">
                    No tienes permiso para acceder a esta sección
                </h1>

                <p className="mt-4 text-sm leading-6 text-[#7A8394]">
                    Tu sesión está activa, pero tu cuenta no cuenta con el permiso
                    requerido para ver este módulo administrativo.
                </p>

                <div className="mt-8 flex items-center justify-center gap-4">
                    <Link
                        to="/dashboard"
                        className="rounded-lg border border-[#C9A84C]/30 bg-[#C9A84C]/10 px-5 py-3 text-sm font-medium text-[#F0EDE6] transition-colors hover:bg-[#C9A84C]/20"
                    >
                        Volver al dashboard
                    </Link>

                    <Link
                        to="/dashboard/profile"
                        className="rounded-lg border border-[#C9A84C]/20 px-5 py-3 text-sm font-medium text-[#7A8394] transition-colors hover:text-[#F0EDE6]"
                    >
                        Ir a mi perfil
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ForbiddenPage;
