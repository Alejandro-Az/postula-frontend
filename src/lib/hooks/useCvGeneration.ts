// src/lib/hooks/useCvGeneration.ts

import { useCallback, useEffect, useRef, useState } from 'react'

import { generateCv, getSavedJob } from '@/lib/api/savedJobsApi'
import type { SavedJob } from '@/lib/api/types'

export type CvGenerationStatus = 'idle' | 'generating' | 'done' | 'error'

export interface CvGenerationError {
  code: string
  message?: string
}

export interface UseCvGenerationReturn {
  status: CvGenerationStatus
  error: CvGenerationError | null
  start: () => Promise<void>
  reset: () => void
}

const POLL_INTERVAL_MS = 5000
const MAX_ATTEMPTS = 20

export function useCvGeneration(
  savedJobId: string,
  onDone: (updatedJob: SavedJob) => void,
): UseCvGenerationReturn {
  const [status, setStatus] = useState<CvGenerationStatus>('idle')
  const [error, setError] = useState<CvGenerationError | null>(null)

  const intervalRef = useRef<number | null>(null)
  const attemptsRef = useRef(0)
  const statusRef = useRef<CvGenerationStatus>('idle')
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  const setStatusSync = useCallback((s: CvGenerationStatus) => {
    statusRef.current = s
    setStatus(s)
  }, [])

  const stopPolling = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  useEffect(() => () => stopPolling(), [stopPolling])

  const reset = useCallback(() => {
    stopPolling()
    setStatusSync('idle')
    setError(null)
    attemptsRef.current = 0
  }, [stopPolling, setStatusSync])

  const start = useCallback(async () => {
    if (statusRef.current === 'generating') return

    setStatusSync('generating')
    setError(null)
    attemptsRef.current = 0

    const result = await generateCv(savedJobId)

    if (!result.ok) {
      setStatusSync('error')
      setError({ code: result.error.code, message: result.error.message })
      return
    }

    // Poll every 5 s until cv_generated_at is set or max attempts exceeded
    intervalRef.current = window.setInterval(() => {
      attemptsRef.current += 1

      if (attemptsRef.current > MAX_ATTEMPTS) {
        stopPolling()
        setStatusSync('error')
        setError({ code: 'TIMEOUT' })
        return
      }

      void getSavedJob(savedJobId).then((pollResult) => {
        if (!pollResult.ok) return // silently ignore transient errors
        const job = pollResult.data
        if (job.cv_generated_at !== null) {
          stopPolling()
          setStatusSync('done')
          onDoneRef.current(job)
        }
      })
    }, POLL_INTERVAL_MS)
  }, [savedJobId, stopPolling, setStatusSync])

  return { status, error, start, reset }
}
