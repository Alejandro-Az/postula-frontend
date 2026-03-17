// src/lib/formatters.ts

/**
 * Safely formats an ISO date string to a locale-aware representation.
 * Returns the provided `fallback` for null/undefined (defaulting to 'N/A'),
 * and falls back to the raw string if Date parsing fails.
 */
export function formatDate(value: string | null | undefined, fallback = 'N/A'): string {
    if (!value) return fallback;

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return value;
    }

    return parsed.toLocaleString();
}

/**
 * Safely serializes a record to a formatted JSON string.
 * Returns '—' for null/undefined and a sentinel for objects
 * that fail serialization.
 */
export function stringifyJson(data: Record<string, unknown> | null | undefined): string {
    if (!data) {
        return '—';
    }

    try {
        return JSON.stringify(data, null, 2);
    } catch {
        return '[UNSERIALIZABLE]';
    }
}
