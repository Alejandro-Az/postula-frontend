// src/lib/api/companyJobsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { CompanyJobListing, CandidateMatch, CvAccessRequest, JobModality } from '@/lib/api/types'

// ── Candidate dismissal ───────────────────────────────────────────────────────

export const dismissCandidate = (
  jobId: string,
  candidateId: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(
    `/company/jobs/${jobId}/candidates/${candidateId}/dismiss`,
    { method: 'POST' },
  )

export const recordCandidateView = (
  jobId: string,
  candidateId: string,
): Promise<ApiResult<{ recorded: boolean }>> =>
  apiRequest<{ recorded: boolean }>(
    `/company/jobs/${jobId}/candidates/${candidateId}/view`,
    { method: 'POST' },
  )

// ── Company jobs CRUD ─────────────────────────────────────────────────────────

export interface CreateCompanyJobPayload {
  title: string
  description: string
  location?: string | null
  modality: JobModality
  salary_min?: number | null
  salary_max?: number | null
  required_hard_skills?: string[]
  required_soft_skills?: string[]
  min_compatibility?: number
}

export const getCompanyJobs = (): Promise<ApiResult<CompanyJobListing[]>> =>
  apiRequest<CompanyJobListing[]>('/company/jobs')

export const getCompanyJobDetails = (id: string): Promise<ApiResult<CompanyJobListing>> =>
  apiRequest<CompanyJobListing>(`/company/jobs/${id}`)

export const createCompanyJob = (
  payload: CreateCompanyJobPayload,
): Promise<ApiResult<CompanyJobListing>> =>
  apiRequest<CompanyJobListing>('/company/jobs', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateCompanyJob = (
  id: string,
  payload: Partial<CreateCompanyJobPayload> & { status?: 'active' | 'paused' | 'closed' }
): Promise<ApiResult<CompanyJobListing>> =>
  apiRequest<CompanyJobListing>(`/company/jobs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const deactivateCompanyJob = (
  id: string,
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/company/jobs/${id}`, { method: 'DELETE' })

// ── Kanban Pipeline ───────────────────────────────────────────────────────────

export const getCompanyJobPipeline = (jobId: string): Promise<ApiResult<import('./types').JobPipelineData>> =>
  apiRequest<import('./types').JobPipelineData>(`/company/jobs/${jobId}/pipeline`)

export const updateCandidateStage = (
  jobId: string,
  cvRequestId: string,
  stage: import('./types').KanbanStage
): Promise<ApiResult<{ message: string }>> =>
  apiRequest<{ message: string }>(`/company/jobs/${jobId}/candidates/${cvRequestId}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ stage }),
  })

// ── Candidates matching ───────────────────────────────────────────────────────

export interface GetCandidatesParams {
  limit?: number
  min_compatibility?: number
  [key: string]: string | number | boolean | null | undefined
}

export interface CandidatesResponse {
  candidates: CandidateMatch[]
}

export const getJobCandidates = (
  jobId: string,
  params: GetCandidatesParams = {},
): Promise<ApiResult<CandidatesResponse>> =>
  apiRequest<CandidatesResponse>(
    `/company/jobs/${jobId}/candidates${buildQueryString(params)}`,
  )

// ── CV requests ───────────────────────────────────────────────────────────────

export interface RequestCvPayload {
  candidate_id: string
  job_listing_id: string
}

export const requestCv = (
  payload: RequestCvPayload,
): Promise<ApiResult<CvAccessRequest>> =>
  apiRequest<CvAccessRequest>('/company/cv-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
