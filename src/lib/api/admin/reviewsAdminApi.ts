// src/lib/api/admin/reviewsAdminApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'

export interface AdminReview {
  public_id: string
  rating: number
  content: string
  is_featured: boolean
  created_at: string
  user: {
    public_id: string
    name: string
    email: string
  }
}

export interface GetReviewsAdminParams {
  page?: number
  per_page?: number
  rating?: number | ''
  is_featured?: boolean | ''
  [key: string]: string | number | boolean | null | undefined
}

export const getReviewsAdmin = (
  params: GetReviewsAdminParams = {},
): Promise<ApiResult<PaginatedData<AdminReview>>> =>
  apiRequest<PaginatedData<AdminReview>>(
    `/admin/reviews${buildQueryString(params)}`,
  )

export const toggleFeatureReview = (
  publicId: string,
  is_featured: boolean,
): Promise<ApiResult<AdminReview>> =>
  apiRequest<AdminReview>(`/admin/reviews/${publicId}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_featured }),
  })

export const deleteReview = (
  publicId: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/admin/reviews/${publicId}`, {
    method: 'DELETE',
  })
