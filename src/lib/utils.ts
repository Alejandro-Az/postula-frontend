import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Normalizes a company name from the API.
 * Returns "Empresa no especificada" when the value is null, empty, or "unknown".
 */
export function formatCompanyName(name: string | null | undefined): string {
  if (!name || name.trim() === '' || name.toLowerCase() === 'unknown') {
    return 'Empresa no especificada'
  }
  return name
}
