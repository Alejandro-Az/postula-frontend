# Company

## Registro y perfil de empresa

- `POST /api/v1/auth/register-company`
- `GET /api/v1/company/profile`
- `PUT /api/v1/company/profile`

Reglas:

- `account_type` es `company`.
- `rfc` nunca se expone.
- `is_verified` no se modifica desde frontend empresa.

## Visibilidad del candidato

- `PUT /api/v1/profile/visibility`

Solo candidatos. No debe mostrarse a empresas.

## Dashboard de empresa

### `GET /api/v1/company/dashboard`

Auth requerida (cuenta empresa).

```json
{
  "data": {
    "total_applications": 142,
    "jobs_active": 4,
    "jobs_paused": 2,
    "interviews_this_week": 3,
    "ai_offers_sent": 89,
    "direct_applications": 53,
    "ai_applications_pct": 63,
    "direct_applications_pct": 37,
    "total_hires": 7,
    "recent_active_jobs": [
      {
        "id": "01HX...",
        "title": "Frontend Developer",
        "modality": "remoto",
        "salary_min": 30000,
        "salary_max": 50000,
        "application_count": 12,
        "status": "active"
      }
    ]
  }
}
```

| Campo | Descripcion |
|---|---|
| `total_applications` | Suma de cv_access_requests de la empresa (IA + directas) |
| `jobs_active` / `jobs_paused` | Conteo de vacantes por estado |
| `interviews_this_week` | Entrevistas con `confirmed_slot` dentro de la semana actual |
| `ai_offers_sent` | Solicitudes de CV enviadas via matching IA |
| `direct_applications` | Candidatos que aplicaron directamente a una vacante |
| `ai_applications_pct` / `direct_applications_pct` | Porcentajes calculados en backend |
| `total_hires` | Candidatos marcados como contratados (`hired_at != null`) |
| `recent_active_jobs` | Ultimas 5 vacantes activas con conteo de postulaciones |

## CRUD de vacantes de empresa

- `POST /api/v1/company/jobs`
- `GET /api/v1/company/jobs`
- `GET /api/v1/company/jobs/{id}`
- `PUT /api/v1/company/jobs/{id}`
- `DELETE /api/v1/company/jobs/{id}`

Campos aceptados en `PUT`:

| Campo | Tipo | Notas |
|---|---|---|
| `title` | string | |
| `modality` | string | |
| `salary_min` / `salary_max` | integer\|null | |
| `required_hard_skills` | array\|null | |
| `required_soft_skills` | array\|null | |
| `min_compatibility` | integer | |
| `is_featured` | boolean | |
| `status` | `active\|paused\|closed` | Nuevo — reemplaza `is_active` para control de estado |

> **Nota:** `is_active` sigue presente en respuestas por compat pero el control de estado debe hacerse via `status`. Usar `status: "paused"` para pausar, `status: "active"` para reactivar, `status: "closed"` para cerrar definitivamente.

## Matching de candidatos (IA)

- `GET /api/v1/company/jobs/{id}/candidates`
- `POST /api/v1/company/jobs/{jobPublicId}/candidates/{candidateId}/dismiss`
- `POST /api/v1/company/jobs/{jobPublicId}/candidates/{candidateId}/view`

### `GET /api/v1/company/jobs/{id}/candidates`

Reglas:

- Nunca expone PII.
- Usa `cv_access_status` para controlar CTA.
- Si retorna `EMBEDDING_NOT_READY`, mostrar estado de espera y reintento.
- Filtra automaticamente candidatos con solicitudes de CV existentes **y** candidatos descartados (dismissed). El frontend no necesita filtrar manualmente.

### `POST /api/v1/company/jobs/{jobPublicId}/candidates/{candidateId}/dismiss`

Descarta un candidato del flujo Tinder para una vacante especifica. Auth requerida (cuenta empresa). Throttled.

- `candidateId` es el `public_id` del modelo `CandidateProfile`.
- Es idempotente: descartar un candidato ya descartado retorna 200.
- Una vez descartado, el candidato no volvera a aparecer en `GET /company/jobs/{id}/candidates` para esa vacante.

### `POST /api/v1/company/jobs/{jobPublicId}/candidates/{candidateId}/view`

Registra que la empresa vio el perfil del candidato (desde el matching). Llamar al montar la tarjeta del candidato, no al hacer click.

- Deduplicado: maximo 1 registro por empresa+candidato cada 30 minutos.
- `candidateId` es el `public_id` del `CandidateProfile`.
- Responde con `{ "recorded": true|false }`.
- Este contador es el que el candidato ve como "apariciones en busqueda de IA".

## Kanban de pipeline por vacante

### `GET /api/v1/company/jobs/{publicId}/pipeline`

Devuelve todos los candidatos en proceso para una vacante especifica, agrupados por etapa.

```json
{
  "data": {
    "job_id": "01HX...",
    "job_title": "Frontend Developer",
    "pipeline": {
      "new":                  [{ "cv_request_id": "...", "candidate_public_id": "...", "name": "Juan P.", "compatibility_score": 82, "source": "ai_match", "kanban_stage": "new", "applied_at": "2026-04-01T..." }],
      "cv_reviewed":          [...],
      "interview_scheduled":  [...],
      "offer_sent":           [...],
      "hired":                [{ "...", "hired_at": "2026-04-02T..." }],
      "discarded":            [...]
    }
  }
}
```

Cada candidato incluye: `cv_request_id`, `candidate_public_id`, `name`, `compatibility_score`, `source`, `kanban_stage`, `hired_at`, `applied_at`. **Sin PII adicional.**

### `PATCH /api/v1/company/jobs/{publicId}/candidates/{cvRequestPublicId}/stage`

Mueve un candidato a otra etapa del kanban.

```json
// body
{ "stage": "cv_reviewed" }
```

Valores permitidos desde frontend: `cv_reviewed`, `offer_sent`, `hired`, `discarded`.

> **NO enviar:** `new` ni `interview_scheduled` — esas etapas son automaticas (al crear el request y al confirmar entrevista respectivamente).

Si `stage = "hired"`, backend setea `hired_at = now()` automaticamente.

### Etapas del kanban

| Etapa | Origen | Descripcion |
|---|---|---|
| `new` | Automatico | Candidato recien llegado (IA o postulacion directa) |
| `cv_reviewed` | Manual empresa | La empresa reviso el CV |
| `interview_scheduled` | Automatico | Candidato acepto propuesta de entrevista |
| `offer_sent` | Manual empresa | Empresa envio oferta formal |
| `hired` | Manual empresa | Candidato contratado — setea `hired_at` |
| `discarded` | Manual empresa | No avanza en el proceso |

### `source` del candidato

| Valor | Significado |
|---|---|
| `ai_match` | Empresa encontro al candidato via motor de IA |
| `direct_apply` | Candidato se postulo directamente a la vacante |

## Notificaciones de empresa

### `GET /api/v1/company/notifications/summary`

Auth requerida (cuenta empresa). Retorna conteos de items que requieren atencion de la empresa:

```json
{
  "pending_cv_requests": 3,
  "new_cv_acceptances": 1,
  "pending_interview_responses": 2
}
```

| Campo | Descripcion |
|---|---|
| `pending_cv_requests` | Solicitudes de CV enviadas que aun no tienen respuesta del candidato |
| `new_cv_acceptances` | Solicitudes aceptadas desde la ultima vez que la empresa las consulto |
| `pending_interview_responses` | Propuestas de entrevista enviadas sin respuesta del candidato |

Usar para mostrar badges o indicadores de notificacion en el panel empresa.

## Solicitudes de CV

- `POST /api/v1/company/cv-requests`
- `GET /api/v1/company/cv-requests`
- `GET /api/v1/company/cv-requests/{id}/cv`
- `GET /api/v1/candidate/cv-requests`
- `PUT /api/v1/candidate/cv-requests/{id}`
- `GET /api/v1/candidate/company-jobs/{id}`

Reglas:

- `cv_access_request` aceptada es prerequisito para ver CV.
- Solo en estado aceptado se exponen `candidate_name`, `candidate_email` y `cv_text`.

## Entrevistas

- `POST /api/v1/company/interview-proposals`
- `GET /api/v1/company/interview-proposals`
- `GET /api/v1/candidate/interview-proposals`
- `PUT /api/v1/candidate/interview-proposals/{id}`

Reglas:

- Si solo existe un slot, `confirmed_slot` puede confirmarse automaticamente.
- UI debe tratar `candidate_slots` y `confirmed_slot` como opcionales.
- Los arrays `proposed_slots` y `candidate_slots` siempre retornan strings ISO 8601 normalizados por el backend (via Carbon). Es seguro pasarlos directamente a `new Date()`.
- El backend valida que todos los slots enviados sean fechas validas. Slots con formato invalido retornan error de validacion.

## Postulacion directa de candidato

### `POST /api/v1/jobs/{publicId}/apply`

Candidato autenticado aplica directamente a una vacante de empresa.

Requisitos:
- La vacante debe tener `status = "active"`
- El candidato debe tener CV cargado (`has_cv: true` en su perfil)
- No puede haber postulado ya a la misma vacante — error `ALREADY_APPLIED` 409

Responde con 201 y `{ "message": "Postulacion enviada exitosamente." }`.

El candidato aparecera en el pipeline de la empresa con `source: "direct_apply"` y `kanban_stage: "new"`.

### `POST /api/v1/jobs/{publicId}/view`

Candidato autenticado registra que vio una vacante de empresa. Llamar al montar el detalle de la vacante.

- Deduplicado: maximo 1 registro por usuario+vacante cada 30 minutos.
- Este contador es el que la empresa ve como "vistas de la vacante".
- Responde con `{ "recorded": true|false }`.

## Vistas e impresiones

| Quien ve | Endpoint | Que cuenta |
|---|---|---|
| Empresa ve candidato | `POST /company/jobs/{jobId}/candidates/{candidateId}/view` | Apariciones del candidato en busqueda IA |
| Candidato ve vacante | `POST /jobs/{publicId}/view` | Visualizaciones que recibe la vacante |

Ambos deben llamarse al montar la vista, no al interactuar. Son idempotentes dentro de 30 min.

## Vocabulario canonico

Estados de vacante: `active`, `paused`, `closed`.

Etapas de kanban: `new`, `cv_reviewed`, `interview_scheduled`, `offer_sent`, `hired`, `discarded`.

Source de aplicacion: `ai_match`, `direct_apply`.

Para modalidad de vacantes de empresa:

- `remoto`
- `híbrido`
- `presencial`
