// src/lib/api/admin/candidatesAdminApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'

export type CandidateAdminStatus = 'active' | 'suspended'
export type CandidateAccountType = 'user'

export interface AdminCandidateProfile {
  seniority_level: string | null
  is_open_to_work: boolean
  has_cv: boolean
  cv_word_count: number | null
  desired_title?: string | null
  desired_location?: string | null
  open_to_remote?: boolean
  cv_updated_at?: string | null
  hard_skills?: string[]
  soft_skills?: string[]
}

export interface AdminCandidate {
  id: string
  name: string
  email: string
  status: CandidateAdminStatus
  account_type: CandidateAccountType
  registered_at: string
  strike_count?: number
  suspended_at?: string | null
  profile: AdminCandidateProfile | null
}

export interface GetCandidatesAdminParams {
  page?: number
  per_page?: number
  q?: string
  is_open_to_work?: boolean | ''
  status?: CandidateAdminStatus | ''
  [key: string]: string | number | boolean | null | undefined
}

export interface UpdateCandidateAdminPayload {
  name?: string
  email?: string
  status?: CandidateAdminStatus
}

export interface CreateCandidateAdminPayload {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export const createCandidate = (
  payload: CreateCandidateAdminPayload,
): Promise<ApiResult<AdminCandidate>> =>
  apiRequest<AdminCandidate>('/admin/candidates', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const getCandidates = (
  params: GetCandidatesAdminParams = {},
): Promise<ApiResult<PaginatedData<AdminCandidate>>> =>
  apiRequest<PaginatedData<AdminCandidate>>(
    `/admin/candidates${buildQueryString(params)}`,
  )

export const getCandidate = (id: string): Promise<ApiResult<AdminCandidate>> =>
  apiRequest<AdminCandidate>(`/admin/candidates/${id}`)

export const updateCandidate = (
  id: string,
  payload: UpdateCandidateAdminPayload,
): Promise<ApiResult<AdminCandidate>> =>
  apiRequest<AdminCandidate>(`/admin/candidates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const toggleCandidateStatus = (
  id: string,
): Promise<ApiResult<AdminCandidate>> =>
  apiRequest<AdminCandidate>(`/admin/candidates/${id}/suspend`, {
    method: 'POST',
  })

export const deleteCandidate = (
  id: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/admin/candidates/${id}`, {
    method: 'DELETE',
  })
