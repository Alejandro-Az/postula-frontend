# Types And Reference

## Tipos TypeScript base

```ts
type JobSource = 'computrabajo' | 'getonboard' | 'user_submitted' | 'company';
type JobModality = 'remote' | 'hybrid' | 'onsite';
type SearchMatchType = 'exact' | 'related';
type SavedJobStatus = 'saved' | 'applied' | 'interviewing' | 'accepted' | 'rejected';
type CandidateAvailability = 'immediate' | 'not_looking' | 'from_date';
type WorkModality = 'remote' | 'onsite' | 'both';
type NotificationChannel = 'email' | 'in_app' | 'both';
type AccountType = 'candidate' | 'company';
type InterviewCandidateOutcome = 'completed' | 'company_no_show';
type InterviewCompanyOutcome = 'completed' | 'candidate_absent';
type InterviewSimulationLanguageMode = 'es' | 'en' | 'mixed';
type InterviewSimulationStatus = 'in_progress' | 'completed';

interface CandidateProfile {
  id: string;
  desired_title: string | null;
  desired_location: string | null;
  work_modality: WorkModality | null;
  years_of_experience: number | null;
  desired_salary: number | null;       // entero, moneda local
  availability: CandidateAvailability | null;
  available_from: string | null;       // formato YYYY-MM-DD
  is_open_to_work: boolean;
  has_cv: boolean;
  cv_word_count: number | null;
  cv_updated_at: string | null;        // ISO 8601
  has_embedding: boolean;
  preferred_positions: string[];
  has_satellite_jobs: boolean;
  has_aspirations_analysis: boolean;
  created_at: string;
  updated_at: string;
}

interface UserSettings {
  name: string;
  email: string;
  phone: string | null;
  account_type: AccountType;
  notification_channel: NotificationChannel | null;
}

interface JobListing {
  id: string;
  title: string;
  company_name: string | null;
  company_logo_url: string | null;
  location: string | null;
  modality: JobModality | null;
  is_remote: boolean;
  seniority_level: string | null;
  contract_type: string | null;
  salary_range: string | null;
  apply_url: string | null;
  description_excerpt: string | null;
  published_at: string | null;
  scraped_at: string;
  match_score: number | null;
  match_type?: SearchMatchType;
  is_featured: boolean;
  source: JobSource;
}

interface SubmitJobRequest {
  url: string;
  title: string;
  company_name: string;
  modality: JobModality;
  location: string;
  salary_min?: number | null;
  salary_max?: number | null;
  description: string;
}

interface SavedJob {
  id: string;
  status: SavedJobStatus;
  applied_at: string | null;
  notes: string | null;
  cv_generated_at: string | null;
  cv_package: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  job?: JobListing;
}

interface SubmitJobResponse {
  job: JobListing;
  saved_job: SavedJob;
}

interface SearchMeta {
  query: string;
  query_normalized?: string;
  limit: number;
  count: number;
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  exact_total?: number;
  related_total?: number;
  fallback_applied?: boolean;
  location: string | null;
  modality?: JobModality | null;
  is_remote: boolean | null;
  source: string | null;
}

interface InterviewSimulationAnswer {
  id: string;
  question_index: number;
  question_text: string;
  question_language: 'es' | 'en';
  answer_text: string | null;
  answered_at: string | null;
}

interface InterviewSimulation {
  id: string;
  language_mode: InterviewSimulationLanguageMode;
  status: InterviewSimulationStatus;
  current_question_index: number;
  total_questions: number;
  current_question: Pick<InterviewSimulationAnswer, 'question_index' | 'question_text' | 'question_language'> | null;
  overall_score: number | null;
  category_scores: Record<string, number | null> | null;
  feedback_summary: string | null;
  strengths: string[];
  improvement_areas: string[];
  answer_rewrites: Array<Record<string, unknown>>;
  language_feedback: Array<Record<string, unknown>>;
  next_practice_steps: string[];
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  answers: InterviewSimulationAnswer[];
}
```

## Notas para PDF

- La generacion de PDF es responsabilidad del frontend.
- El backend entrega texto y objetos.
- Opciones recomendadas:
  - `html2pdf.js`
  - `jsPDF`
  - `@react-pdf/renderer`

## Resumen rapido de endpoints

### Publicos

- `POST /api/v1/auth/register-invited`
- `POST /api/v1/auth/register-company`
- `POST /api/v1/auth/login`
- `POST /api/v1/contact`
- `GET /api/v1/reviews/featured`

### Candidato

- `GET /api/v1/jobs/search`
- `GET /api/v1/jobs/{id}`
- `POST /api/v1/jobs/{id}/report`
- `POST /api/v1/jobs/{id}/apply`
- `POST /api/v1/jobs/{id}/view`
- `POST /api/v1/jobs/submit`
- `GET /api/v1/profile`
- `PUT /api/v1/profile`
- `DELETE /api/v1/profile`
- `GET /api/v1/profile/cv-text`
- `GET /api/v1/profile/wizard`
- `PUT /api/v1/profile/wizard`
- `POST /api/v1/profile/generate-cv-draft`
- `PUT /api/v1/profile/visibility`
- `GET /api/v1/profile/career/analysis`
- `POST /api/v1/profile/career/satellite-jobs`
- `POST /api/v1/profile/career/aspirations-analysis`
- `GET/POST/PATCH/DELETE /api/v1/saved-jobs`
- `POST /api/v1/saved-jobs/{id}/generate-cv`
- `GET /api/v1/saved-jobs/{id}/download/docx`
- `POST /api/v1/reviews`
- `GET /api/v1/dashboard`
- `GET /api/v1/settings`
- `PUT /api/v1/settings` _(alias de /personal)_
- `PUT /api/v1/settings/personal`
- `PUT /api/v1/settings/password`
- `PUT /api/v1/settings/notifications`
- `GET /api/v1/candidate/cv-requests`
- `PUT /api/v1/candidate/cv-requests/{id}`
- `GET /api/v1/candidate/company-jobs/{id}`
- `GET /api/v1/candidate/interview-proposals`
- `PUT /api/v1/candidate/interview-proposals/{id}`
- `PUT /api/v1/candidate/interview-proposals/{id}/outcome`
- `GET /api/v1/candidate/notifications/summary`
- `GET /api/v1/candidate/interview-simulations`
- `POST /api/v1/candidate/interview-simulations`
- `GET /api/v1/candidate/interview-simulations/{id}`
- `POST /api/v1/candidate/interview-simulations/{id}/answers`

### Empresa

- `GET /api/v1/company/dashboard`
- `GET /api/v1/company/profile`
- `PUT /api/v1/company/profile`
- `POST/GET/PUT/DELETE /api/v1/company/jobs`
- `GET /api/v1/company/jobs/{id}/candidates`
- `POST /api/v1/company/jobs/{jobId}/candidates/{candidateId}/dismiss`
- `POST /api/v1/company/jobs/{jobId}/candidates/{candidateId}/view`
- `GET /api/v1/company/jobs/{id}/pipeline`
- `PATCH /api/v1/company/jobs/{id}/candidates/{cvRequestId}/stage`
- `GET /api/v1/company/notifications/summary`
- `POST /api/v1/company/cv-requests`
- `GET /api/v1/company/cv-requests`
- `GET /api/v1/company/cv-requests/{id}/cv`
- `POST /api/v1/company/interview-proposals`
- `GET /api/v1/company/interview-proposals`
- `PUT /api/v1/company/interview-proposals/{id}`
- `PUT /api/v1/company/interview-proposals/{id}/outcome`

### Admin

- `GET/PATCH/DELETE /api/v1/admin/reviews`
- `GET/PUT/POST/DELETE /api/v1/admin/companies`
- `GET/POST/DELETE /api/v1/admin/jobs`
- `GET/PUT/POST/DELETE /api/v1/admin/company-jobs`
- `GET /api/v1/admin/cv-requests`
- `GET /api/v1/admin/interview-strikes`
- `GET/PUT/POST/DELETE /api/v1/admin/candidates`
