// src/lib/api/types.ts
// Postula domain types — shared across all public-shell API modules.

export type Seniority = 'trainee' | 'junior' | 'mid' | 'senior' | 'lead' | 'principal'

export type SavedJobStatus =
  | 'saved'
  | 'applied'
  | 'interviewing'
  | 'accepted'
  | 'rejected'

export type SearchModality = 'remote' | 'hybrid' | 'onsite'

export interface JobListing {
  id: string
  title: string
  company_name: string
  company_logo_url: string | null
  location: string | null
  is_remote: boolean
  /** Whether this is scraped from external sources or created independently by a company within the platform */
  job_type?: 'scraped' | 'company'
  /** New field — preferred over is_remote for display */
  modality?: SearchModality
  seniority_level: string | null
  contract_type: string | null
  salary_range: string | null
  source: string
  apply_url: string
  published_at: string | null
  scraped_at: string
  /** 0–1, only present in semantic search results */
  match_score: number | null
  /** "exact" = keyword match, "related" = semantic fallback */
  match_type?: 'exact' | 'related'
  /** First 200 chars of the description, no HTML */
  description_excerpt: string
  /** AI-generated 2–4 sentence summary in Spanish; null when not yet generated */
  description_summary?: string | null
}

export interface JobStructuredDescription {
  descripcion_puesto: string
  responsabilidades: string[]
  requisitos: string[]
  beneficios: string[]
}

export interface JobDetail extends JobListing {
  description: string | null
  description_structured: JobStructuredDescription | null
  match_with_profile: number | null
  /** job_type field from the unified detail endpoint */
  job_type?: 'scraped' | 'company'
  /** Indicates if the user has already applied to this company job */
  has_applied?: boolean
  /** Salary fields returned for company jobs */
  salary_min?: number | null
  salary_max?: number | null
  /** Skills returned for company jobs */
  required_hard_skills?: string[] | null
  required_soft_skills?: string[] | null
  /** Company object returned for native company jobs */
  company?: {
    id?: string
    name?: string
    logo_url?: string | null
    industry?: string | null
    website?: string | null
    mission?: string | null
    vision?: string | null
    is_verified?: boolean
  } | null
}

export type AvailabilityType = 'immediate' | 'not_looking' | 'from_date'

export interface SatelliteJob {
  title: string
  reasoning: string
}

export interface SatelliteJobsResult {
  satellite_jobs: SatelliteJob[]
}

// ── Career analysis ───────────────────────────────────────────────────────────

/** Strength skill returned by the aspirations analysis prompt. */
export interface StrengthSkill {
  skill: string
  why: string
  coverage: 'alta' | 'media' | 'baja'
}

/** Area-to-grow skill returned by the aspirations analysis prompt. */
export interface AreaToGrowSkill {
  skill: string
  why_it_matters: string
  how_to_improve: string
}

export interface CareerGrowthResource {
  name: string
  type: string
  why: string
  search_query: string
}

interface CareerStrengths {
  technical_skills: StrengthSkill[]
  soft_skills: StrengthSkill[]
}

interface CareerAreasToGrow {
  technical_skills: AreaToGrowSkill[]
  soft_skills: AreaToGrowSkill[]
  resources: CareerGrowthResource[]
}

export interface CareerPosition {
  title: string
  compatibility_percentage: number
  verdict: string
  criteria: string[]
  strengths: CareerStrengths
  areas_to_grow: CareerAreasToGrow
}

export interface AspirationsAnalysis {
  positions: CareerPosition[]
}

export interface CareerAnalysisCache {
  satellite_jobs: SatelliteJob[] | null
  aspirations_analysis: AspirationsAnalysis | null
  preferred_positions: string[] | null
  is_stale: boolean
}

export interface CandidateProfile {
  id: string
  desired_title: string | null
  desired_location: string | null
  open_to_remote: boolean
  seniority_level: Seniority | null
  years_of_experience?: number | null
  desired_salary?: number | null
  availability?: AvailabilityType | null
  available_from?: string | null
  phone?: string | null
  satellite_jobs?: SatelliteJob[] | null
  has_cv: boolean
  cv_word_count: number | null
  cv_updated_at: string | null
  has_embedding: boolean
  is_open_to_work: boolean
  created_at: string
  updated_at: string
}

// ── Company ───────────────────────────────────────────────────────────────────

export type CompanySize = '1-10' | '11-50' | '51-200' | '201-500' | '500+'

export interface CompanyProfile {
  id: string
  name: string
  logo_url: string | null
  description: string | null
  website: string | null
  size: CompanySize | null
  industry: string | null
  mission: string | null
  vision: string | null
  is_verified: boolean
  created_at: string
  updated_at: string
}

export type JobModality = 'remote' | 'hybrid' | 'onsite'

export interface CompanyJobListing {
  id: string
  title: string
  description: string
  location: string | null
  modality: JobModality
  salary_min: number | null
  salary_max: number | null
  is_featured: boolean
  is_active: boolean
  status?: 'active' | 'paused' | 'closed'
  application_count?: number
  required_hard_skills: string[] | null
  required_soft_skills: string[] | null
  min_compatibility: number | null
  created_at: string
  updated_at: string
}

export interface CandidateCompanyJobDetail {
  id: string
  title: string
  description: string
  location: string | null
  modality: JobModality
  salary_min: number | null
  salary_max: number | null
  is_featured?: boolean
  is_active?: boolean
  required_hard_skills: string[] | null
  required_soft_skills: string[] | null
  min_compatibility: number | null
  description_structured?: JobStructuredDescription | null
  match_with_profile?: number | null
  apply_url?: string | null
  company?: {
    id?: string
    name?: string
    logo_url?: string | null
    industry?: string | null
  } | null
  created_at: string
  updated_at: string
}

export type CvAccessStatus = 'none' | 'pending' | 'accepted' | 'rejected'

export interface CandidateMatch {
  candidate_id: string
  compatibility: number   // 0.0–1.0 cosine similarity
  hard_skills: string[]
  soft_skills: string[]
  seniority_level: string | null
  desired_title: string | null
  open_to_remote: boolean
  cv_access_status: CvAccessStatus
}

export type KanbanStage = 'new' | 'cv_reviewed' | 'interview_scheduled' | 'offer_sent' | 'hired' | 'discarded'

export interface PipelineCandidate {
  cv_request_id: string
  candidate_public_id: string
  name: string
  compatibility_score: number
  source: 'ai_match' | 'direct_apply'
  kanban_stage: KanbanStage
  applied_at: string
  hired_at?: string
}

export interface JobPipelineData {
  job_id: string
  job_title: string
  pipeline: Record<KanbanStage, PipelineCandidate[]>
}

export interface CvAccessRequest {
  public_id: string
  status: CvRequestStatus
  compatibility_score: number
  candidate_response_at: string | null
  created_at: string
  job?: {
    id: string
    title: string
    modality: string
    location: string | null
  }
}

// ── Candidate-side types ───────────────────────────────────────────────────────

export type CvRequestStatus = 'pending' | 'accepted' | 'rejected'
export type CandidateOutcome = 'completed' | 'company_no_show'
export type CompanyOutcome = 'completed' | 'candidate_absent'

export type InterviewProposalStatus = 'pending' | 'accepted' | 'rejected' | 'confirmed'

export interface CandidateCvRequest {
  public_id: string
  status: CvRequestStatus
  compatibility_score: number
  candidate_response_at: string | null
  created_at: string
  company: {
    id: string
    name: string
    logo_url: string | null
    industry: string | null
  }
  job: {
    id: string
    title: string
    modality: string
    location: string | null
  }
}

export interface InterviewProposal {
  public_id: string
  status: InterviewProposalStatus
  proposed_slots: string[]
  candidate_slots: string[] | null
  confirmed_slot: string | null
  candidate_outcome: CandidateOutcome | null
  candidate_outcome_at: string | null
  company_outcome: CompanyOutcome | null
  company_outcome_at: string | null
  created_at: string
  company?: {
    id: string
    name: string
    logo_url: string | null
    industry: string | null
  }
  job?: {
    id: string
    title: string
    modality: string
    location: string | null
  }
}

// ── Company-side CV requests & interviews (FE-E04) ────────────────────────────

export type CompanyCvRequestStatus = 'pending' | 'accepted' | 'rejected'

export interface CompanyCvRequest {
  public_id: string
  status: CompanyCvRequestStatus
  compatibility_score: number
  candidate_response_at: string | null
  candidate_name?: string | null
  created_at: string
  has_proposal?: boolean
  job: {
    id: string
    title: string
    modality: string
    location: string | null
  }
}

export interface CvContent {
  candidate_name: string
  candidate_email: string
  cv_text: string
}

// ── Company notifications ──────────────────────────────────────────────────────

export interface CompanyNotificationsSummary {
  pending_cv_requests: number
  new_cv_acceptances: number
  pending_interview_responses: number
  pending_interview_outcomes: number
}

export interface CandidateNotificationsSummary {
  pending_cv_requests: number
  pending_interview_proposals: number
  pending_interview_outcomes: number
}

export type CompanyInterviewProposalStatus = 'pending' | 'accepted' | 'rejected' | 'confirmed'

export interface CompanyInterviewProposal {
  public_id: string
  cv_access_request_id: string
  candidate_name?: string
  status: CompanyInterviewProposalStatus
  proposed_slots: string[]
  candidate_slots: string[] | null
  confirmed_slot: string | null
  candidate_outcome: CandidateOutcome | null
  candidate_outcome_at: string | null
  company_outcome: CompanyOutcome | null
  company_outcome_at: string | null
  created_at: string
  job?: {
    id: string
    title: string
    modality: string
    location: string | null
  }
}

// ── WhyApplyAnalysis ──────────────────────────────────────────────────────────

export interface WhyApplyAnalysis {
  why_apply_paragraph: string
  match_percentage: number    // 0-100
  verdict: string
  strong_points: string[]
  areas_to_improve: string[]
  reasons_in_favor: string[]
  points_to_investigate: string[]
  key_tips: {
    for_this_vacancy: string[]
    for_future_search: string[]
  }
}

// ── StudyPlan ─────────────────────────────────────────────────────────────────

export type ResourceType = 'documentation' | 'book' | 'course' | 'video' | 'practice' | 'podcast'

export interface StudyResource {
  name: string
  type: ResourceType
  url: string
}

export interface StudyTopic {
  name: string
  relevance: string
  priority: number
  resources: StudyResource[]
}

export interface StudyPlan {
  topics: StudyTopic[]
}

// ── CvPackage ─────────────────────────────────────────────────────────────────

export interface CvPackage {
  adapted_cv: string
  cover_letter: string
  why_apply: WhyApplyAnalysis
  interview_questions: string
  study_plan: StudyPlan
}

// ── SavedJob ──────────────────────────────────────────────────────────────────

export interface SavedJob {
  id: string
  status: SavedJobStatus
  applied_at: string | null
  notes: string | null
  cv_generated_at: string | null
  cv_package: CvPackage | null
  created_at: string
  updated_at: string
  job: JobListing
}

// ── Search ────────────────────────────────────────────────────────────────────

export type SearchSource = 'computrabajo' | 'getonboard' | 'company' | 'user_submitted'

export interface SearchLinks {
  first: string | null
  last: string | null
  prev: string | null
  next: string | null
}

export interface SearchMeta {
  query: string
  query_normalized?: string
  limit: number
  count: number
  current_page: number
  per_page: number
  total: number
  last_page: number
  location: string | null
  is_remote: boolean | null
  source: SearchSource | null
  exact_total?: number
  related_total?: number
  fallback_applied?: boolean
}

// ── Wizard ────────────────────────────────────────────────────────────────────

export interface WizardExperience {
  company: string
  role: string
  start_date: string   // YYYY-MM or ''
  end_date: string     // YYYY-MM or '' (ignored when is_current)
  is_current: boolean
  description: string
  // Campos enriquecidos opcionales — ayudan a la IA a redactar mejor el CV
  context_or_area?: string
  main_responsibility?: string
  tools_or_methods_used?: string[]
  what_you_improved_or_delivered?: string
  challenge_faced?: string
  result_or_impact?: string
}

export interface WizardChallenge {
  challenge: string
  solution: string
}

export interface WizardEducation {
  institution: string
  degree: string
  field_of_study: string
  start_date: string   // YYYY-MM or ''
  end_date: string     // YYYY-MM or '' (ignored when is_current)
  is_current: boolean
}

export interface WizardCertification {
  name: string
  issuer: string
  date_obtained: string  // YYYY-MM or ''
  link: string           // verification URL or ''
}

export interface WizardData {
  full_name: string
  professional_title: string
  years_of_experience: number | null
  target_role: string
  target_industry: string
  languages: string[]
  about: string
  experiences: WizardExperience[]
  challenges: WizardChallenge[]
  hard_skills: string[]
  education: WizardEducation[]
  certifications: WizardCertification[]
  achievements: string
  licenses: string[]
  soft_skills: string[]
  linkedin: string
  github: string
  portfolio: string
  youtube: string
  twitter: string
  other_link: string
}

export interface WizardDraft {
  current_step: number
  data: WizardData
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export interface DashboardData {
  profile: {
    has_cv: boolean
    has_embedding: boolean
    desired_title: string | null
    seniority_level: Seniority | null
    cv_word_count: number | null
  }
  saved_jobs: {
    total: number
    by_status: Record<SavedJobStatus, number>
    with_cv_package: number
    recent: SavedJob[]
  }
  platform: {
    active_job_listings: number
  }
}

export interface CompanyDashboardRecentJob {
  id: string
  title: string
  modality: JobModality
  salary_min: number | null
  salary_max: number | null
  application_count: number
  status: 'active' | 'paused' | 'closed'
}

export interface CompanyDashboardData {
  total_applications: number
  jobs_active: number
  jobs_paused: number
  interviews_this_week: number
  ai_offers_sent: number
  direct_applications: number
  ai_applications_pct: number
  direct_applications_pct: number
  total_hires: number
  recent_active_jobs: CompanyDashboardRecentJob[]
}

// ── Interview Simulations ─────────────────────────────────────────────────────

export type InterviewSimulationLanguageMode = 'es' | 'en' | 'mixed'
export type InterviewSimulationStatus = 'in_progress' | 'completed'

export interface InterviewSimulationAnswer {
  id: string
  question_index: number
  question_text: string
  question_language: 'es' | 'en'
  answer_text: string | null
  answered_at: string | null
}

export interface InterviewSimulation {
  id: string
  language_mode: InterviewSimulationLanguageMode
  status: InterviewSimulationStatus
  current_question_index: number
  total_questions: number
  current_question: Pick<InterviewSimulationAnswer, 'question_index' | 'question_text' | 'question_language'> | null
  overall_score: number | null
  category_scores: Record<string, number | null> | null
  feedback_summary: string | null
  strengths: string[]
  improvement_areas: string[]
  answer_rewrites: Array<Record<string, unknown>>
  language_feedback: Array<Record<string, unknown>>
  next_practice_steps: string[]
  completed_at: string | null
  created_at: string
  updated_at: string
  answers: InterviewSimulationAnswer[]
}

