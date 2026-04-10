// src/lib/api/postulaApi.ts
// Postula-specific API functions (not part of Kaan Core)

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'

// ── Register by invitation ───────────────────────────────────────────────────

export interface RegisterInvitedPayload {
  invitation_code: string
  name: string
  email: string
  password: string
  password_confirmation: string
  is_open_to_work?: boolean
}

export interface RegisterInvitedResponse {
  user: { id: string; name: string; email: string }
  access_token: string
  token_type: 'bearer'
  expires_in: number
}

export const registerInvited = (
  payload: RegisterInvitedPayload,
): Promise<ApiResult<RegisterInvitedResponse>> =>
  apiRequest<RegisterInvitedResponse>('/auth/register-invited', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

// ── Dashboard ────────────────────────────────────────────────────────────────

import type { DashboardData } from '@/lib/api/types'

export const getDashboard = (): Promise<ApiResult<DashboardData>> =>
  apiRequest<DashboardData>('/dashboard')
