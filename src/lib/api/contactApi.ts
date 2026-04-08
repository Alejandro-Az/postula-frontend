// src/lib/api/contactApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'

export interface ContactPayload {
  name: string
  email: string
  subject: string
  message: string
}

export const submitContact = (
  payload: ContactPayload,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>('/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
