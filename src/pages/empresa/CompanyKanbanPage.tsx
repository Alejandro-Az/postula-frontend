import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getCompanyJobPipeline, updateCandidateStage } from '@/lib/api/companyJobsApi'
import type { JobPipelineData, KanbanStage, PipelineCandidate } from '@/lib/api/types'
import { ChevronLeft, MoreVertical, Search } from 'lucide-react'
import { toast } from 'sonner'

const STAGES: { id: KanbanStage; label: string; color: string }[] = [
  { id: 'new', label: 'Nuevos', color: 'var(--postula-blue)' },
  { id: 'cv_reviewed', label: 'CV Revisado', color: 'var(--postula-text)' },
  { id: 'interview_scheduled', label: 'Entrevista', color: 'var(--postula-purple)' },
  { id: 'offer_sent', label: 'Oferta Enviada', color: 'var(--postula-jade)' },
  { id: 'hired', label: 'Contratado', color: 'var(--postula-blue-dark)' },
  { id: 'discarded', label: 'Descartado', color: 'var(--postula-muted)' },
]

export default function CompanyKanbanPage() {
  const { id: jobId } = useParams<{ id: string }>()
  const [pipeline, setPipeline] = useState<JobPipelineData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Drag state
  const [draggedCandidate, setDraggedCandidate] = useState<PipelineCandidate | null>(null)
  const [draggedFrom, setDraggedFrom] = useState<KanbanStage | null>(null)

  useEffect(() => {
    if (!jobId) return
    getCompanyJobPipeline(jobId).then((res) => {
      if (res.ok) {
        setPipeline({
          job_id: res.data.job_id,
          job_title: res.data.job_title,
          // Ensure all stages exist in the pipeline object
          pipeline: {
            new: res.data.pipeline?.new || [],
            cv_reviewed: res.data.pipeline?.cv_reviewed || [],
            interview_scheduled: res.data.pipeline?.interview_scheduled || [],
            offer_sent: res.data.pipeline?.offer_sent || [],
            hired: res.data.pipeline?.hired || [],
            discarded: res.data.pipeline?.discarded || [],
          }
        })
      } else {
        toast.error('No se pudo cargar el pipeline de candidatos')
      }
      setIsLoading(false)
    })
  }, [jobId])

  const handleDragStart = (candidate: PipelineCandidate, stage: KanbanStage) => {
    setDraggedCandidate(candidate)
    setDraggedFrom(stage)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault() // Required to allow dropping
  }

  const handleDrop = async (e: React.DragEvent, toStage: KanbanStage) => {
    e.preventDefault()
    if (!draggedCandidate || !draggedFrom || !jobId) return

    if (draggedFrom === toStage) {
      setDraggedCandidate(null)
      setDraggedFrom(null)
      return
    }

    if (toStage === 'new' || toStage === 'interview_scheduled') {
      toast.error('Las etapas "Nuevos" y "Entrevista" son automatizadas. Mueve a otra columna.')
      setDraggedCandidate(null)
      setDraggedFrom(null)
      return
    }

    // Optimistic Update
    const prevPipeline = { ...pipeline!.pipeline }
    
    setPipeline((prev) => {
      if (!prev) return prev
      const newPipeline = { ...prev.pipeline }
      newPipeline[draggedFrom] = newPipeline[draggedFrom].filter(c => c.cv_request_id !== draggedCandidate.cv_request_id)
      newPipeline[toStage] = [...newPipeline[toStage], { ...draggedCandidate, kanban_stage: toStage }]
      return { ...prev, pipeline: newPipeline }
    })

    const loadingToast = toast.loading('Actualizando etapa...')
    
    const res = await updateCandidateStage(jobId, draggedCandidate.cv_request_id, toStage)
    if (res.ok) {
      toast.success('Candidato movido de etapa', { id: loadingToast })
    } else {
      toast.error('Error al mover de etapa, revirtiendo...', { id: loadingToast })
      // Revert optimistic update
      setPipeline((prev) => prev ? { ...prev, pipeline: prevPipeline } : null)
    }

    setDraggedCandidate(null)
    setDraggedFrom(null)
  }

  const handleSelectChange = async (candidate: PipelineCandidate, fromStage: KanbanStage, toStage: KanbanStage) => {
     if (fromStage === toStage || !jobId) return

     if (toStage === 'new' || toStage === 'interview_scheduled') {
       toast.error('Las etapas "Nuevos" y "Entrevista" son automatizadas. Mueve a otra columna.')
       return
     }

     // Optimistic Update
     const prevPipeline = { ...pipeline!.pipeline }
     
     setPipeline((prev) => {
       if (!prev) return prev
       const newPipeline = { ...prev.pipeline }
       newPipeline[fromStage] = newPipeline[fromStage].filter(c => c.cv_request_id !== candidate.cv_request_id)
       newPipeline[toStage] = [...newPipeline[toStage], { ...candidate, kanban_stage: toStage }]
       return { ...prev, pipeline: newPipeline }
     })
 
     const loadingToast = toast.loading('Actualizando etapa...')
     
     const res = await updateCandidateStage(jobId, candidate.cv_request_id, toStage)
     if (res.ok) {
       toast.success('Candidato movido de etapa', { id: loadingToast })
     } else {
       toast.error('Error al mover de etapa, revirtiendo...', { id: loadingToast })
       // Revert optimistic update
       setPipeline((prev) => prev ? { ...prev, pipeline: prevPipeline } : null)
     }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
         <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-transparent" style={{ borderColor: 'var(--postula-jade)', borderTopColor: 'transparent' }} />
      </div>
    )
  }

  if (!pipeline) {
    return (
      <div className="py-20 text-center">
        <p className="font-semibold" style={{ color: 'var(--postula-text)' }}>Error al cargar el Kanban</p>
        <Link to="/empresa/vacantes" className="text-sm mt-4 inline-block font-bold hover:underline" style={{ color: 'var(--postula-jade)' }}>Volver a mis vacantes</Link>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col px-4 py-8 sm:px-6 max-w-[100vw] overflow-hidden">
      
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/empresa/vacantes" className="text-sm flex items-center hover:opacity-75 transition-opacity font-bold" style={{ color: 'var(--postula-muted)' }}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Mis vacantes
            </Link>
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
            Pipeline de progreso
          </h1>
          <p className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
            {pipeline.job_title}
          </p>
        </div>
        
        <Link
          to={`/empresa/vacantes/${jobId}/sugerencias`}
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 shadow-sm"
          style={{ backgroundColor: 'var(--postula-blue)' }}
        >
          <Search className="h-4 w-4" />
          Descubrir nuevas sugerencias
        </Link>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
        <div className="flex gap-4 h-full items-start" style={{ minWidth: 'max-content' }}>
          
          {STAGES.map((stage) => {
            const list = pipeline.pipeline[stage.id] || []
            return (
              <div 
                key={stage.id} 
                className="w-[280px] sm:w-[320px] rounded-2xl flex flex-col shrink-0 overflow-hidden"
                style={{ backgroundColor: 'rgba(0,0,0,0.02)', border: '1px solid var(--postula-border)' }}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, stage.id)}
              >
                {/* Column Header */}
                <div className="px-4 py-3 border-b flex justify-between items-center" style={{ borderColor: 'var(--postula-border)' }}>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: stage.color }} />
                    <h3 className="font-bold text-sm" style={{ color: 'var(--postula-text)' }}>{stage.label}</h3>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: 'rgba(0,0,0,0.05)', color: 'var(--postula-muted)' }}>
                    {list.length}
                  </span>
                </div>

                {/* Column Body */}
                <div className="flex-1 p-3 overflow-y-auto min-h-[150px] space-y-3">
                  {list.map(candidate => (
                    <div 
                      key={candidate.cv_request_id}
                      draggable
                      onDragStart={() => handleDragStart(candidate, stage.id)}
                      className="bg-white rounded-xl p-4 shadow-sm border cursor-grab active:cursor-grabbing hover:border-gray-300 transition-colors group"
                      style={{ 
                        backgroundColor: 'var(--postula-bg-card)', 
                        borderColor: 'var(--postula-border)',
                        opacity: draggedCandidate?.cv_request_id === candidate.cv_request_id ? 0.5 : 1
                      }}
                    >
                      <div className="flex justify-between items-start mb-2">
                         <h4 className="font-bold text-sm" style={{ color: 'var(--postula-text)' }}>{candidate.name}</h4>
                         <div className="relative">
                            <select 
                               className="absolute inset-0 opacity-0 cursor-pointer"
                               value={stage.id}
                               onChange={(e) => handleSelectChange(candidate, stage.id, e.target.value as KanbanStage)}
                               title="Cambiar de etapa"
                            >
                               {STAGES.map(s => (
                                 <option 
                                   key={s.id} 
                                   value={s.id}
                                   disabled={s.id === 'new' || s.id === 'interview_scheduled'}
                                 >
                                   {s.label}
                                 </option>
                               ))}
                            </select>
                            <button className="text-gray-400 hover:text-black dark:hover:text-white transition-colors" title="Mover">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                         </div>
                      </div>
                      
                      <div className="flex items-center gap-2 mt-3">
                         <span className="text-xs font-bold px-2 py-1 rounded" style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}>
                            {Math.round(candidate.compatibility_score * 100)}% Match
                         </span>
                         <span className="text-[10px] uppercase font-bold text-gray-500">
                           {candidate.source === 'ai_match' ? 'IA' : 'Directo'}
                         </span>
                      </div>
                    </div>
                  ))}
                  {list.length === 0 && (
                    <div className="h-full flex items-center justify-center pt-8">
                       <p className="text-xs font-medium" style={{ color: 'var(--postula-muted)' }}>Sin candidatos</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}

        </div>
      </div>

    </div>
  )
}
