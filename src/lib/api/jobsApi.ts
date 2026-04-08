// src/lib/api/jobsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { JobDetail, JobListing, SearchLinks, SearchMeta, SearchModality, SearchSource } from '@/lib/api/types'

export interface SearchJobsParams {
  q: string
  page?: number
  per_page?: number
  location?: string
  modality?: SearchModality
  is_remote?: boolean
  source?: SearchSource
}

export interface SearchJobsResponse {
  data: JobListing[]
  links: SearchLinks
  meta: SearchMeta
}

export const searchJobs = (
  params: SearchJobsParams,
): Promise<ApiResult<SearchJobsResponse>> => {
  const qs: Record<string, string | number | boolean | undefined> = {
    q: params.q,
    page: params.page,
    per_page: params.per_page,
    location: params.location,
  }
  if (params.modality !== undefined) qs.modality = params.modality
  else if (params.is_remote !== undefined) qs.is_remote = params.is_remote
  if (params.source !== undefined) qs.source = params.source
  return apiRequest<SearchJobsResponse>(`/jobs/search${buildQueryString(qs)}`)
}

export interface SubmitJobPayload {
  url: string
  title: string
  company_name: string
  modality: 'remote' | 'hybrid' | 'onsite'
  location: string
  description: string
  salary_min?: number | null
  salary_max?: number | null
}

export interface SubmitJobResponse {
  job: JobListing
  saved_job: { id: string }
}

export const submitJob = (
  payload: SubmitJobPayload,
): Promise<ApiResult<SubmitJobResponse>> =>
  apiRequest<SubmitJobResponse>('/jobs/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

export const getJobDetail = async (id: string): Promise<ApiResult<JobDetail>> => {
  const result = await apiRequest<JobDetail>(`/jobs/${id}`)
  if (!result.ok) return result
  const data = result.data
  // Normalise: company jobs return company.name nested; flat company_name may be empty
  const normalizedCompanyName =
    data.company_name || (data as unknown as { company?: { name?: string } }).company?.name || ''
  return {
    ...result,
    data: { ...data, company_name: normalizedCompanyName },
  }
}

export const recordJobView = (publicId: string): Promise<ApiResult<{ recorded: boolean }>> =>
  apiRequest<{ recorded: boolean }>(`/jobs/${publicId}/view`, { method: 'POST' })

export const applyToJob = (publicId: string): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/jobs/${publicId}/apply`, { method: 'POST' })

export const reportJob = (
  publicId: string,
  reason?: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/jobs/${publicId}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reason ? { reason } : {}),
  })

