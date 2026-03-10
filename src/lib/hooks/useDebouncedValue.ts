// src/lib/hooks/useDebouncedValue.ts

import { useEffect, useState } from 'react';

/**
 * Returns a debounced version of the provided value.
 * The debounced value only updates after `delayMs` milliseconds
 * of inactivity on the source value.
 *
 * Page-level side effects (e.g. resetting pagination) should be
 * handled by the consumer reacting to the debounced value change,
 * NOT inside this hook — to keep responsibilities separated.
 */
export function useDebouncedValue<T>(value: T, delayMs = 400): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedValue(value);
        }, delayMs);

        return () => {
            window.clearTimeout(timer);
        };
    }, [value, delayMs]);

    return debouncedValue;
}
