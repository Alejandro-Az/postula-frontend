// src/lib/api/reviewsApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'

// GET /api/v1/reviews/featured — no reviewer_name in backend response
export interface FeaturedReview {
  public_id: string
  rating: number
  content: string
  created_at: string
}

export interface CreateReviewPayload {
  rating: number
  content: string
}

export interface UserReview {
  public_id: string
  rating: number
  content: string
  is_featured?: boolean
  created_at: string
}

export const getFeaturedReviews = (): Promise<ApiResult<FeaturedReview[]>> =>
  apiRequest<FeaturedReview[]>('/reviews/featured')

/** Returns the authenticated user's own review, or null if not yet submitted. */
export const getUserReview = (): Promise<ApiResult<UserReview | null>> =>
  apiRequest<UserReview | null>('/reviews/my')

export const createReview = (
  payload: CreateReviewPayload,
): Promise<ApiResult<UserReview>> =>
  apiRequest<UserReview>('/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
