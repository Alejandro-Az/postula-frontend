// src/lib/api/companyDashboardApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { CompanyDashboardData } from '@/lib/api/types'

export const getCompanyDashboard = (): Promise<ApiResult<CompanyDashboardData>> =>
  apiRequest<CompanyDashboardData>('/company/dashboard')
