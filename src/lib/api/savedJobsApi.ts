// src/lib/api/savedJobsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult, PaginatedData } from '@/lib/types/api'
import type { SavedJob, SavedJobStatus } from '@/lib/api/types'
import useAuthStore from '@/lib/store/authStore'

export interface SaveJobPayload {
  job_listing_id: string
}

export interface UpdateSavedJobPayload {
  status?: SavedJobStatus
  notes?: string | null
}

export interface GetSavedJobsParams {
  page?: number
  per_page?: number
}

export const getSavedJobs = (
  params: GetSavedJobsParams = {},
): Promise<ApiResult<PaginatedData<SavedJob>>> =>
  apiRequest<PaginatedData<SavedJob>>(
    `/saved-jobs${buildQueryString({ page: params.page, per_page: params.per_page })}`,
  )

export const saveJob = (payload: SaveJobPayload): Promise<ApiResult<SavedJob>> =>
  apiRequest<SavedJob>('/saved-jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const getSavedJob = (id: string): Promise<ApiResult<SavedJob>> =>
  apiRequest<SavedJob>(`/saved-jobs/${id}`)

export const updateSavedJob = (
  id: string,
  payload: UpdateSavedJobPayload,
): Promise<ApiResult<SavedJob>> =>
  apiRequest<SavedJob>(`/saved-jobs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })

export const deleteSavedJob = (id: string): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/saved-jobs/${id}`, {
    method: 'DELETE',
  })

export const generateCv = (id: string): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/saved-jobs/${id}/generate-cv`, {
    method: 'POST',
  })

export const downloadCvDocx = async (savedJobId: string): Promise<void> => {
  const token = useAuthStore.getState().token
  const base = (
    import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? ''
  ).replace(/\/+$/, '')
  const response = await fetch(`${base}/saved-jobs/${savedJobId}/download/docx`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) throw new Error('Error al descargar el DOCX')
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `cv-adaptado-${savedJobId}.docx`
  a.click()
  URL.revokeObjectURL(url)
}
