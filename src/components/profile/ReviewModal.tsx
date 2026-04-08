// src/components/profile/ReviewModal.tsx

import React, { useState } from 'react'
import { X, Star } from 'lucide-react'
import { z } from 'zod'

import { createReview } from '@/lib/api/reviewsApi'
import type { UserReview } from '@/lib/api/reviewsApi'

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  content: z.string().max(500).min(1),
})

interface ReviewModalProps {
  existingReview: UserReview | null
  onClose: () => void
  onReviewSaved: (review: UserReview) => void
}

const ReviewModal: React.FC<ReviewModalProps> = ({ existingReview, onClose, onReviewSaved }) => {
  const [rating, setRating] = useState(existingReview?.rating ?? 5)
  const [content, setContent] = useState(existingReview?.content ?? '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = reviewSchema.safeParse({ rating, content })
    if (!parsed.success) return
    setIsSubmitting(true)
    setSubmitError(null)
    const result = await createReview({ rating, content })
    setIsSubmitting(false)
    if (result.ok) {
      setSubmitSuccess(true)
      onReviewSaved(result.data)
    } else if (result.error.code === 'ALREADY_REVIEWED') {
      setSubmitError('Ya enviaste una reseña anteriormente.')
    } else {
      setSubmitError(result.error.message)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-6 space-y-4"
        style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
      >
        <div className="flex items-center justify-between">
          <h2 id="review-modal-title" className="text-base font-semibold" style={{ color: 'var(--postula-text)' }}>
            {existingReview ? 'Tu reseña' : 'Califica Job fAInder'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 hover:text-white transition-colors"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {existingReview && !submitSuccess ? (
          <>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={18}
                  fill={s <= existingReview.rating ? 'var(--postula-jade)' : 'none'}
                  stroke={s <= existingReview.rating ? 'var(--postula-jade)' : 'var(--postula-muted)'}
                />
              ))}
            </div>
            <p className="text-sm" style={{ color: 'var(--postula-text)' }}>{existingReview.content}</p>
            <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>Ya enviaste tu reseña. ¡Gracias por tu feedback!</p>
          </>
        ) : submitSuccess ? (
          <div
            role="status"
            className="rounded-xl p-4"
            style={{ backgroundColor: 'var(--postula-jade-soft)', border: '1px solid var(--postula-border)' }}
          >
            <p className="text-sm font-medium" style={{ color: 'var(--postula-jade-text)' }}>
              ¡Gracias por tu reseña! Tu opinión nos ayuda a mejorar.
            </p>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
            <p className="text-xs" style={{ color: 'var(--postula-muted)' }}>
              ¿Cómo fue tu experiencia con Job fAInder?
            </p>

            <div className="flex items-center gap-1" role="group" aria-label="Puntuación">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRating(s)}
                  aria-label={`${s} estrella${s > 1 ? 's' : ''}`}
                >
                  <Star
                    size={24}
                    fill={s <= rating ? 'var(--postula-jade)' : 'none'}
                    stroke={s <= rating ? 'var(--postula-jade)' : 'var(--postula-muted)'}
                  />
                </button>
              ))}
            </div>

            <div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                maxLength={500}
                placeholder="Cuéntanos tu experiencia..."
                className="public-input resize-none"
                aria-label="Comentario de reseña"
              />
              <p className="mt-1 text-right text-xs" style={{ color: 'var(--postula-muted)' }}>
                {content.length}/500
              </p>
            </div>

            {submitError && (
              <p className="text-xs" style={{ color: 'var(--postula-error)' }}>{submitError}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting || content.trim().length === 0}
              className="public-btn-primary w-full disabled:opacity-50"
            >
              {isSubmitting ? 'Enviando...' : 'Enviar reseña'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default ReviewModal
