import { apiRequest } from '@/lib/apiClient'
import type { CandidateCompanyJobDetail } from '@/lib/api/types'
import type { ApiResult } from '@/lib/types/api'

export const getCandidateCompanyJobDetail = (
  id: string,
): Promise<ApiResult<CandidateCompanyJobDetail>> =>
  apiRequest<CandidateCompanyJobDetail>(`/candidate/company-jobs/${id}`)