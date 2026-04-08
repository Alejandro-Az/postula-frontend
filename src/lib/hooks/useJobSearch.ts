// src/lib/hooks/useJobSearch.ts

import { useCallback, useRef, useState } from 'react'

import { searchJobs } from '@/lib/api/jobsApi'
import type { JobListing, SearchLinks, SearchMeta, SearchModality, SearchSource } from '@/lib/api/types'
import { useCooldown } from '@/lib/hooks/useCooldown'

// ── Error discriminated union ─────────────────────────────────────────────────

export type SearchErrorCode =
  | 'SEARCH_UNAVAILABLE'
  | 'RATE_LIMIT_EXCEEDED'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN'

export interface SearchError {
  code: SearchErrorCode
  message?: string
  retryAfter?: number
}

// ── Filters ───────────────────────────────────────────────────────────────────

export interface SearchFilters {
  page?: number
  per_page?: number
  location?: string
  modality?: SearchModality
  source?: SearchSource
}

// ── Return type ───────────────────────────────────────────────────────────────

export interface UseJobSearchReturn {
  results: JobListing[]
  links: SearchLinks | null
  meta: SearchMeta | null
  isLoading: boolean
  error: SearchError | null
  lastQuery: string
  /** True while the rate-limit cooldown is active */
  isCoolingDown: boolean
  /** Seconds remaining in the cooldown */
  cooldownSeconds: number
  search: (q: string, filters?: SearchFilters) => Promise<void>
  clearError: () => void
  reset: () => void
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useJobSearch(): UseJobSearchReturn {
  const [results, setResults] = useState<JobListing[]>([])
  const [links, setLinks] = useState<SearchLinks | null>(null)
  const [meta, setMeta] = useState<SearchMeta | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<SearchError | null>(null)
  const [lastQuery, setLastQuery] = useState('')
  const requestIdRef = useRef(0)

  const { cooldown, isCoolingDown, startCooldown } = useCooldown()

  const search = useCallback(
    async (q: string, filters: SearchFilters = {}) => {
      const requestId = requestIdRef.current + 1
      requestIdRef.current = requestId
      setIsLoading(true)
      setError(null)
      setLastQuery(q)

      try {
        const result = await searchJobs({
          q,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
          location: filters.location || undefined,
          modality: filters.modality,
          source: filters.source,
        })

        if (requestId !== requestIdRef.current) {
          return
        }

        if (!result.ok) {
          switch (result.error.code) {
            case 'SEARCH_UNAVAILABLE':
              setError({ code: 'SEARCH_UNAVAILABLE' })
              break

            case 'RATE_LIMIT_EXCEEDED': {
              const seconds = result.retryAfter ?? 60
              startCooldown(seconds)
              setError({ code: 'RATE_LIMIT_EXCEEDED', retryAfter: seconds })
              break
            }

            case 'VALIDATION_ERROR':
              setError({ code: 'VALIDATION_ERROR', message: result.error.message })
              break

            default:
              setError({ code: 'UNKNOWN', message: result.error.message })
          }
          return
        }

        setResults(result.data.data)
        setLinks(result.data.links)
        setMeta(result.data.meta)
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false)
        }
      }
    },
    [startCooldown],
  )

  const clearError = useCallback(() => setError(null), [])
  const reset = useCallback(() => {
    requestIdRef.current += 1
    setResults([])
    setLinks(null)
    setMeta(null)
    setError(null)
    setIsLoading(false)
    setLastQuery('')
  }, [])

  return {
    results,
    links,
    meta,
    isLoading,
    error,
    lastQuery,
    isCoolingDown,
    cooldownSeconds: cooldown,
    search,
    clearError,
    reset,
  }
}
