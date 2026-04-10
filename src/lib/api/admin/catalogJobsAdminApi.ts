// src/lib/api/admin/catalogJobsAdminApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'

export interface AdminCatalogJob {
  id: string
  title: string
  company_name: string
  source: string
  location: string | null
  is_active: boolean
  scraped_at: string
  reports_count: number
  description?: string | null
  apply_url?: string | null
}

export interface GetCatalogJobsAdminParams {
  page?: number
  per_page?: number
  q?: string
  source?: string
  is_active?: boolean | ''
  has_reports?: boolean
  [key: string]: string | number | boolean | null | undefined
}

export const getCatalogJobs = (
  params: GetCatalogJobsAdminParams = {},
): Promise<ApiResult<PaginatedData<AdminCatalogJob>>> =>
  apiRequest<PaginatedData<AdminCatalogJob>>(
    `/admin/jobs${buildQueryString(params)}`,
  )

export const toggleCatalogJob = (
  id: string,
): Promise<ApiResult<AdminCatalogJob>> =>
  apiRequest<AdminCatalogJob>(`/admin/jobs/${id}/toggle`, {
    method: 'PATCH',
  })

export const deleteCatalogJob = (
  id: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/admin/jobs/${id}`, {
    method: 'DELETE',
  })
