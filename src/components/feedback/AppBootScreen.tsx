// src/components/feedback/AppBootScreen.tsx

import React, { useEffect, useState } from 'react';
import JobertoAvatar from '../joberto/JobertoAvatar';

interface AppBootScreenProps {
    message?: string;
}

const AppBootScreen: React.FC<AppBootScreenProps> = ({
    message = 'Cargando sesión...',
}) => {
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setIsAdmin(window.location.pathname.startsWith('/dashboard'));
        }
    }, []);

    if (isAdmin) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#05080B] px-6">
                <div className="w-full max-w-md rounded-2xl border border-[#C9A84C]/20 bg-[#080C10]/95 p-8 text-center shadow-[0_0_40px_rgba(0,0,0,0.35)] backdrop-blur-xl">
                    <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C9A84C]/30 bg-[#0D1218]">
                        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C9A84C]/25 border-t-[#C9A84C]" />
                    </div>

                    <h1 className="text-lg font-semibold text-[#F0EDE6]">
                        Kaan Core
                    </h1>

                    <p className="mt-2 text-sm text-[#7A8394]">
                        {message}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center px-6 transition-colors" style={{ backgroundColor: 'var(--postula-bg)' }}>
            <div className="w-full max-w-md rounded-3xl border p-8 text-center shadow-xl transition-colors"
                 style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
                 
                <div className="mx-auto mb-6 flex justify-center">
                    <JobertoAvatar isLoading={true} />
                </div>

                <h1 className="text-xl font-bold" style={{ color: 'var(--postula-text)' }}>
                    Job f<span style={{ color: 'var(--postula-jade)' }}>AI</span>nder
                </h1>

                <p className="mt-2 text-sm font-medium" style={{ color: 'var(--postula-blue)' }}>
                    {message}
                </p>
            </div>
        </div>
    );
};

export default AppBootScreen;
