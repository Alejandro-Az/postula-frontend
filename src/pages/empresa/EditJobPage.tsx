import React, { type KeyboardEvent, useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, X, ChevronLeft, Save } from 'lucide-react'
import { toast } from 'sonner'

import { getCompanyJobDetails, updateCompanyJob } from '@/lib/api/companyJobsApi'
import type { JobModality } from '@/lib/api/types'

// ── Schema ────────────────────────────────────────────────────────────────────

const MODALITIES: { value: JobModality; label: string }[] = [
  { value: 'onsite', label: 'Presencial' },
  { value: 'remote', label: 'Remoto'     },
  { value: 'hybrid', label: 'Híbrido'    },
]

const editJobSchema = z
  .object({
    title:       z.string().min(1, 'Campo requerido').max(200),
    description: z.string().min(1, 'Campo requerido').max(10000),
    location:    z.string().max(200).optional(),
    modality:    z.enum(['remote', 'hybrid', 'onsite']),
    salary_min:  z.string().optional(),
    salary_max:  z.string().optional(),
  })
  .refine(
    (d) => {
      const min = Number(d.salary_min)
      const max = Number(d.salary_max)
      if (!d.salary_min || !d.salary_max) return true
      return max >= min
    },
    { message: 'El salario máximo debe ser mayor al mínimo', path: ['salary_max'] },
  )

type EditJobFormValues = z.infer<typeof editJobSchema>

// ── Tag input ─────────────────────────────────────────────────────────────────

interface TagInputProps {
  label: string
  id: string
  tags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
  placeholder?: string
  max?: number
}

const TagInput: React.FC<TagInputProps> = ({ label, id, tags, onAdd, onRemove, placeholder, max = 20 }) => {
  const [input, setInput] = useState('')

  const handleAddTag = (value: string) => {
    const formattedTag = value.trim().toLowerCase().replace(/\s+/g, '-')
    if (formattedTag && tags.length < max && !tags.includes(formattedTag)) {
      onAdd(formattedTag)
    }
    setInput('')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      handleAddTag(input)
    }
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder ?? 'Escribe y presiona Enter…'}
          className="public-input flex-1"
          disabled={tags.length >= max}
        />
        <button
          type="button"
          onClick={() => handleAddTag(input)}
          disabled={!input.trim() || tags.length >= max}
          className="flex items-center justify-center rounded-xl bg-[var(--postula-blue)] px-4 text-white hover:bg-[var(--postula-blue-hover)] disabled:opacity-50"
          title="Agregar etiqueta"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--postula-bg-card)',
                color: 'var(--postula-text)',
                border: '1px solid var(--postula-border)',
              }}
            >
              {tag}
              <button
                type="button"
                onClick={() => onRemove(tag)}
                className="ml-1 rounded-full p-0.5 hover:bg-black/10 hover:text-red-500"
                aria-label={`Eliminar ${tag}`}
              >
                <X className="h-4 w-4" />
              </button>
            </span>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs" style={{ color: 'var(--postula-muted)' }}>
        {tags.length}/{max} · Se convertirán a minúsculas y sin espacios
      </p>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

const EditJobPage: React.FC = () => {
  const { id: jobId } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [isLoadingData, setIsLoadingData] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  
  const [hardSkills, setHardSkills] = useState<string[]>([])
  const [softSkills, setSoftSkills] = useState<string[]>([])
  const [compatibility, setCompatibility] = useState(70)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditJobFormValues>({
    resolver: zodResolver(editJobSchema),
    defaultValues: { modality: 'onsite' },
  })

  useEffect(() => {
    if (!jobId) return
    getCompanyJobDetails(jobId).then((result) => {
      if (result.ok) {
        const job = result.data
        reset({
          title: job.title,
          description: job.description,
          location: job.location || '',
          modality: job.modality,
          salary_min: job.salary_min ? job.salary_min.toString() : '',
          salary_max: job.salary_max ? job.salary_max.toString() : '',
        })
        setHardSkills(job.required_hard_skills || [])
        setSoftSkills(job.required_soft_skills || [])
        setCompatibility(job.min_compatibility || 70)
      } else {
        toast.error('Error al cargar la vacante')
        navigate('/empresa/vacantes', { replace: true })
      }
      setIsLoadingData(false)
    })
  }, [jobId, reset, navigate])

  const onSubmit = async (data: EditJobFormValues) => {
    if (!jobId) return
    setIsSaving(true)
    const result = await updateCompanyJob(jobId, {
      title: data.title,
      description: data.description,
      location: data.location || null,
      modality: data.modality,
      salary_min: data.salary_min ? Number(data.salary_min) : null,
      salary_max: data.salary_max ? Number(data.salary_max) : null,
      required_hard_skills: hardSkills.length > 0 ? hardSkills : undefined,
      required_soft_skills: softSkills.length > 0 ? softSkills : undefined,
      min_compatibility: compatibility,
    })
    setIsSaving(false)

    if (result.ok) {
      toast.success('Vacante actualizada correctamente.')
      navigate('/empresa/vacantes', { replace: true })
    } else {
      toast.error(result.error.message || 'Error al actualizar la vacante.')
    }
  }

  if (isLoadingData) {
    return (
       <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-transparent" style={{ borderColor: 'var(--postula-blue)', borderTopColor: 'transparent' }} />
       </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      
      <div className="mb-6 flex flex-col items-start gap-2">
         <Link to="/empresa/vacantes" className="text-sm font-bold flex items-center hover:opacity-75 mb-2" style={{ color: 'var(--postula-muted)' }}>
            <ChevronLeft className="w-4 h-4 mr-1" /> Volver a mis vacantes
         </Link>
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--postula-text)' }}>
          Editar vacante
        </h1>
      </div>

      <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-5" noValidate>
        {/* Title */}
        <div>
          <label htmlFor="nj-title" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
            Título del puesto *
          </label>
          <input
            id="nj-title"
            type="text"
            placeholder="Senior Laravel Developer"
            className={`public-input${errors.title ? ' public-input--error' : ''}`}
            {...register('title')}
          />
          {errors.title && (
            <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
              {errors.title.message}
            </p>
          )}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="nj-description" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
            Descripción *
          </label>
          <textarea
            id="nj-description"
            rows={8}
            placeholder="Describe el puesto, responsabilidades, requisitos…"
            className={`public-input resize-y${errors.description ? ' public-input--error' : ''}`}
            {...register('description')}
          />
          {errors.description && (
            <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Modality + Location */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="nj-modality" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
              Modalidad *
            </label>
            <select
              id="nj-modality"
              className={`public-input${errors.modality ? ' public-input--error' : ''}`}
              {...register('modality')}
            >
              {MODALITIES.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="nj-location" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
              Ubicación
            </label>
            <input
              id="nj-location"
              type="text"
              placeholder="Ciudad de México"
              className="public-input"
              {...register('location')}
            />
          </div>
        </div>

        {/* Salary min + max */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="nj-salary-min" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
              Salario mínimo (MXN)
            </label>
            <input
              id="nj-salary-min"
              type="number"
              min="0"
              placeholder="30000"
              className="public-input"
              {...register('salary_min')}
            />
          </div>
          <div>
            <label htmlFor="nj-salary-max" className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
              Salario máximo (MXN)
            </label>
            <input
              id="nj-salary-max"
              type="number"
              min="0"
              placeholder="50000"
              className={`public-input${errors.salary_max ? ' public-input--error' : ''}`}
              {...register('salary_max')}
            />
            {errors.salary_max && (
              <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                {errors.salary_max.message}
              </p>
            )}
          </div>
        </div>

        {/* Hard skills */}
        <TagInput
          label="Habilidades técnicas requeridas"
          id="nj-hard-skills"
          tags={hardSkills}
          onAdd={(t) => setHardSkills((p) => [...p, t])}
          onRemove={(t) => setHardSkills((p) => p.filter((s) => s !== t))}
          placeholder="PHP, Laravel, MySQL…"
        />

        {/* Soft skills */}
        <TagInput
          label="Habilidades blandas requeridas"
          id="nj-soft-skills"
          tags={softSkills}
          onAdd={(t) => setSoftSkills((p) => [...p, t])}
          onRemove={(t) => setSoftSkills((p) => p.filter((s) => s !== t))}
          placeholder="Trabajo en equipo, Liderazgo…"
        />

        {/* Min compatibility slider */}
        <div>
          <label className="mb-2 flex items-center justify-between text-sm font-medium" style={{ color: 'var(--postula-text)' }}>
            Indica qué tanta compatibilidad quieres priorizar
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--postula-blue-soft)', color: 'var(--postula-blue-text)' }}
            >
              {compatibility}%
            </span>
          </label>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={compatibility}
            className="w-full accent-blue-600"
            onChange={(e) => setCompatibility(Number(e.target.value))}
          />
          <div className="mt-1 flex justify-between text-xs" style={{ color: 'var(--postula-muted)' }}>
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <p className="mt-1 text-xs" style={{ color: 'var(--postula-muted)' }}>
            Solo se mostrarán candidatos con un score de coincidencia igual o superior a este valor.
          </p>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <button type="submit" disabled={isSaving} className="public-btn-primary w-full sm:w-auto flex items-center justify-center gap-2">
             <Save className="w-4 h-4" />
            {isSaving ? 'Guardando…' : 'Guardar Cambios'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default EditJobPage
