// src/lib/api/admin/companiesAdminApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'

export type CompanyAdminStatus = 'active' | 'suspended'

export interface AdminCompanyUser {
  id: string
  email: string
  status: CompanyAdminStatus
  registered_at: string
  strike_count?: number
  suspended_at?: string | null
}

export interface AdminCompany {
  id: string
  name: string
  industry: string | null
  size: string | null
  is_verified: boolean
  user: AdminCompanyUser
  description?: string | null
  website?: string | null
  mission?: string | null
  vision?: string | null
  logo_url?: string | null
  created_at?: string
  updated_at?: string
}

export interface GetCompaniesAdminParams {
  page?: number
  per_page?: number
  q?: string
  is_verified?: boolean | ''
  industry?: string
  [key: string]: string | number | boolean | null | undefined
}

export interface UpdateCompanyAdminPayload {
  name?: string
  industry?: string | null
  size?: string | null
  description?: string | null
  website?: string | null
  mission?: string | null
  vision?: string | null
}

export interface CreateCompanyAdminPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
  company_name: string
}

export const createCompany = (
  payload: CreateCompanyAdminPayload,
): Promise<ApiResult<AdminCompany>> =>
  apiRequest<AdminCompany>('/admin/companies', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const getCompanies = (
  params: GetCompaniesAdminParams = {},
): Promise<ApiResult<PaginatedData<AdminCompany>>> =>
  apiRequest<PaginatedData<AdminCompany>>(
    `/admin/companies${buildQueryString(params)}`,
  )

export const updateCompany = (
  id: string,
  payload: UpdateCompanyAdminPayload,
): Promise<ApiResult<AdminCompany>> =>
  apiRequest<AdminCompany>(`/admin/companies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const verifyCompany = (id: string): Promise<ApiResult<AdminCompany>> =>
  apiRequest<AdminCompany>(`/admin/companies/${id}/verify`, {
    method: 'POST',
  })

export const toggleCompanyStatus = (
  id: string,
): Promise<ApiResult<AdminCompany>> =>
  apiRequest<AdminCompany>(`/admin/companies/${id}/suspend`, {
    method: 'POST',
  })

export const deleteCompany = (
  id: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/admin/companies/${id}`, {
    method: 'DELETE',
  })
