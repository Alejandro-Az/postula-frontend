// src/lib/api/cvRequestsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { CandidateCvRequest, CvRequestStatus } from '@/lib/api/types'

export interface GetCvRequestsParams {
  status?: CvRequestStatus
  [key: string]: string | number | boolean | null | undefined
}

export const getCvRequests = (
  params: GetCvRequestsParams = {},
): Promise<ApiResult<CandidateCvRequest[]>> =>
  apiRequest<CandidateCvRequest[]>(
    `/candidate/cv-requests${buildQueryString(params)}`,
  )

export const respondCvRequest = (
  id: string,
  status: 'accepted' | 'rejected',
): Promise<ApiResult<CandidateCvRequest>> =>
  apiRequest<CandidateCvRequest>(`/candidate/cv-requests/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
