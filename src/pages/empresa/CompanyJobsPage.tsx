// src/pages/empresa/CompanyJobsPage.tsx

import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Edit2, PauseCircle, PlayCircle, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { updateCompanyJob, getCompanyJobs } from '@/lib/api/companyJobsApi'
import type { CompanyJobListing } from '@/lib/api/types'

// ── Skeleton ──────────────────────────────────────────────────────────────────

const TableSkeleton: React.FC = () => (
  <div className="space-y-4 p-5">
    {Array.from({ length: 4 }).map((_, i) => (
      <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-4 border-b last:border-0" style={{ borderColor: 'var(--postula-border)' }}>
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/3 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
          <div className="h-3 w-1/4 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        </div>
        <div className="h-4 w-24 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="h-4 w-16 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
        <div className="h-4 w-16 rounded" style={{ backgroundColor: 'var(--postula-border)' }} />
      </div>
    ))}
  </div>
)

// ── Formatters ────────────────────────────────────────────────────────────────

function formatSalary(min: number | null, max: number | null): string {
  if (!min && !max) return 'No especificado'
  const fmt = (n: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n)
  if (min && !max) return `Desde ${fmt(min)} MXN`
  if (!min && max) return `Hasta ${fmt(max)} MXN`
  return `${fmt(min!)} - ${fmt(max!)} MXN`
}

function getStatusBadge(status: 'active' | 'paused' | 'closed' | undefined, isActiveFallback: boolean) {
  // If backend started sending status use it, otherwise fallback
  const dStatus = status || (isActiveFallback ? 'active' : 'closed')
  
  switch (dStatus) {
    case 'active':
      return <span className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide" style={{ backgroundColor: 'var(--postula-jade-soft)', color: 'var(--postula-jade-text)' }}>Activa</span>
    case 'paused':
      return <span className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-500">Pausada</span>
    case 'closed':
    default:
      return <span className="rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400">Cerrada</span>
  }
}

// ── Filters & Tabs ────────────────────────────────────────────────────────────

type FilterTab = 'all' | 'active' | 'paused' | 'closed'

// ── Page ──────────────────────────────────────────────────────────────────────

const CompanyJobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<CompanyJobListing[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [pageSize, setPageSize] = useState<number>(10)
  const [currentPage, setCurrentPage] = useState(1)

  useEffect(() => {
    setCurrentPage(1)
  }, [activeTab])

  useEffect(() => {
    fetchJobs()
  }, [])

  const fetchJobs = () => {
    setIsLoading(true)
    getCompanyJobs().then((result) => {
      if (result.ok) setJobs(result.data)
      setIsLoading(false)
    })
  }

  const handleUpdateStatus = async (id: string, newStatus: 'active' | 'paused' | 'closed') => {
    const loadingToast = toast.loading('Actualizando estado...')
    const result = await updateCompanyJob(id, { status: newStatus })
    
    if (result.ok) {
      toast.success('Estado actualizado correctamente.', { id: loadingToast })
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status: newStatus, is_active: newStatus === 'active' } : j)))
    } else {
      toast.error(result.error.message || 'Error al actualizar el estado.', { id: loadingToast })
    }
  }

  // Computed data
  const normalizedJobs = jobs.map(j => ({ ...j, computedStatus: j.status || (j.is_active ? 'active' : 'closed') as 'active' | 'paused' | 'closed' }))
  
  const filteredJobs = normalizedJobs.filter(job => {
    if (activeTab === 'all') return true
    return job.computedStatus === activeTab
  })

  const totalPages = Math.ceil(filteredJobs.length / pageSize) || 1
  const pagedJobs = filteredJobs.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const activeCount = normalizedJobs.filter(j => j.computedStatus === 'active').length
  const totalCount = normalizedJobs.length

  const tabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: 'Todas' },
    { id: 'active', label: 'Activas' },
    { id: 'paused', label: 'Pausadas' },
    { id: 'closed', label: 'Cerradas' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
            Mis vacantes
          </h1>
          <p className="mt-1 text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
            {activeCount} activa(s) · {totalCount} total
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Link
            to="/empresa/vacantes/nueva"
            className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 shadow-sm"
            style={{ backgroundColor: 'var(--postula-jade)' }}
          >
            <Plus className="h-4 w-4" />
            Nueva vacante
          </Link>
        </div>
      </div>

      {/* Main Container */}
      <div className="rounded-2xl border bg-white shadow-sm overflow-hidden" style={{ backgroundColor: 'var(--postula-bg-card)', borderColor: 'var(--postula-border)' }}>
        
        {/* Tabs Bar */}
        <div className="border-b px-6 py-4 flex gap-2 overflow-x-auto" style={{ borderColor: 'var(--postula-border)' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-5 py-1.5 text-sm font-bold transition-colors whitespace-nowrap border ${activeTab === tab.id ? '' : 'hover:opacity-75'}`}
              style={activeTab === tab.id 
                ? { backgroundColor: 'var(--postula-dark)', color: '#FFFFFF', borderColor: 'var(--postula-dark)' }
                : { backgroundColor: 'transparent', color: 'var(--postula-text)', borderColor: 'var(--postula-border)' }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <TableSkeleton />
        ) : filteredJobs.length === 0 ? (
          <div className="p-16 text-center">
            <p className="font-medium" style={{ color: 'var(--postula-text)' }}>
              No hay vacantes para mostrar
            </p>
            {activeTab === 'all' && (
              <Link to="/empresa/vacantes/nueva" className="mt-4 text-sm font-bold transition-opacity hover:opacity-80" style={{ color: 'var(--postula-jade)' }}>
                Publica tu primera vacante &rarr;
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="border-b" style={{ borderColor: 'var(--postula-border)', backgroundColor: 'rgba(0,0,0,0.02)' }}>
                <tr>
                  <th className="px-6 py-4 font-bold" style={{ color: 'var(--postula-muted)' }}>Vacante</th>
                  <th className="px-6 py-4 font-bold" style={{ color: 'var(--postula-muted)' }}>Modalidad</th>
                  <th className="px-6 py-4 font-bold" style={{ color: 'var(--postula-muted)' }}>Salario</th>
                  <th className="px-6 py-4 font-bold text-center" style={{ color: 'var(--postula-muted)' }}>Postulaciones</th>
                  <th className="px-6 py-4 font-bold text-center" style={{ color: 'var(--postula-muted)' }}>Estado</th>
                  <th className="px-6 py-4 font-bold text-center" style={{ color: 'var(--postula-muted)' }}>Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--postula-border)' }}>
                {pagedJobs.map((job) => (
                  <tr key={job.id} className="transition-colors hover:bg-black/5 dark:hover:bg-white/5 group">
                    {/* Vacante */}
                    <td className="px-6 py-4">
                      <p className="font-bold" style={{ color: 'var(--postula-text)' }}>{job.title}</p>
                    </td>

                    {/* Modalidad */}
                    <td className="px-6 py-4">
                      <span className="capitalize font-medium" style={{ color: 'var(--postula-text)' }}>
                        {job.modality}
                      </span>
                    </td>

                    {/* Salario */}
                    <td className="px-6 py-4">
                      <span className="font-medium" style={{ color: 'var(--postula-muted)' }}>
                        {formatSalary(job.salary_min, job.salary_max)}
                      </span>
                    </td>

                    {/* Postulaciones */}
                    <td className="px-6 py-4 text-center">
                      <span className="font-extrabold text-base" style={{ color: 'var(--postula-text)' }}>
                        {job.application_count ?? 0}
                      </span>
                    </td>

                    {/* Estado */}
                    <td className="px-6 py-4 text-center">
                      {getStatusBadge(job.status, job.is_active)}
                    </td>

                    {/* Acciones */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-4">
                        <Link
                          to={`/empresa/vacantes/${job.id}/candidatos`}
                          className="font-bold text-xs flex items-center gap-1.5 transition-opacity hover:opacity-80"
                          style={{ color: 'var(--postula-jade)' }}
                          title="Ver candidatos"
                        >
                          Candidatos
                        </Link>
                        
                        <div className="flex items-center gap-3 border-l pl-3" style={{ borderColor: 'var(--postula-border)' }}>
                          <Link
                            to={`/empresa/vacantes/${job.id}/editar`}
                            className="transition-colors hover:text-blue-500"
                            style={{ color: 'var(--postula-muted)' }}
                            title="Editar vacante"
                          >
                            <Edit2 className="h-4 w-4" />
                          </Link>

                          {job.computedStatus === 'active' && (
                            <button
                              onClick={() => handleUpdateStatus(job.id, 'paused')}
                              className="transition-colors hover:text-yellow-600"
                              style={{ color: 'var(--postula-muted)' }}
                              title="Pausar vacante"
                            >
                              <PauseCircle className="h-4 w-4" />
                            </button>
                          )}

                          {job.computedStatus === 'paused' && (
                            <button
                              onClick={() => handleUpdateStatus(job.id, 'active')}
                              className="transition-colors hover:text-emerald-600"
                              style={{ color: 'var(--postula-muted)' }}
                              title="Reactivar vacante"
                            >
                              <PlayCircle className="h-4 w-4" />
                            </button>
                          )}

                          {job.computedStatus !== 'closed' && (
                            <button
                              onClick={() => {
                                if (confirm('¿Estás seguro de que deseas cerrar definitivamente esta vacante?')) {
                                  handleUpdateStatus(job.id, 'closed')
                                }
                              }}
                              className="transition-colors hover:text-red-600"
                              style={{ color: 'var(--postula-muted)' }}
                              title="Cerrar definitivamente"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {!isLoading && filteredJobs.length > 0 && (
          <div className="border-t px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4" style={{ borderColor: 'var(--postula-border)' }}>
            <div className="flex items-center gap-2">
              <span className="text-sm" style={{ color: 'var(--postula-muted)' }}>Resultados por página:</span>
              <select 
                value={pageSize} 
                onChange={(e) => {
                  setPageSize(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className="text-sm border rounded px-3 py-1 outline-none transition-colors"
                style={{ backgroundColor: 'var(--postula-bg)', borderColor: 'var(--postula-border)', color: 'var(--postula-text)' }}
              >
                <option value={5} style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)' }}>5</option>
                <option value={10} style={{ backgroundColor: 'var(--postula-bg)', color: 'var(--postula-text)' }}>10</option>
              </select>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="text-sm font-bold transition-opacity hover:opacity-80 disabled:opacity-50"
                style={{ color: 'var(--postula-text)' }}
              >
                &larr; Anterior
              </button>
              <span className="text-sm font-medium" style={{ color: 'var(--postula-muted)' }}>
                Página {currentPage} de {totalPages}
              </span>
              <button 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="text-sm font-bold transition-opacity hover:opacity-80 disabled:opacity-50"
                style={{ color: 'var(--postula-text)' }}
              >
                Siguiente &rarr;
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CompanyJobsPage
