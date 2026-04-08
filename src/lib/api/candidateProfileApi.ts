// src/lib/api/candidateProfileApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { CandidateProfile, Seniority } from '@/lib/api/types'

export interface UpdateProfilePayload {
  name?: string
  desired_title?: string | null
  desired_location?: string | null
  open_to_remote?: boolean
  seniority_level?: Seniority | null
  years_of_experience?: number | null
  desired_salary?: number | null
  availability?: string | null
  available_from?: string | null
  phone?: string | null
  /** Max 50 000 chars. Passing null deletes the CV and embedding. */
  cv_text?: string | null
  preferred_positions?: string[] | null
}

export const getProfile = (): Promise<ApiResult<CandidateProfile>> =>
  apiRequest<CandidateProfile>('/profile')

export const updateProfile = (
  payload: UpdateProfilePayload,
): Promise<ApiResult<CandidateProfile>> =>
  apiRequest<CandidateProfile>('/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const deleteAccount = (): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>('/profile', { method: 'DELETE' })

export interface ChangePasswordPayload {
  current_password: string
  new_password: string
  new_password_confirmation: string
}

export const changePassword = (
  payload: ChangePasswordPayload,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>('/profile/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateAccountName = (
  name: string,
): Promise<ApiResult<{ name: string }>> =>
  apiRequest<{ name: string }>('/profile/account', {
    method: 'PUT',
    body: JSON.stringify({ name }),
  })

export interface UpdateAccountInfoPayload {
  name?: string
  phone?: string | null
}

export const updateAccountInfo = (
  payload: UpdateAccountInfoPayload,
): Promise<ApiResult<CandidateProfile>> =>
  apiRequest<CandidateProfile>('/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export interface UpdateSettingsPayload {
  name?: string
  phone?: string | null
}

export const updateSettings = (
  payload: UpdateSettingsPayload,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>('/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const updateVisibility = (
  isOpenToWork: boolean,
): Promise<ApiResult<{ is_open_to_work: boolean }>> =>
  apiRequest<{ is_open_to_work: boolean }>('/profile/visibility', {
    method: 'PUT',
    body: JSON.stringify({ is_open_to_work: isOpenToWork }),
  })
