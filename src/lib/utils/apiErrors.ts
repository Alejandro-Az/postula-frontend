// src/lib/utils/apiErrors.ts
import { toast } from 'sonner'
import type { ApiError } from '@/lib/types/api'

/**
 * Displays toast notifications for an API error.
 * For VALIDATION_ERROR responses, shows each field's validation messages individually.
 * For all other errors, shows the top-level message.
 */
export function showApiError(error: ApiError, fallback = 'Ha ocurrido un error.'): void {
  if (error.code === 'VALIDATION_ERROR' && error.details) {
    const messages = Object.values(error.details).flat()
    if (messages.length > 0) {
      for (const msg of messages) {
        toast.error(msg)
      }
      return
    }
  }
  toast.error(error.message || fallback)
}
