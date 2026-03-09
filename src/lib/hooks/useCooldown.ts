// src/lib/hooks/useCooldown.ts

import { useCallback, useEffect, useRef, useState } from 'react';

interface UseCooldownReturn {
    cooldown: number;
    isCoolingDown: boolean;
    startCooldown: (seconds: number) => void;
    resetCooldown: () => void;
}

export function useCooldown(initialValue = 0): UseCooldownReturn {
    const [cooldown, setCooldown] = useState(Math.max(0, Math.floor(initialValue)));
    const intervalRef = useRef<number | null>(null);

    const clearTimer = useCallback(() => {
        if (intervalRef.current !== null) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    const resetCooldown = useCallback(() => {
        clearTimer();
        setCooldown(0);
    }, [clearTimer]);

    const startCooldown = useCallback(
        (seconds: number) => {
            const normalized = Math.max(0, Math.floor(seconds));

            clearTimer();
            setCooldown(normalized);

            if (normalized <= 0) {
                return;
            }

            intervalRef.current = window.setInterval(() => {
                setCooldown((prev) => {
                    if (prev <= 1) {
                        clearTimer();
                        return 0;
                    }

                    return prev - 1;
                });
            }, 1000);
        },
        [clearTimer],
    );

    useEffect(() => {
        return () => {
            clearTimer();
        };
    }, [clearTimer]);

    return {
        cooldown,
        isCoolingDown: cooldown > 0,
        startCooldown,
        resetCooldown,
    };
}
