// src/lib/api/admin/companyJobsAdminApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'

export interface AdminCompanyJob {
  id: string
  title: string
  company_name: string
  modality: string
  is_featured: boolean
  is_active: boolean
  created_at: string
  description?: string | null
  location?: string | null
  salary_min?: number | null
  salary_max?: number | null
}

export interface GetCompanyJobsAdminParams {
  page?: number
  per_page?: number
  q?: string
  is_featured?: boolean | ''
  is_active?: boolean | ''
  [key: string]: string | number | boolean | null | undefined
}

export interface UpdateCompanyJobAdminPayload {
  title?: string
  description?: string | null
  location?: string | null
  modality?: string
  salary_min?: number | null
  salary_max?: number | null
}

export const getCompanyJobsAdmin = (
  params: GetCompanyJobsAdminParams = {},
): Promise<ApiResult<PaginatedData<AdminCompanyJob>>> =>
  apiRequest<PaginatedData<AdminCompanyJob>>(
    `/admin/company-jobs${buildQueryString(params)}`,
  )

export const updateCompanyJobAdmin = (
  id: string,
  payload: UpdateCompanyJobAdminPayload,
): Promise<ApiResult<AdminCompanyJob>> =>
  apiRequest<AdminCompanyJob>(`/admin/company-jobs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })

export const featureCompanyJob = (
  id: string,
): Promise<ApiResult<AdminCompanyJob>> =>
  apiRequest<AdminCompanyJob>(`/admin/company-jobs/${id}/feature`, {
    method: 'PATCH',
  })

export const deleteCompanyJobAdmin = (
  id: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/admin/company-jobs/${id}`, {
    method: 'DELETE',
  })
