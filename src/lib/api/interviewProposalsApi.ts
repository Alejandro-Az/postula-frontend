// src/lib/api/interviewProposalsApi.ts

import { apiRequest, buildQueryString } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { InterviewProposal, InterviewProposalStatus } from '@/lib/api/types'

export interface GetInterviewProposalsParams {
  status?: InterviewProposalStatus
  [key: string]: string | number | boolean | null | undefined
}

export const getInterviewProposals = (
  params: GetInterviewProposalsParams = {},
): Promise<ApiResult<InterviewProposal[]>> =>
  apiRequest<InterviewProposal[]>(
    `/candidate/interview-proposals${buildQueryString(params)}`,
  )

export const respondInterviewProposal = (
  id: string,
  status: 'accepted' | 'rejected',
  candidateSlots?: string[],
): Promise<ApiResult<InterviewProposal>> =>
  apiRequest<InterviewProposal>(`/candidate/interview-proposals/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status,
      ...(candidateSlots !== undefined ? { candidate_slots: candidateSlots } : {}),
    }),
  })

export const setCandidateInterviewOutcome = (
  id: string,
  outcome: 'completed' | 'company_no_show',
): Promise<ApiResult<InterviewProposal>> =>
  apiRequest<InterviewProposal>(`/candidate/interview-proposals/${id}/outcome`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ outcome }),
  })

import type { CandidateNotificationsSummary } from '@/lib/api/types'

export const getCandidateNotificationsSummary =
  (): Promise<ApiResult<CandidateNotificationsSummary>> =>
    apiRequest<CandidateNotificationsSummary>('/candidate/notifications/summary')
