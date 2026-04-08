// src/lib/api/companyApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { CompanyProfile, CompanySize } from '@/lib/api/types'

// ── Register company ──────────────────────────────────────────────────────────

export interface RegisterCompanyPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
  company_name: string
}

export interface RegisterCompanyResponse {
  user: {
    id: string
    name: string
    email: string
    account_type: 'company'
  }
  company: {
    id: string
    name: string
    is_verified: boolean
  }
  access_token: string
  token_type: 'bearer'
  expires_in: number
}

export const registerCompany = (
  payload: RegisterCompanyPayload,
): Promise<ApiResult<RegisterCompanyResponse>> =>
  apiRequest<RegisterCompanyResponse>('/auth/register-company', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

// ── Company profile ───────────────────────────────────────────────────────────

export const getCompanyProfile = (): Promise<ApiResult<CompanyProfile>> =>
  apiRequest<CompanyProfile>('/company/profile')

export interface UpdateCompanyProfilePayload {
  name?: string
  logo_url?: string | null
  description?: string | null
  website?: string | null
  size?: CompanySize | null
  industry?: string | null
  mission?: string | null
  vision?: string | null
  rfc?: string | null
}

export const updateCompanyProfile = (
  payload: UpdateCompanyProfilePayload,
): Promise<ApiResult<CompanyProfile>> =>
  apiRequest<CompanyProfile>('/company/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
