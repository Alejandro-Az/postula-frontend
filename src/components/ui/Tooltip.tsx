import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface TooltipProps {
    children: React.ReactNode;
    content: React.ReactNode;
    position?: 'top' | 'bottom';
}

const Tooltip: React.FC<TooltipProps> = ({ children, content, position = 'top' }) => {
    const [isVisible, setIsVisible] = useState(false);

    const positionClasses = position === 'top' 
        ? "bottom-full mb-2" 
        : "top-full mt-2";

    const arrowClasses = position === 'top'
        ? "top-full border-t-[#C9A84C]/30 h-0 w-0 border-4 border-transparent"
        : "bottom-full border-b-[#C9A84C]/30 h-0 w-0 border-4 border-transparent";

    return (
        <div className="relative inline-block">
            <div
                onMouseEnter={() => setIsVisible(true)}
                onMouseLeave={() => setIsVisible(false)}
            >
                {children}
            </div>

            <AnimatePresence>
                {isVisible && (
                    <motion.div
                        initial={{ opacity: 0, y: position === 'top' ? 5 : -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: position === 'top' ? 5 : -5 }}
                        className={`absolute left-1/2 z-50 -translate-x-1/2 whitespace-pre-wrap min-w-[200px] max-w-[320px] rounded-lg border border-[#C9A84C]/30 bg-[#080C10] px-3 py-1.5 text-sm text-[#F0EDE6] shadow-lg pointer-events-none text-center ${positionClasses}`}
                    >
                        {content}
                        <div className={`absolute left-1/2 -translate-x-1/2 ${arrowClasses}`} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Tooltip;
