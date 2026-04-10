// src/lib/api/admin/cvRequestsAdminApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'

export type CvRequestAdminStatus = 'pending' | 'accepted' | 'rejected' | 'dismissed'

export interface AdminCvRequest {
  id: string
  company: {
    id: string
    name: string
  }
  candidate: {
    id: string
    name: string
    email: string
  }
  job: {
    id: string
    title: string
  }
  status: CvRequestAdminStatus
  compatibility_score: number
  created_at: string
  candidate_response_at: string | null
}

export interface GetCvRequestsAdminParams {
  page?: number
  per_page?: number
  q?: string
  status?: CvRequestAdminStatus | ''
  [key: string]: string | number | boolean | null | undefined
}

export const getCvRequestsAdmin = (
  params: GetCvRequestsAdminParams = {},
): Promise<ApiResult<PaginatedData<AdminCvRequest>>> =>
  apiRequest<PaginatedData<AdminCvRequest>>(
    `/admin/cv-requests${buildQueryString(params)}`,
  )
