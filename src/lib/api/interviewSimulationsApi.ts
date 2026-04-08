// src/lib/api/interviewSimulationsApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type {
  InterviewSimulation,
  InterviewSimulationLanguageMode,
} from '@/lib/api/types'

// ── List ──────────────────────────────────────────────────────────────────────

export const listInterviewSimulations = (): Promise<ApiResult<InterviewSimulation[]>> =>
  apiRequest<InterviewSimulation[]>('/candidate/interview-simulations')

// ── Get single ────────────────────────────────────────────────────────────────

export const getInterviewSimulation = (id: string): Promise<ApiResult<InterviewSimulation>> =>
  apiRequest<InterviewSimulation>(`/candidate/interview-simulations/${id}`)

// ── Create ────────────────────────────────────────────────────────────────────

export interface CreateSimulationPayload {
  language_mode: InterviewSimulationLanguageMode
  replace: boolean
}

export const createInterviewSimulation = (
  payload: CreateSimulationPayload,
): Promise<ApiResult<InterviewSimulation>> =>
  apiRequest<InterviewSimulation>('/candidate/interview-simulations', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

// ── Answer ────────────────────────────────────────────────────────────────────

export const submitSimulationAnswer = (
  id: string,
  answer: string,
): Promise<ApiResult<InterviewSimulation>> =>
  apiRequest<InterviewSimulation>(`/candidate/interview-simulations/${id}/answers`, {
    method: 'POST',
    body: JSON.stringify({ answer }),
  })

// ── Transcribe ────────────────────────────────────────────────────────────────

export interface TranscribeResult {
  transcript: string
  language: string
}

export const transcribeSimulationAnswer = (
  id: string,
  audioFile: File,
): Promise<ApiResult<TranscribeResult>> => {
  const form = new FormData()
  form.append('audio', audioFile)
  return apiRequest<TranscribeResult>(
    `/candidate/interview-simulations/${id}/transcribe-answer`,
    { method: 'POST', body: form },
  )
}

