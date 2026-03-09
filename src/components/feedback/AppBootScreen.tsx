// src/components/feedback/AppBootScreen.tsx

import React from 'react';

interface AppBootScreenProps {
    message?: string;
}

const AppBootScreen: React.FC<AppBootScreenProps> = ({
    message = 'Cargando sesión...',
}) => {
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
};

export default AppBootScreen;
