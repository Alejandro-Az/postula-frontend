// src/context/JobertoContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { jobertoTips, jobertoEnabledRoutes } from '@/components/joberto/jobertoTips'

interface JobertoContextProps {
  isOpen: boolean
  isMinimized: boolean
  currentTip: string | null
  isLoadingState: boolean
  loadingMessage: string | null
  
  openJoberto: () => void
  closeJoberto: () => void
  minimizeJoberto: () => void
  maximizeJoberto: () => void

  showLoader: (message?: string) => void
  hideLoader: () => void

  setCustomTip: (tip: string) => void
  markCurrentTipAsSeen: () => void
}

const JobertoContext = createContext<JobertoContextProps | undefined>(undefined)

export const JobertoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation()
  
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(true)
  const [currentTip, setCurrentTip] = useState<string | null>(null)
  
  const [isLoadingState, setIsLoadingState] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState<string | null>(null)

  const seenTipsRef = useRef<Set<string>>(new Set())
  const tipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Load seen tips from localStorage early
  useEffect(() => {
    try {
      const stored = localStorage.getItem('postula-joberto-seen-tips')
      if (stored) {
        seenTipsRef.current = new Set(JSON.parse(stored))
      }
    } catch (e) {
      console.error('Failed to load Joberto seen tips', e)
    }
  }, [])

  const saveSeenTip = useCallback((tip: string) => {
    seenTipsRef.current.add(tip)
    try {
      localStorage.setItem('postula-joberto-seen-tips', JSON.stringify(Array.from(seenTipsRef.current)))
    } catch (e) {
      // ignore
    }
  }, [])

  const markCurrentTipAsSeen = useCallback(() => {
    if (currentTip && !isLoadingState) {
      saveSeenTip(currentTip)
      setIsMinimized(true)
    }
  }, [currentTip, isLoadingState, saveSeenTip])

  // Map route changes to tips
  useEffect(() => {
    const path = location.pathname
    
    // Quick allowlist check
    const isEnabled = jobertoEnabledRoutes.some(route => path.startsWith(route))
    
    if (!isEnabled) {
      setIsOpen(false)
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current)
      return
    }
    
    setIsOpen(true)
    
    // Which exact tip bucket should we query?
    const activeRouteKey = Object.keys(jobertoTips).find(route => path.startsWith(route))
    if (!activeRouteKey) {
      // Enabled route, but no specific predefined tip. Just minimize.
      setCurrentTip(null)
      setIsMinimized(true)
      return
    }

    const tipsForRoute = jobertoTips[activeRouteKey]
    if (!tipsForRoute || tipsForRoute.length === 0) return

    // Pick a tip we haven't seen. If multiple, it picks first unseen.
    const unseenTip = tipsForRoute.find(t => !seenTipsRef.current.has(t))
    
    if (unseenTip) {
      setCurrentTip(unseenTip)
      setIsMinimized(false) // expand bubble
      
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current)
      tipTimerRef.current = setTimeout(() => {
        saveSeenTip(unseenTip)
      }, 8000)

    } else {
      // Always set a default tip so it can be restored on click
      setCurrentTip(tipsForRoute[0] || null)
      setIsMinimized(true)
    }

    return () => {
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current)
    }
  }, [location.pathname, saveSeenTip])

  const showLoader = useCallback((message = 'Procesando...') => {
    setIsLoadingState(true)
    setLoadingMessage(message)
    setIsMinimized(false)
  }, [])

  const hideLoader = useCallback(() => {
    setIsLoadingState(false)
    setLoadingMessage(null)
    if (!currentTip) setIsMinimized(true)
  }, [currentTip])

  const setCustomTip = useCallback((tip: string) => {
    setCurrentTip(tip)
    setIsMinimized(false)
  }, [])

  const openJoberto = useCallback(() => setIsOpen(true), [])
  const closeJoberto = useCallback(() => setIsOpen(false), [])
  const minimizeJoberto = useCallback(() => {
    markCurrentTipAsSeen()
    setIsMinimized(true)
  }, [markCurrentTipAsSeen])
  const maximizeJoberto = useCallback(() => {
    if (currentTip || isLoadingState) setIsMinimized(false)
  }, [currentTip, isLoadingState])

  return (
    <JobertoContext.Provider value={{
      isOpen,
      isMinimized,
      currentTip,
      isLoadingState,
      loadingMessage,
      openJoberto,
      closeJoberto,
      minimizeJoberto,
      maximizeJoberto,
      showLoader,
      hideLoader,
      setCustomTip,
      markCurrentTipAsSeen,
    }}>
      {children}
    </JobertoContext.Provider>
  )
}

export const useJoberto = () => {
  const context = useContext(JobertoContext)
  if (context === undefined) {
    throw new Error('useJoberto must be used within a JobertoProvider')
  }
  return context
}
