// src/components/jobs/CvGenerationScreen.tsx
// Full-container animated screen shown while the CV package is being generated.
// Step 1 is visible immediately; subsequent steps appear on a simulated schedule
// that fits within the backend's expected 30-60 s window.
// When `done` becomes true the background transitions to jade and the title
// changes to "¡Paquete listo!" — the parent is responsible for unmounting
// this screen after the celebration animation completes.

import React, { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'

// ── Rotating loading messages ─────────────────────────────────────────────────

const LOADING_QUIPS = [
  'Encendiendo motores...',
  'Tomando un café mientras proceso tu CV...',
  'Consultando con la IA más cafeinada del equipo...',
  'Leyendo cada bullet point con lupa...',
  'Convirtiendo tu experiencia en magia...',
  'Recalibrando el detector de talentos...',
  'Esto vale la espera, lo prometemos.',
  'Alineando estrellas y habilidades blandas...',
  'La IA está tomando notas muy serias de ti...',
  'Casi listo... bueno, casi casi.',
] as const

// ── Step labels ───────────────────────────────────────────────────────────────

const CV_STEP_LABELS = [
  'Analizando la vacante',
  'Leyendo tu CV y perfil',
  'Adaptando tu CV a esta posición',
  'Redactando carta de presentación',
  'Preparando preguntas de entrevista',
  'Generando plan de estudio',
  'Empaquetando todo',
] as const

// Delays (ms) for steps 2-7; step 1 is visible from mount (visibleCount starts at 1)
const STEP_DELAYS_MS = [4_000, 10_000, 18_000, 26_000, 34_000, 42_000]

// ── Component ─────────────────────────────────────────────────────────────────

interface CvGenerationScreenProps {
  /** When true the screen switches to jade and shows the completion title. */
  done: boolean
}

const CvGenerationScreen: React.FC<CvGenerationScreenProps> = ({ done }) => {
  // Step 1 is always visible; the rest appear progressively
  const [visibleCount, setVisibleCount] = useState(1)
  const [quipIndex, setQuipIndex] = useState(0)

  useEffect(() => {
    if (done) return // all steps shown instantly via displayCount when done
    const timers = STEP_DELAYS_MS.map((delay, i) =>
      window.setTimeout(() => setVisibleCount(i + 2), delay),
    )
    return () => timers.forEach(window.clearTimeout)
  }, [done])

  useEffect(() => {
    if (done) return
    const id = window.setInterval(() => {
      setQuipIndex((i) => (i + 1) % LOADING_QUIPS.length)
    }, 4_000)
    return () => window.clearInterval(id)
  }, [done])

  const displayCount = done ? CV_STEP_LABELS.length : visibleCount

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="cv-generation-screen"
      className="rounded-2xl p-8"
      style={{
        backgroundColor: done ? 'var(--postula-jade)' : 'var(--postula-blue)',
        transition: 'background-color 0.7s ease',
      }}
    >
      {/* ── Pulsing stars ── */}
      <div className="mb-6 flex justify-center gap-3" aria-hidden="true">
        {[0, 0.2, 0.4, 0.6, 0.8].map((d) => (
          <span
            key={d}
            className="animate-pulse select-none text-2xl text-white"
            style={{ animationDelay: `${d}s` }}
          >
            ✦
          </span>
        ))}
      </div>

      {/* ── Title ── */}
      <h3 className="mb-2 text-center text-2xl font-extrabold text-white">
        {done ? '¡Paquete listo!' : 'Generando tu paquete con IA'}
      </h3>

      {/* ── Subtitle — only while generating ── */}
      {!done && (
        <div className="mb-8 text-center space-y-1">
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.7)' }}>
            Esto tarda entre 30 y 60 segundos
          </p>
          <p
            key={quipIndex}
            className="text-xs italic"
            style={{ color: 'rgba(255,255,255,0.5)', transition: 'opacity 0.5s ease' }}
          >
            {LOADING_QUIPS[quipIndex]}
          </p>
        </div>
      )}

      {/* ── Step list ── */}
      <ul
        className="mx-auto mt-6 max-w-xs space-y-3"
        aria-label="Progreso de generación"
      >
        {CV_STEP_LABELS.map((label, i) => {
          const visible = i < displayCount
          const complete = done || i < displayCount - 1
          const active = !done && i === displayCount - 1

          return (
            <li
              key={label}
              className="flex items-center gap-3"
              style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.5s ease' }}
              aria-hidden={!visible}
            >
              {/* Icon circle */}
              <div
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: complete
                    ? 'rgba(255,255,255,0.25)'
                    : active
                      ? 'rgba(255,255,255,0.15)'
                      : 'rgba(255,255,255,0.08)',
                }}
              >
                {complete && (
                  <Check size={11} style={{ color: 'white' }} aria-hidden="true" />
                )}
                {active && (
                  <Loader2
                    size={11}
                    style={{ color: 'white' }}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* Label */}
              <span
                className="text-sm font-medium"
                style={{ color: complete ? 'white' : 'rgba(255,255,255,0.75)' }}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default CvGenerationScreen
