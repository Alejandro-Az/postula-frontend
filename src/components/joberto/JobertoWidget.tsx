import React from 'react'
import { useJoberto } from '@/context/JobertoContext'
import JobertoAvatar from './JobertoAvatar'
import JobertoBubble from './JobertoBubble'

interface JobertoWidgetProps {
  collapsed?: boolean
}

const JobertoWidget: React.FC<JobertoWidgetProps> = ({ collapsed }) => {
  const { 
    isOpen, 
    isMinimized, 
    currentTip, 
    isLoadingState, 
    loadingMessage, 
    minimizeJoberto,
    maximizeJoberto
  } = useJoberto()

  if (!isOpen) return null

  const displayMessage = isLoadingState ? loadingMessage : currentTip
  const showBubble = !isMinimized && !!displayMessage && !collapsed

  return (
    <div className={`mt-auto flex flex-col items-center pb-2 ${collapsed ? '' : 'px-3'}`}>
      {showBubble && (
        <div style={{ animation: 'fadeIn 0.3s ease-out', width: '100%' }}>
          <JobertoBubble 
            message={displayMessage!} 
            isLoadingState={isLoadingState}
            onClose={isLoadingState ? undefined : minimizeJoberto}
          />
        </div>
      )}
      
      <div 
        style={{ animation: 'fadeIn 0.5s ease-out' }}
        className="transition-all duration-300 transform mt-2"
      >
        <JobertoAvatar 
          isLoading={isLoadingState} 
          onClick={showBubble ? minimizeJoberto : maximizeJoberto}
          collapsed={collapsed}
        />
      </div>
    </div>
  )
}

export default JobertoWidget
