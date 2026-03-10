// src/components/feedback/PageSectionLoader.tsx

import React from 'react';
import { Loader2 } from 'lucide-react';

interface PageSectionLoaderProps {
    message?: string;
    minHeightClassName?: string;
}

const PageSectionLoader: React.FC<PageSectionLoaderProps> = ({
    message = 'Loading...',
    minHeightClassName = 'min-h-[200px]',
}) => {
    return (
        <div className={`flex w-full flex-col items-center justify-center gap-3 ${minHeightClassName}`}>
            <Loader2 className="h-8 w-8 animate-spin text-[#C9A84C]" />
            <p className="text-sm text-[#7A8394]">{message}</p>
        </div>
    );
};

export default PageSectionLoader;
