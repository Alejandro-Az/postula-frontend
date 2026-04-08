// src/lib/api/companyRequestsApi.ts
// Company-side: CV access requests + interview proposals (FE-E04)

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type {
  CompanyCvRequest,
  CompanyCvRequestStatus,
  CompanyInterviewProposal,
  CompanyInterviewProposalStatus,
  CompanyNotificationsSummary,
  CvContent,
} from '@/lib/api/types'

// ── Notification summary ──────────────────────────────────────────────────────

export const getCompanyNotificationsSummary =
  (): Promise<ApiResult<CompanyNotificationsSummary>> =>
    apiRequest<CompanyNotificationsSummary>('/company/notifications/summary')

// ── CV requests ───────────────────────────────────────────────────────────────

export interface GetCompanyCvRequestsParams {
  status?: CompanyCvRequestStatus
  job_id?: string
  [key: string]: string | number | boolean | null | undefined
}

export const getCompanyCvRequests = (
  params: GetCompanyCvRequestsParams = {},
): Promise<ApiResult<CompanyCvRequest[]>> =>
  apiRequest<CompanyCvRequest[]>(`/company/cv-requests${buildQueryString(params)}`)

/** Returns the candidate CV markdown — only available when status === 'accepted' */
export const getCvContent = (id: string): Promise<ApiResult<CvContent>> =>
  apiRequest<CvContent>(`/company/cv-requests/${id}/cv`)

// ── Interview proposals ───────────────────────────────────────────────────────

export interface GetCompanyInterviewProposalsParams {
  status?: CompanyInterviewProposalStatus
  [key: string]: string | number | boolean | null | undefined
}

export const getCompanyInterviewProposals = (
  params: GetCompanyInterviewProposalsParams = {},
): Promise<ApiResult<CompanyInterviewProposal[]>> =>
  apiRequest<CompanyInterviewProposal[]>(
    `/company/interview-proposals${buildQueryString(params)}`,
  )

export interface CreateInterviewProposalPayload {
  cv_access_request_id: string
  proposed_slots: string[]
}

export const createInterviewProposal = (
  payload: CreateInterviewProposalPayload,
): Promise<ApiResult<CompanyInterviewProposal>> =>
  apiRequest<CompanyInterviewProposal>('/company/interview-proposals', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const confirmInterviewSlot = (
  id: string,
  confirmed_slot: string,
): Promise<ApiResult<CompanyInterviewProposal>> =>
  apiRequest<CompanyInterviewProposal>(`/company/interview-proposals/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ confirmed_slot }),
  })

export const setCompanyInterviewOutcome = (
  id: string,
  outcome: 'completed' | 'candidate_absent',
): Promise<ApiResult<CompanyInterviewProposal>> =>
  apiRequest<CompanyInterviewProposal>(`/company/interview-proposals/${id}/outcome`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ outcome }),
  })
