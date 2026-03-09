// src/pages/NotFoundPage.tsx

import React from 'react';
import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';

const NotFoundPage: React.FC = () => {
    return (
        <div className="flex min-h-screen items-center justify-center bg-[#05080B] px-6">
            <div className="w-full max-w-2xl rounded-2xl border border-[#C9A84C]/20 bg-[#080C10]/95 p-10 text-center shadow-[0_0_40px_rgba(0,0,0,0.35)] backdrop-blur-xl">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C9A84C]/20 bg-[#0D1218]">
                    <SearchX className="h-8 w-8 text-[#C9A84C]" />
                </div>

                <p className="text-sm font-medium uppercase tracking-[0.2em] text-[#C9A84C]">
                    Error 404
                </p>

                <h1 className="mt-3 text-3xl font-semibold text-[#F0EDE6]">
                    La ruta que buscas no existe
                </h1>

                <p className="mt-4 text-sm leading-6 text-[#7A8394]">
                    La URL puede estar incompleta, ser incorrecta o pertenecer a una
                    sección que todavía no está habilitada en este frontend.
                </p>

                <div className="mt-8 flex items-center justify-center">
                    <Link
                        to="/"
                        className="rounded-lg border border-[#C9A84C]/30 bg-[#C9A84C]/10 px-5 py-3 text-sm font-medium text-[#F0EDE6] transition-colors hover:bg-[#C9A84C]/20"
                    >
                        Volver al inicio
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default NotFoundPage;
