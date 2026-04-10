// src/components/joberto/JobertoBubble.tsx
import React from 'react'
import { X, Sparkles } from 'lucide-react'

interface JobertoBubbleProps {
  message: string
  isLoadingState: boolean
  onClose?: () => void
}

const JobertoBubble: React.FC<JobertoBubbleProps> = ({ message, isLoadingState, onClose }) => {
  return (
    <div 
      className={`relative max-w-[240px] md:max-w-[280px] rounded-2xl p-4 shadow-xl mb-4 mr-4 transition-all ${
        isLoadingState ? 'animate-pulse' : ''
      }`}
      style={{
        backgroundColor: 'var(--postula-bg-card)',
        border: '1px solid var(--postula-border)',
      }}
    >
      {/* Triangulito de la burbuja */}
      <div 
        className="absolute -bottom-2 right-6 h-4 w-4 rotate-45"
        style={{ 
          backgroundColor: 'var(--postula-bg-card)',
          borderBottom: '1px solid var(--postula-border)', 
          borderRight: '1px solid var(--postula-border)' 
        }}
      />
      
      {!isLoadingState && onClose && (
        <button 
          onClick={onClose}
          className="absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full shadow-sm transition-colors"
          style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
          aria-label="Cerrar tip"
        >
          <X className="h-3 w-3 text-gray-500 hover:text-gray-900" />
        </button>
      )}

      <div className="flex items-start gap-2 relative z-10">
        {isLoadingState && (
          <Sparkles className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--postula-blue)' }} />
        )}
        <p className="text-sm font-medium leading-snug" style={{ color: 'var(--postula-text)' }}>
          {message}
        </p>
      </div>
    </div>
  )
}

export default JobertoBubble
