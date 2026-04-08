// src/lib/api/careerApi.ts
// Career Analysis endpoints — aspirations analysis, satellite jobs, cached results.

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type {
  AspirationsAnalysis,
  CareerAnalysisCache,
  SatelliteJobsResult,
} from '@/lib/api/types'

export interface CvTextResult {
  cv_text: string
  cv_word_count: number
  cv_updated_at: string
}

/** Returns cached career analysis (satellite jobs + aspirations) for the current user. */
export const getCareerAnalysis = (): Promise<ApiResult<CareerAnalysisCache>> =>
  apiRequest<CareerAnalysisCache>('/profile/career/analysis')

/** Returns the raw CV text for the current user. 404 with CV_NOT_FOUND if no CV uploaded. */
export const getCvText = (): Promise<ApiResult<CvTextResult>> =>
  apiRequest<CvTextResult>('/profile/cv-text')

/** Generates (or regenerates) the aspirations analysis for the user's preferred positions. */
export const generateAspirationsAnalysis = (): Promise<ApiResult<AspirationsAnalysis>> =>
  apiRequest<AspirationsAnalysis>('/profile/career/aspirations-analysis', { method: 'POST' })

/** Generates (or regenerates) the satellite jobs for the user. */
export const generateSatelliteJobs = (): Promise<ApiResult<SatelliteJobsResult>> =>
  apiRequest<SatelliteJobsResult>('/profile/career/satellite-jobs', { method: 'POST' })
