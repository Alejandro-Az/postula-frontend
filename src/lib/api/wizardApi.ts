// src/lib/api/wizardApi.ts

import { apiRequest } from '@/lib/apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { WizardData, WizardDraft } from '@/lib/api/types'

export const getWizardDraft = (): Promise<ApiResult<WizardDraft>> =>
  apiRequest<WizardDraft>('/profile/wizard')

export const saveWizardDraft = (
  payload: { current_step: number; data: WizardData },
): Promise<ApiResult<WizardDraft>> =>
  apiRequest<WizardDraft>('/profile/wizard', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

function mapWizardDataToCvDraftPayload(data: WizardData) {
  return {
    full_name: data.full_name || undefined,
    professional_title: data.professional_title || undefined,
    about_me: data.about || undefined,
    experience: data.experiences.map((exp) => ({
      company: exp.company,
      position: exp.role,
      start_date: exp.start_date,
      end_date: exp.is_current ? null : (exp.end_date || null),
      achievements: exp.description ? [exp.description] : undefined,
    })),
    education: data.education.map((edu) => ({
      institution: edu.institution,
      degree: edu.degree,
      field: edu.field_of_study,
      year: edu.end_date ? parseInt(edu.end_date.split('-')[0], 10) : undefined,
    })),
    courses: data.certifications.map((cert) => ({
      name: cert.name,
      institution: cert.issuer || undefined,
      year: cert.date_obtained
        ? parseInt(cert.date_obtained.split('-')[0], 10)
        : undefined,
    })),
    technical_skills: data.hard_skills.length > 0 ? data.hard_skills : undefined,
    soft_skills: data.soft_skills.length > 0 ? data.soft_skills : undefined,
    achievements: data.achievements ? [data.achievements] : undefined,
    licenses: data.licenses.length > 0 ? data.licenses : undefined,
    languages: data.languages.map((lang) => ({ language: lang, level: 'Conversacional' })),
    challenges: data.challenges.length > 0 ? data.challenges : undefined,
    links: {
      linkedin: data.linkedin || undefined,
      github: data.github || undefined,
      portfolio: data.portfolio || undefined,
      youtube: data.youtube || undefined,
      twitter: data.twitter || undefined,
      other: data.other_link || undefined,
    },
  }
}

export const generateCvDraft = (
  data: WizardData,
): Promise<ApiResult<{ cv_text: string }>> =>
  apiRequest<{ cv_text: string }>('/profile/generate-cv-draft', {
    method: 'POST',
    body: JSON.stringify(mapWizardDataToCvDraftPayload(data)),
  })
