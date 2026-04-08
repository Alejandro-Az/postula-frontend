import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ChevronLeft, Mail, MapPin, User, X, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

import { dismissCandidate, getJobCandidates, requestCv, recordCandidateView } from '@/lib/api/companyJobsApi'
import type { CandidateMatch } from '@/lib/api/types'

// -- Formatting Helper --
function pct(score: number): string {
  return `${Math.round(score * 100)}%`
}

export default function CandidatesPage() {
  const { id: jobId } = useParams<{ id: string }>()

  const [candidates, setCandidates] = useState<CandidateMatch[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [embeddingNotReady, setEmbeddingNotReady] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Tracker for the current topmost candidate index
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    if (!jobId) return

    getJobCandidates(jobId).then((candidatesResult) => {
      if (candidatesResult.ok) {
        let enriched = candidatesResult.data.candidates

        // Filter out candidates that already have a request (pending, accepted, rejected) since Tinder is just for discovery
        enriched = enriched.filter(c => !c.cv_access_status || c.cv_access_status === 'none')
        setCandidates(enriched)
      } else if (candidatesResult.error.code === 'EMBEDDING_NOT_READY') {
        setEmbeddingNotReady(true)
      }
      setIsLoading(false)
    })
  }, [jobId])

  const activeCandidate = candidates[currentIndex]

  // Track Views when activeCandidate changes
  useEffect(() => {
    if (!jobId || !activeCandidate) return
    recordCandidateView(jobId, activeCandidate.candidate_id).catch(() => {})
  }, [jobId, activeCandidate])

  const handleSwipeRight = async () => {
    if (!activeCandidate || !jobId || actionLoading) return
    setActionLoading(true)
    const result = await requestCv({ candidate_id: activeCandidate.candidate_id, job_listing_id: jobId })
    setActionLoading(false)
    
    if (result.ok) {
      toast.success('Solicitud de CV enviada a ' + (activeCandidate.desired_title || 'Candidato'))
      setCurrentIndex(prev => prev + 1)
    } else {
      toast.error('Error al enviar la solicitud.')
    }
  }

  const handleSwipeLeft = async () => {
    if (!activeCandidate || !jobId) return
    // Optimistic dismiss
    setCurrentIndex(prev => prev + 1)
    dismissCandidate(jobId, activeCandidate.candidate_id).catch(() => {
      toast.error('No se pudo descartar permanentemente al candidato.')
    })
  }

  if (isLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
         <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-transparent border-blue-500" />
      </div>
    )
  }

  if (embeddingNotReady) {
    return (
       <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
         <p className="text-lg font-medium" style={{ color: 'var(--postula-text)' }}>
           El análisis de IA está calculando los talentos.
         </p>
         <button onClick={() => window.location.reload()} className="public-btn-primary mt-6">
           Reintentar
         </button>
       </div>
    )
  }

  if (currentIndex >= candidates.length) {
    return (
      <div className="flex h-[80vh] flex-col items-center justify-center px-4 text-center">
        <CheckCircle2 className="h-16 w-16 mb-4 text-green-500" />
        <h2 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>¡Has visto a todos!</h2>
        <p className="mt-2 text-sm text-gray-500">No hay más candidatos sugeridos por la IA de momento.</p>
        <Link to={`/empresa/vacantes/${jobId}/candidatos`} className="mt-6 flex font-bold items-center gap-2 rounded-xl bg-gray-100 px-6 py-3 text-sm text-black transition-opacity hover:opacity-80">
          Volver a Kanban
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center px-4 py-8" style={{ minHeight: 'calc(100vh - 80px)'}}>
      
      {/* Header */}
      <div className="w-full max-w-sm mb-6 flex items-center justify-between">
        <Link to={`/empresa/vacantes/${jobId}/candidatos`} className="text-sm flex items-center hover:opacity-75 font-bold" style={{ color: 'var(--postula-muted)' }}>
          <ChevronLeft className="w-4 h-4 mr-1" /> Volver
        </Link>
        <span className="text-sm font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
           Sugerencia {currentIndex + 1} de {candidates.length}
        </span>
      </div>

      {/* Main Card Stack Area */}
      <div className="relative flex h-[480px] w-full max-w-sm items-center justify-center">
        <AnimatePresence>
          {candidates.map((candidate, idx) => {
            // Only render current and next card
            if (idx < currentIndex || idx > currentIndex + 1) return null

            const isFront = idx === currentIndex

            return (
              <motion.div
                key={candidate.candidate_id}
                className="absolute h-full w-full rounded-3xl bg-white shadow-xl p-6 border flex flex-col justify-between overflow-hidden cursor-grab active:cursor-grabbing"
                style={{ 
                   transformOrigin: 'bottom center', 
                   backgroundColor: 'var(--postula-bg-card)',
                   borderColor: 'var(--postula-border)'
                }}
                initial={false}
                animate={{
                   scale: isFront ? 1 : 0.95,
                   y: isFront ? 0 : 20,
                   opacity: isFront ? 1 : 0.6,
                   zIndex: isFront ? 10 : 0
                }}
                drag={isFront ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={1}
                onDragEnd={(_e, { offset }) => {
                  const swipeThreshold = 100
                  const swipe = offset.x
                  
                  if (swipe > swipeThreshold) {
                    handleSwipeRight()
                  } else if (swipe < -swipeThreshold) {
                    handleSwipeLeft()
                  }
                }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                 {/** Front badge overlay logic inside drag could go here using useTransform, but doing simple layout for robustness */}

                 <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between mb-4">
                       <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
                         <User className="h-7 w-7 text-blue-500" />
                       </span>
                       <div className="text-right">
                         <span className="text-3xl font-extrabold text-blue-600">
                           {pct(candidate.compatibility)}
                         </span>
                         <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">Match Score</p>
                       </div>
                    </div>

                    <div className="mb-4">
                       <h3 className="text-xl font-bold" style={{ color: 'var(--postula-text)' }}>
                          {candidate.desired_title || 'Candidato Genérico'}
                       </h3>
                       <p className="text-sm font-medium mt-1 text-gray-500 capitalize">
                          {candidate.seniority_level || 'Nivel no especificado'} 
                       </p>
                       {candidate.open_to_remote && (
                          <div className="flex items-center gap-1 mt-2 text-xs font-bold px-2 py-1 bg-green-50 text-green-700 rounded w-fit">
                             <MapPin className="h-3 w-3" /> Remoto
                          </div>
                       )}
                    </div>

                    <div className="mt-auto">
                       {candidate.hard_skills.length > 0 && (
                          <div className="mb-3">
                             <p className="text-[10px] uppercase font-bold text-gray-400 mb-1.5">Bolsa de Skills</p>
                             <div className="flex flex-wrap gap-1">
                               {candidate.hard_skills.slice(0, 7).map(s => (
                                 <span key={s} className="px-2 py-1 rounded bg-gray-100 text-xs font-medium text-gray-600">
                                   {s}
                                 </span>
                               ))}
                             </div>
                          </div>
                       )}

                       {candidate.soft_skills && candidate.soft_skills.length > 0 && (
                          <div className="mb-3">
                             <p className="text-[10px] uppercase font-bold text-gray-400 mb-1.5">Habilidades Blandas</p>
                             <div className="flex flex-wrap gap-1">
                               {candidate.soft_skills.slice(0, 5).map(s => (
                                 <span key={s} className="px-2 py-1 rounded bg-emerald-50 text-xs font-medium text-emerald-700 border border-emerald-100">
                                   {s}
                                 </span>
                               ))}
                             </div>
                          </div>
                       )}
                    </div>

                    {/* Footer instructions */}
                    <div className="mt-4 flex justify-between items-center opacity-40">
                       <p className="text-xs font-bold flex items-center gap-1">← Descartar</p>
                       <p className="text-xs font-bold flex items-center gap-1">Solicitar →</p>
                    </div>

                 </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {/* Manual Action Buttons (just in case they don't want to swipe) */}
      <div className="mt-8 flex gap-6 z-20">
         <button 
           onClick={handleSwipeLeft}
           disabled={actionLoading}
           className="w-16 h-16 flex items-center justify-center rounded-full bg-white shadow border-2 border-red-100 text-red-500 hover:bg-red-50 hover:scale-110 transition-transform disabled:opacity-50"
         >
            <X className="w-8 h-8" strokeWidth={3} />
         </button>
         <button 
           onClick={handleSwipeRight}
           disabled={actionLoading}
           className="w-16 h-16 flex items-center justify-center rounded-full bg-white shadow border-2 border-green-100 text-green-500 hover:bg-green-50 hover:scale-110 transition-transform disabled:opacity-50"
         >
            <Mail className="w-7 h-7" strokeWidth={2.5} />
         </button>
      </div>
      
    </div>
  )
}
