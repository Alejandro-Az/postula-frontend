// src/pages/public/CvWizardPage.tsx
// Standalone page that renders the CV wizard full-screen.

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import CvWizard from '@/components/profile/CvWizard'
import { getProfile } from '@/lib/api/candidateProfileApi'

const CvWizardPage = () => {
  const navigate = useNavigate()
  const [hasCv, setHasCv] = useState(false)

  useEffect(() => {
    void getProfile().then((r) => {
      if (r.ok) setHasCv(r.data.has_cv)
    })
  }, [])

  return (
    <CvWizard
      isOpen
      hasCv={hasCv}
      onClose={() => navigate('/mi-perfil')}
      onCvSaved={() => {
        localStorage.setItem('postula_cv_source', 'ai')
        navigate('/mi-perfil')
      }}
    />
  )
}

export default CvWizardPage
