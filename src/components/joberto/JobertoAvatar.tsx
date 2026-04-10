// src/components/joberto/JobertoAvatar.tsx
import React, { useEffect, useState } from 'react'
import { jobertoAssets } from './jobertoAssets'

interface JobertoAvatarProps {
  isLoading: boolean
  onClick?: () => void
  collapsed?: boolean
}

const JobertoAvatar: React.FC<JobertoAvatarProps> = ({ isLoading, onClick, collapsed }) => {
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)
    
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])

  const showVideo = isLoading && !reducedMotion

  return (
    <div 
      className={`relative shrink-0 overflow-hidden rounded-full shadow-lg bg-white border-[3px] transition-all hover:scale-105 cursor-pointer z-10 ${collapsed ? 'h-10 w-10' : 'h-16 w-16 md:h-20 md:w-20'}`}
      style={{ 
        borderColor: 'var(--postula-blue)', 
      }}
      onClick={onClick}
    >
      {showVideo ? (
        <video
          autoPlay
          muted
          loop
          playsInline
          poster={jobertoAssets.avatar}
          className="h-full w-full object-cover"
        >
          <source src={jobertoAssets.loaderVideoMp4} type="video/mp4" />
        </video>
      ) : (
        <img 
          src={jobertoAssets.avatar} 
          alt="Joberto IA" 
          className="h-full w-full object-cover" 
        />
      )}
    </div>
  )
}

export default JobertoAvatar
