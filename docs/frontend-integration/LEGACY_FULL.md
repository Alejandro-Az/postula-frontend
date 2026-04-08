# Postula — Frontend Integration Guide

Guía completa de integración para el equipo de frontend.
Última actualización: 2026-03-26 (BE-E04)

---

## Contrato universal de respuesta

Todas las respuestas siguen el mismo envelope:

```json
// Éxito
{ "ok": true, "data": { ... } }

// Error
{ "ok": false, "error": { "code": "ERROR_CODE", "message": "Mensaje legible", "details": {} } }
```

---

## Autenticación

Todas las rutas protegidas requieren:
```
Authorization: Bearer {jwt_token}
```

### POST /api/v1/auth/register-invited
Registro con código de invitación.

**Body:**
```json
{
  "name": "Pablo Azuara",
  "email": "pablo@ejemplo.com",
  "password": "MiPassword123",
  "password_confirmation": "MiPassword123",
  "invitation_code": "CODIGO32CHARS"
}
```

**Respuesta 201:**
```json
{
  "ok": true,
  "data": {
    "token": "eyJ...",
    "token_type": "bearer",
    "expires_in": 3600,
    "user": { "public_id": "...", "name": "...", "email": "..." }
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `INVALID_INVITATION_CODE` | 422 | Código inválido, expirado o ya usado |
| `VALIDATION_ERROR` | 422 | Campos faltantes o inválidos |

---

### POST /api/v1/auth/login
```json
// Body
{ "email": "pablo@ejemplo.com", "password": "MiPassword123" }

// Respuesta 200
{ "ok": true, "data": { "token": "eyJ...", "token_type": "bearer", "expires_in": 3600 } }
```

---

## Roles y permisos

El sistema usa tres roles exclusivos (un usuario tiene exactamente uno):

| Rol | Quién lo recibe | Descripción |
|-----|----------------|-------------|
| `user` | Candidatos (`POST /auth/register-invited`) | Rol base. Acceso a búsqueda, wizard, vacantes guardadas, reviews. |
| `company` | Empresas (`POST /auth/register-company`) | Acceso a panel empresa, vacantes propias, matching, solicitudes de CV. |
| `admin` | Administradores (asignado manualmente) | Acceso total al panel de administración. |

### ¿Cómo detectar el rol en el frontend?

El token JWT incluye el rol. Si no lo decodificas en el cliente, usa `account_type` del objeto `user` que retornan los endpoints de registro y login:

```typescript
// account_type viene en la respuesta de /auth/register-invited, /auth/register-company y /auth/login
type AccountType = 'candidate' | 'company';

// Lógica de enrutamiento post-login
function getHomeRoute(accountType: AccountType): string {
  return accountType === 'company' ? '/dashboard/empresa' : '/dashboard';
}
```

### Lógica de acceso por rol

| Sección UI | Rol requerido | Cómo detectar |
|------------|--------------|---------------|
| Dashboard candidato | `user` | `account_type === 'candidate'` |
| Dashboard empresa | `company` | `account_type === 'company'` |
| Panel admin | `admin` | Ruta protegida — backend retorna 403 si no es admin |
| Vacantes empresa (`/company/jobs`) | `company` | 403 si candidato intenta acceder |
| Solicitudes de CV empresa | `company` | 403 si no es empresa |
| Propuestas de entrevista candidato | `user` | 403 si es empresa |

> El backend aplica la verificación en todos los casos — el frontend solo necesita ocultar las opciones de navegación irrelevantes para mejorar UX.

### Permisos del panel de administración

Los administradores tienen 29 permisos. Los 20 nuevos de Postula determinan qué secciones del panel admin están disponibles:

**Candidatos:**
| Permiso | Acción habilitada |
|---------|-----------------|
| `postula.candidates.view` | Ver listado y perfil de candidatos |
| `postula.candidates.edit` | Editar datos de candidato |
| `postula.candidates.suspend` | Suspender cuenta de candidato |
| `postula.candidates.delete` | Eliminar cuenta de candidato |

**Empresas:**
| Permiso | Acción habilitada |
|---------|-----------------|
| `postula.companies.view` | Ver listado y perfil de empresas |
| `postula.companies.edit` | Editar datos de empresa |
| `postula.companies.verify` | Marcar empresa como verificada (`is_verified: true`) |
| `postula.companies.suspend` | Suspender cuenta de empresa |
| `postula.companies.delete` | Eliminar cuenta de empresa |

**Vacantes scrapeadas:**
| Permiso | Acción habilitada |
|---------|-----------------|
| `postula.jobs.view` | Ver todas las vacantes del catálogo |
| `postula.jobs.toggle` | Activar / desactivar vacante |
| `postula.jobs.delete` | Eliminar vacante del catálogo |

**Vacantes de empresa:**
| Permiso | Acción habilitada |
|---------|-----------------|
| `postula.company_jobs.view` | Ver vacantes de cualquier empresa |
| `postula.company_jobs.edit` | Editar vacante de empresa |
| `postula.company_jobs.feature` | Destacar vacante en búsqueda |
| `postula.company_jobs.delete` | Eliminar vacante de empresa |

**Solicitudes de CV:**
| Permiso | Acción habilitada |
|---------|-----------------|
| `postula.cv_requests.view` | Ver todas las solicitudes de CV |

**Reviews:**
| Permiso | Acción habilitada |
|---------|-----------------|
| `postula.reviews.view` | Ver todas las reviews |
| `postula.reviews.feature` | Destacar review en landing (`is_featured: true`) — ya disponible vía `PATCH /admin/reviews/{id}` |
| `postula.reviews.delete` | Eliminar review |

> Los permisos del admin no cambian la forma de las respuestas API — son checkpoints de autorización en el backend. En el frontend, úsalos para mostrar u ocultar secciones del panel admin si expones el permiso en el JWT decodificado.

---

## Búsqueda de vacantes

### GET /api/v1/jobs/search
**Auth requerida.** Rate limit: 20 requests/min.

**Query params:**

| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `q` | string (3-500) | ✅ | Texto de búsqueda libre |
| `limit` | integer (1-1000) | ❌ | Resultados por página. Default: 20 |
| `location` | string (max 200) | ❌ | Filtra por ciudad o estado. Case-insensitive, coincidencia parcial. Ej: "Puebla", "CDMX" |
| `modality` | string | ❌ | `remote`, `hybrid` o `onsite`. Aplica a todas las fuentes. **Reemplaza `is_remote`**. |
| `is_remote` | boolean | ❌ | **Legado.** `true` = solo remotas. Si se envía `modality`, este parámetro se ignora. |
| `source` | string | ❌ | `computrabajo` o `company` |

**Ejemplos de uso:**
```
GET /api/v1/jobs/search?q=desarrollador+laravel&location=Puebla
GET /api/v1/jobs/search?q=cocinero&modality=onsite&location=CDMX
GET /api/v1/jobs/search?q=diseñador+UX&modality=remote&limit=10
GET /api/v1/jobs/search?q=ventas&source=computrabajo
GET /api/v1/jobs/search?q=php+developer&source=company
```

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "id": "01KM8HKV5GQHG2AR150Y74Q16N",
        "title": "Desarrollador/a PHP Senior",
        "company_name": "Blackcore",
        "company_logo_url": null,
        "location": "León, Guanajuato",
        "modality": "onsite",
        "is_remote": false,
        "seniority_level": null,
        "contract_type": null,
        "salary_range": "$ 25,000.00 (Mensual)",
        "apply_url": "https://mx.computrabajo.com/ofertas-de-trabajo/...",
        "description_excerpt": "Buscamos desarrollador PHP con experiencia en Laravel...",
        "match_score": 0.0,
        "match_type": "exact",
        "source": "computrabajo"
      }
    ],
    "links": {
      "first": "https://api.postula.mx/api/v1/jobs/search?page=1",
      "last": "https://api.postula.mx/api/v1/jobs/search?page=3",
      "prev": null,
      "next": "https://api.postula.mx/api/v1/jobs/search?page=2"
    },
    "meta": {
      "query": "desarrollador laravel",
      "limit": 20,
      "count": 20,
      "current_page": 1,
      "per_page": 20,
      "total": 45,
      "last_page": 3,
      "exact_total": 45,
      "related_total": 0,
      "fallback_applied": false,
      "location": "Puebla",
      "modality": null,
      "is_remote": null,
      "source": null
    }
  }
}
```

**Campos nuevos en esta versión:**

| Campo | Dónde | Descripción |
|-------|-------|-------------|
| `data[*].modality` | item | `remote`, `hybrid` u `onsite` |
| `data[*].match_type` | item | `exact` = coincidencia textual / `related` = semántico |
| `meta.exact_total` | meta | Cuántos resultados son coincidencia textual exacta |
| `meta.related_total` | meta | Cuántos son semánticos (fallback) |
| `meta.fallback_applied` | meta | `true` si se activó la búsqueda semántica |

**Lógica de búsqueda:**
1. Se buscan primero coincidencias textuales (todos los términos en título, descripción o skills).
2. Solo si hay menos de 5 coincidencias exactas, se activa la búsqueda semántica como complemento.
3. Los resultados exactos aparecen siempre antes que los relacionados.

**Guía de UI:**
- **NO mostrar `match_score` como porcentaje de relevancia.** El valor es 0.0 para resultados exactos.
- Si `fallback_applied = true` y `exact_total = 0`, mostrar: *"No encontramos coincidencias exactas. Mostrando resultados relacionados."*
- `description_excerpt`: máximo 200 chars sin HTML. Puede ser `null`.
- `apply_url`: abre en nueva pestaña. Puede ser `null` para vacantes de empresa.
- `salary_range`: texto libre para scrapeadas; `"{min}-{max}"` o `null` para vacantes de empresa.
- `is_remote` es **legado** — usar `modality` para lógica nueva.
- Las vacantes de empresa tienen `source: "company"`. Las destacadas (`is_featured: true`) aparecen primero dentro de su grupo.
- Cuando `source=company`, solo se retornan vacantes directas de empresa.
- Los filtros activos se reflejan en `meta` — útil para badges de "Filtrando por: Puebla · Remoto".

---

### POST /api/v1/jobs/{public_id}/report
Reporta una vacante como vencida o inválida. Auth requerida.

**Body (opcional):**
```json
{ "reason": "La vacante ya no existe en el sitio original" }
```

**Respuesta 201:**
```json
{ "ok": true, "data": { "message": "Vacancy reported successfully." } }
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `ALREADY_REPORTED` | 409 | El usuario ya reportó esta vacante |

> Al acumularse 5 reportes únicos, la vacante se marca como inactiva y desaparece de los resultados de búsqueda automáticamente.

---

### GET /api/v1/jobs/{public_id}
Detalle completo de una vacante. Incluye descripción completa, estructura generada por IA y compatibilidad con el perfil del usuario. Auth requerida.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01KM8HKV5GQHG2AR150Y74Q16N",
    "title": "Desarrollador/a PHP Senior",
    "company_name": "Blackcore",
    "company_logo_url": null,
    "location": "León, Guanajuato",
    "is_remote": false,
    "seniority_level": null,
    "contract_type": "Tiempo completo",
    "salary_range": "$ 25,000.00 (Mensual)",
    "source": "computrabajo",
    "apply_url": "https://mx.computrabajo.com/...",
    "published_at": "2026-03-01T00:00:00+00:00",
    "scraped_at": "2026-03-23T20:00:00+00:00",
    "match_score": null,
    "description_excerpt": "Buscamos desarrollador PHP con experiencia en Laravel...",
    "description": "Buscamos desarrollador PHP con experiencia en Laravel y APIs REST para unirse a nuestro equipo de backend...",
    "description_structured": {
      "descripcion_puesto": "Rol de desarrollo backend enfocado en Laravel y APIs REST...",
      "responsabilidades": [
        "Desarrollar y mantener APIs REST con Laravel",
        "Participar en revisiones de código"
      ],
      "requisitos": [
        "3+ años de experiencia con PHP y Laravel",
        "Conocimiento de MySQL y Redis"
      ],
      "beneficios": [
        "Trabajo remoto",
        "Seguro médico"
      ]
    },
    "match_with_profile": 0.8742
  }
}
```

**Notas para UI:**
- `description` contiene el texto completo de la vacante. `description_excerpt` sigue presente (primeros 200 chars) para uso en cards u otros contextos donde no se necesite el texto completo.
- `description_structured` puede ser `null` si la vacante no tiene descripción, la descripción tiene ≤200 chars, o si OpenAI falló. En ese caso muestra `description` como fallback.
- La primera vez que se pide el detalle de una vacante larga, la IA genera y cachea la estructura — peticiones posteriores son instantáneas.
- `match_with_profile`: float 0.0–1.0, similitud coseno entre el CV del usuario y esta vacante. `null` si el usuario no tiene CV cargado o si la vacante no tiene embedding. Muéstralo como porcentaje (× 100) con el mismo sistema de colores que `match_score` de la búsqueda.
- `match_score` es `null` en el detalle (no viene de una búsqueda semántica). Usar `match_with_profile` en esta vista.

**TypeScript:**
```typescript
interface JobStructuredDescription {
  descripcion_puesto: string;
  responsabilidades: string[];
  requisitos: string[];
  beneficios: string[];
}

interface JobDetail extends JobListing {
  description: string | null;
  description_excerpt: string | null;
  description_structured: JobStructuredDescription | null;
  match_with_profile: number | null;  // 0.0-1.0, calculado al momento
}
```

---

### POST /api/v1/jobs/submit
Envía una vacante al catálogo de Postula mediante URL o texto libre. GPT extrae los datos estructurados automáticamente. Auth requerida. Rate limit: **5 req/hora** por usuario.

**Body:** al menos uno de los dos campos es requerido.
```json
{
  "url": "https://mx.computrabajo.com/ofertas-de-trabajo/...",
  "raw_text": "Texto libre copiado de la página de la vacante (opcional)"
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `url` | string (URL, max 2000) | URL de la vacante. El backend la descarga con headers de browser. |
| `raw_text` | string (max 10000) | Texto pegado manualmente. Sirve de fallback si la URL falla. |

**Respuesta 201:** retorna la vacante creada con el mismo shape de `JobDetail`.

```json
{
  "ok": true,
  "data": {
    "public_id": "01KM9...",
    "title": "Senior PHP Developer",
    "company_name": "Startup XYZ",
    "source": "user_submitted",
    ...
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `VALIDATION_ERROR` | 422 | Ninguno de los dos campos presente |
| `FETCH_FAILED` | 422 | La URL no pudo descargarse y no hay `raw_text` de respaldo |
| `SUBMISSION_EMPTY` | 422 | El contenido extraído está vacío |
| `GENERATION_FAILED` | 503 | OpenAI no pudo procesar la vacante |

**Notas para UI:**
- Si el usuario pega una URL, muestra el estado "Obteniendo vacante…" mientras espera.
- Si la URL falla, permite al usuario pegar el texto manualmente como fallback (enviar ambos campos en el segundo intento).
- Las vacantes enviadas por usuarios tienen `source: "user_submitted"`. Puedes mostrar un badge diferenciador.
- Tras recibir el `201`, la vacante está disponible para guardar inmediatamente.

---

## Wizard de CV

### GET /api/v1/profile/wizard
Retorna el draft guardado del wizard para el usuario autenticado. Nunca retorna 404.

**Respuesta 200 (con draft):**
```json
{
  "ok": true,
  "data": {
    "public_id": "01KM8HKV5GQHG2AR150Y74Q16N",
    "current_step": 3,
    "completed_at": null,
    "data": { "personal": { "name": "Pablo" }, "experience": [] },
    "created_at": "2026-03-24T10:00:00+00:00",
    "updated_at": "2026-03-24T10:05:00+00:00"
  }
}
```

**Respuesta 200 (sin draft previo):**
```json
{ "ok": true, "data": null }
```

---

### PUT /api/v1/profile/wizard
Guarda o actualiza el progreso del wizard. Crea el draft si no existe, lo actualiza si ya existe. Solo puede existir **un draft por usuario**.

**Body:**
```json
{
  "current_step": 3,
  "data": {
    "personal": { "name": "Pablo", "email": "pablo@example.com" },
    "experience": [],
    "education": []
  }
}
```

**Validación:**
| Campo | Regla |
|---|---|
| `current_step` | Requerido, entero, 0–8 |
| `data` | Requerido, objeto/array |

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01KM8HKV5GQHG2AR150Y74Q16N",
    "current_step": 3,
    "completed_at": null,
    "data": { ... },
    "updated_at": "2026-03-24T10:05:00+00:00"
  }
}
```

**TypeScript:**
```typescript
interface CvWizardDraft {
  public_id: string;
  current_step: number;        // 0-8 (0 = inicio, 8 = último paso)
  completed_at: string | null; // ISO 8601, null si no completado
  data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
```

**Patrón de uso recomendado:** guardar el progreso en cada cambio de paso (`PUT` con el nuevo `current_step` y el `data` acumulado). Al completar el wizard (paso 7 enviado), marcar con `completed_at` desde el backend si corresponde, o usar el endpoint de generación de CV.

> Los drafts incompletos que no se actualicen en 7 días se eliminan automáticamente.

---

### POST /api/v1/profile/generate-cv-draft
Genera un borrador de CV profesional en texto plano a partir de los datos recopilados por el wizard. Auth requerida.

La operación es **sincrónica** — el texto generado se retorna directamente. El frontend puede mostrarlo al usuario, permitirle editarlo y guardarlo como `cv_text` en el perfil.

**Body (todos los campos son opcionales):**
```json
{
  "full_name": "Pablo Azuara",
  "professional_title": "Desarrollador PHP Senior",
  "about_me": "Profesional con experiencia en tecnología.",
  "experience": [
    {
      "company": "ACME Corp",
      "position": "Desarrollador PHP",
      "start_date": "2020-01",
      "end_date": null,
      "achievements": ["Reduje el tiempo de carga en un 40%"]
    }
  ],
  "education": [
    {
      "institution": "UNAM",
      "degree": "Ingeniería",
      "field": "Sistemas Computacionales",
      "year": 2019
    }
  ],
  "courses": [
    { "name": "AWS Solutions Architect", "institution": "Amazon", "year": 2023 }
  ],
  "technical_skills": ["PHP", "Laravel", "MySQL"],
  "soft_skills": ["Trabajo en equipo", "Comunicación efectiva"],
  "personality": {
    "strengths": ["Proactivo", "Orientado a resultados"],
    "weaknesses": ["Perfeccionista"]
  },
  "achievements": ["Lideré la migración de sistema legacy con cero downtime"],
  "licenses": ["Licencia de conducir tipo B", "Certificado SAP"],
  "languages": [
    { "language": "Inglés", "level": "Avanzado" },
    { "language": "Francés", "level": "Básico" }
  ],
  "challenges": [
    { "challenge": "Migrar sistema legacy", "solution": "Implementé microservicios" }
  ],
  "links": {
    "linkedin": "https://linkedin.com/in/usuario",
    "github": "https://github.com/usuario",
    "portfolio": "https://usuario.dev",
    "youtube": "https://youtube.com/@usuario",
    "twitter": "https://twitter.com/usuario",
    "other": "https://blog.usuario.dev"
  }
}
```

**Límites de validación:**

| Campo | Límite |
|-------|--------|
| `full_name` | max 200 chars |
| `professional_title` | max 200 chars |
| `about_me` | max 1000 chars |
| `licenses` | max 5 elementos |
| `challenges` | max 2 elementos |
| `links.*` | URL válida, max 300 chars |
| `experience.*.company/position/start_date` | Requeridos si se envía `experience` |
| `education.*.institution/degree/field` | Requeridos si se envía `education` |

> Si `about_me` viene vacío o no se envía, GPT redacta automáticamente el "Sobre mí" en 3-4 oraciones profesionales basándose en la experiencia y habilidades del candidato.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "cv_text": "Juan García\n\nSOBRE MÍ\nDesarrollador con 5 años de experiencia...\n\nEXPERIENCIA PROFESIONAL\n..."
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `GENERATION_FAILED` | 503 | OpenAI no pudo generar el CV (timeout, error del proveedor) |
| `VALIDATION_ERROR` | 422 | Campos con formato incorrecto (URL inválida, demasiadas licencias, etc.) |

**TypeScript:**
```typescript
interface ExperienceItem {
  company: string;
  position: string;
  start_date: string;          // Ej: "2020-01"
  end_date: string | null;     // null = presente
  achievements?: string[];
}

interface EducationItem {
  institution: string;
  degree: string;
  field: string;
  year?: number;
}

interface CourseItem {
  name: string;
  institution?: string;
  year?: number;
}

interface LanguageItem {
  language: string;
  level: string;               // Ej: "Avanzado", "Nativo", "Básico"
}

interface ChallengeItem {
  challenge: string;
  solution: string;
}

interface CvLinks {
  linkedin?: string;
  github?: string;
  portfolio?: string;
  youtube?: string;
  twitter?: string;
  other?: string;
}

interface GenerateCvDraftRequest {
  full_name?: string;
  professional_title?: string;
  about_me?: string;
  experience?: ExperienceItem[];
  education?: EducationItem[];
  courses?: CourseItem[];
  technical_skills?: string[];
  soft_skills?: string[];
  personality?: {
    strengths?: string[];
    weaknesses?: string[];
  };
  achievements?: string[];
  licenses?: string[];          // max 5
  languages?: LanguageItem[];
  challenges?: ChallengeItem[]; // max 2
  links?: CvLinks;
}

interface GenerateCvDraftResponse {
  cv_text: string;
}
```

**Flujo de uso recomendado:**
1. El usuario completa el wizard y guarda su progreso con `PUT /api/v1/profile/wizard`.
2. En el último paso, el frontend llama a `POST /api/v1/profile/generate-cv-draft` con los datos acumulados del wizard.
3. Mostrar el `cv_text` generado en un editor de texto enriquecido para que el usuario lo revise y ajuste.
4. Al confirmar, guardar el texto final en el perfil con `PUT /api/v1/candidate/profile` (campo `cv_text`).

---

## Perfil del candidato

### GET /api/v1/candidate/profile
Retorna el perfil del usuario autenticado. Si no existe, lo crea vacío.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01KM8HKV5GQHG2AR150Y74Q16N",
    "has_cv": true,
    "cv_word_count": 450,
    "cv_updated_at": "2026-03-21T15:00:00+00:00",
    "has_embedding": true,
    "preferences": {
      "desired_location": "Puebla",
      "desired_modality": "remote",
      "desired_salary_min": 20000,
      "desired_roles": ["Desarrollador PHP", "Backend Developer"]
    },
    "created_at": "2026-03-20T10:00:00+00:00",
    "updated_at": "2026-03-21T15:00:00+00:00"
  }
}
```

> ⚠️ `cv_text` **nunca** aparece en la respuesta. Es PII. Solo se usa internamente.

---

### PUT /api/v1/candidate/profile
Actualiza perfil y/o CV.

**Body (todos opcionales):**
```json
{
  "cv_text": "Mi nombre es Pablo Azuara, desarrollador PHP con 5 años de experiencia...",
  "preferences": {
    "desired_location": "Puebla",
    "desired_modality": "remote",
    "desired_salary_min": 20000,
    "desired_roles": ["Desarrollador PHP"]
  }
}
```

**Respuesta 200:** mismo shape que GET.

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `VALIDATION_ERROR` | 422 | `cv_text` vacío si se envía |

---

### DELETE /api/v1/profile
Solicita la eliminación de la cuenta del usuario autenticado con un período de gracia de **48 horas**. Auth requerida.

No elimina inmediatamente. El usuario tiene 48 horas para arrepentirse — si inicia sesión durante ese período, la eliminación se cancela automáticamente.

**Body:** ninguno.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "message": "Solicitud recibida. Tu cuenta será eliminada en 48 horas. Si fue un error, inicia sesión antes de ese plazo para cancelar la eliminación."
  }
}
```

**Efectos inmediatos al llamar este endpoint:**
1. `deletion_requested_at` se marca con la fecha/hora actual.
2. Todas las sesiones activas del usuario son revocadas (el JWT actual deja de ser válido).
3. Se envía un email de confirmación al correo del usuario.

**Cancelar la eliminación:**
- El usuario simplemente hace `POST /api/v1/auth/login` antes de que pasen las 48 horas.
- En el login exitoso, `deletion_requested_at` se limpia automáticamente.

**Notas para UI:**
- Después de este endpoint, el usuario queda desconectado (sesiones revocadas). Redirigir al login con el mensaje informativo.
- Mostrar confirmación antes de llamar: "¿Estás seguro? Tu cuenta y todos tus datos serán eliminados permanentemente en 48 horas."
- No es necesario mostrar un contador de cuenta regresiva, pero sí dejar claro que iniciar sesión antes de 48h cancela el proceso.

---

## Vacantes guardadas

### GET /api/v1/saved-jobs
Lista todas las vacantes guardadas del usuario.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": [
    {
      "public_id": "01KM8HKV5GQHG2AR150Y74Q16N",
      "status": "saved",
      "applied_at": null,
      "cv_generated_at": "2026-03-21T16:00:00+00:00",
      "cv_package": { ... },
      "created_at": "2026-03-21T10:00:00+00:00",
      "updated_at": "2026-03-21T16:00:00+00:00",
      "job": {
        "public_id": "...",
        "title": "Desarrollador/a PHP Senior",
        "company_name": "Blackcore",
        ...
      }
    }
  ]
}
```

**Valores válidos de `status` (enviar exactamente estos strings):**

| Valor | Etiqueta en UI | Descripción |
|---|---|---|
| `saved` | Guardado | Estado inicial al guardar la vacante |
| `applied` | Aplicado | El candidato ya envió su postulación |
| `interviewing` | Entrevista | Proceso de entrevistas en curso |
| `accepted` | Aceptado | El candidato fue seleccionado |
| `rejected` | Descartado | La empresa descartó al candidato |

---

### POST /api/v1/saved-jobs
Guarda una vacante.

```json
// Body
{ "job_listing_id": "public_id_de_la_vacante" }

// Respuesta 201
{ "ok": true, "data": { ...saved_job } }
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `ALREADY_SAVED` | 409 | La vacante ya está guardada |

---

### PATCH /api/v1/saved-jobs/{public_id}
Actualiza estado o notas de una vacante guardada.

```json
// Body
{ "status": "applied", "notes": "Apliqué por LinkedIn también" }

// Respuesta 200
{ "ok": true, "data": { ...saved_job } }
```

> Cuando `status` cambia a `"applied"` por primera vez, `applied_at` se setea automáticamente.

---

### DELETE /api/v1/saved-jobs/{public_id}
Elimina una vacante guardada. Respuesta 204 sin body.

---

### POST /api/v1/saved-jobs/{public_id}/generate-cv
Dispara la generación del paquete de CV con IA.

**Prerequisito:** el usuario debe tener `cv_text` en su perfil.

**Respuesta 202:**
```json
{ "ok": true, "data": { "message": "La generación del paquete ha comenzado." } }
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `PROFILE_INCOMPLETE` | 422 | El usuario no tiene CV cargado |

> La generación es **asíncrona**. El frontend debe hacer polling a `GET /api/v1/saved-jobs/{public_id}` hasta que `cv_package` no sea `null` y `cv_generated_at` tenga valor.

**Patrón de polling recomendado:**
```typescript
const waitForCvPackage = async (savedJobId: string): Promise<CvPackage> => {
  for (let i = 0; i < 20; i++) { // máximo ~60 segundos
    await new Promise(r => setTimeout(r, 3000)); // esperar 3s
    const { data } = await savedJobsApi.get(savedJobId);
    if (data.cv_package && data.cv_generated_at) {
      return data.cv_package;
    }
  }
  throw new Error('Timeout: el paquete tardó demasiado en generarse');
};
```

---

### GET /api/v1/saved-jobs/{public_id}/download/docx
Descarga el CV adaptado (`adapted_cv`) como archivo DOCX editable. Auth requerida.

**Prerequisito:** la vacante guardada debe tener `cv_package` generado (no null).

**Respuesta 200:** stream binario del archivo `.docx`.
```
Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document
Content-Disposition: attachment; filename="cv-senior-php-developer-2026-03-26.docx"
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `CV_NOT_GENERATED` | 422 | El `cv_package` es null (no se ha generado el CV aún) |

**Notas para UI:**
```typescript
// Ejemplo de descarga desde el frontend
const downloadDocx = async (savedJobPublicId: string) => {
  const response = await fetch(`/api/v1/saved-jobs/${savedJobPublicId}/download/docx`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw new Error('Error al descargar');
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cv-${savedJobPublicId}.docx`;
  a.click();
  URL.revokeObjectURL(url);
};
```
- El archivo está formateado con Calibri 11pt, márgenes de 2.5cm y estilos de título.
- El DOCX es editable — el candidato puede abrirlo en Word o Google Docs y personalizar antes de enviarlo.

---

## Estructura del paquete de CV (`cv_package`)

El campo `cv_package` dentro de una vacante guardada tiene esta estructura:

```typescript
interface CvPackage {
  adapted_cv: string;           // Texto plano del CV adaptado (gpt-4o)
  cover_letter: string;         // Carta de presentación (texto plano)
  why_apply: WhyApplyAnalysis;  // Análisis de compatibilidad (objeto)
  interview_questions: string;  // 10 preguntas con guías (texto plano)
  study_plan: StudyPlan;        // Plan de estudio estructurado (objeto)
}
```

---

### `why_apply` — Análisis de compatibilidad

```typescript
interface WhyApplyAnalysis {
  why_apply_paragraph: string;    // Párrafo "Por qué quiero trabajar aquí"
  match_percentage: number;       // 0-100. Ej: 78
  verdict: string;                // Evaluación general 2-3 oraciones
  strong_points: string[];        // 2-5 puntos fuertes del candidato
  areas_to_improve: string[];     // 2-5 áreas a desarrollar
  reasons_in_favor: string[];     // 2-5 razones por las que es buena opción
  points_to_investigate: string[];// 2-5 cosas a investigar antes de postular
  key_tips: {
    for_this_vacancy: string[];   // 2-5 consejos para esta vacante
    for_future_search: string[];  // 2-5 consejos para búsquedas futuras
  };
}
```

**Sugerencia de UI para `match_percentage`:**
- 85-100 → verde + "Excelente compatibilidad"
- 65-84  → amarillo + "Buena compatibilidad"
- 40-64  → naranja + "Compatibilidad moderada"
- 0-39   → rojo + "Baja compatibilidad"

---

### `study_plan` — Plan de estudio

```typescript
type ResourceType = 'documentation' | 'book' | 'course' | 'video' | 'practice' | 'podcast';

interface StudyResource {
  name: string;         // Nombre del recurso
  type: ResourceType;   // Tipo — usar para icono y color
  url: string;          // URL real. Abrir en nueva pestaña al hacer clic
}

interface StudyTopic {
  name: string;              // Nombre del tema o tecnología
  relevance: string;         // Por qué es relevante para esta vacante
  priority: number;          // 1 = más crítico. Ordenar por este campo
  resources: StudyResource[];// 1-3 recursos
}

interface StudyPlan {
  topics: StudyTopic[];      // 5-7 temas ordenados por priority
}
```

**Colores e iconos sugeridos por `type`:**

| type | Color sugerido | Icono sugerido |
|------|---------------|----------------|
| `documentation` | Azul | 📄 FileText |
| `book` | Marrón/Amber | 📚 BookOpen |
| `course` | Morado | 🎓 GraduationCap |
| `video` | Rojo | ▶️ PlayCircle |
| `practice` | Verde | 💻 Code |
| `podcast` | Naranja | 🎙️ Mic |

---

## Contacto

### POST /api/v1/contact
Envía un mensaje al equipo de Postula. **Endpoint público — no requiere autenticación.** Rate limit: **3 req/hora** por IP.

**Body:**
```json
{
  "name": "Pablo Azuara",
  "email": "pablo@ejemplo.com",
  "subject": "Pregunta sobre mi suscripción",
  "message": "Hola, tengo una duda sobre..."
}
```

| Campo | Tipo | Regla |
|-------|------|-------|
| `name` | string | Requerido, max 100 chars |
| `email` | string | Requerido, email válido |
| `subject` | string | Requerido, max 150 chars |
| `message` | string | Requerido, max 2000 chars |

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "message": "Tu mensaje fue enviado. Te respondemos en menos de 48 horas."
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `VALIDATION_ERROR` | 422 | Campos faltantes o inválidos |

---

## Reviews de usuarios

### GET /api/v1/reviews/featured
Retorna hasta 6 reviews destacados, ordenados por rating descendente. **Endpoint público — no requiere autenticación.** Rate limit: 60 req/min por IP.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": [
    {
      "public_id": "01HZ...",
      "rating": 5,
      "content": "Excelente plataforma, conseguí trabajo en 2 semanas.",
      "created_at": "2026-03-26T18:00:00.000000Z"
    }
  ]
}
```

**Notas para UI:**
- Máximo 6 elementos — no hay paginación.
- El array puede estar vacío si aún no hay reviews destacados.
- Usar en la sección de testimonios de la landing page.

---

### POST /api/v1/reviews
Crea un review de la plataforma. **Auth requerida.** Rate limit: **5 req/hora** por usuario.

**Restricción:** Solo usuarios que hayan generado al menos un paquete de CV pueden dejar review (`cv_package` no null en algún `saved_job`).

**Body:**
```json
{
  "rating": 5,
  "content": "Excelente plataforma, me ayudó a conseguir trabajo en 2 semanas."
}
```

| Campo | Tipo | Regla |
|-------|------|-------|
| `rating` | integer | Requerido, 1–5 |
| `content` | string | Requerido, max 500 chars |

**Respuesta 201:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01HZ...",
    "rating": 5,
    "content": "Excelente plataforma, me ayudó a conseguir trabajo en 2 semanas.",
    "is_featured": false,
    "created_at": "2026-03-26T18:00:00.000000Z"
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `CV_PACKAGE_REQUIRED` | 403 | El usuario no ha generado ningún paquete de CV todavía |
| `ALREADY_REVIEWED` | 409 | El usuario ya tiene un review registrado |
| `VALIDATION_ERROR` | 422 | Rating fuera de rango o content vacío/muy largo |

**Notas para UI:**
- Verificar si el usuario ya tiene review antes de mostrar el formulario — el `GET /dashboard` puede usarse como referencia si agrega un campo futuro, o consumir el error 409.
- Mostrar el formulario solo cuando el usuario tenga al menos un CV generado (`cv_package != null` en algún saved job).

---

```typescript
interface UserReview {
  public_id: string;
  rating: number;          // 1–5
  content: string;
  is_featured?: boolean;   // solo presente en respuesta de creación
  created_at: string;      // ISO 8601
}
```

---

## Dashboard

### GET /api/v1/dashboard

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "profile": {
      "has_cv": true,
      "cv_word_count": 450,
      "has_embedding": true
    },
    "saved_jobs": {
      "counts": {
        "saved": 5,
        "applied": 3,
        "interviewing": 1,
        "accepted": 0,
        "rejected": 1
      },
      "with_cv_package": 4,
      "recent": [ ...últimas 5 vacantes guardadas... ]
    },
    "platform": {
      "active_job_listings": 3632
    }
  }
}
```

---

## TypeScript — Tipos base

```typescript
interface JobListing {
  id: string;                  // public_id ULID
  title: string;
  company_name: string | null;
  company_logo_url: string | null;
  location: string | null;
  is_remote: boolean;
  seniority_level: string | null;
  contract_type: string | null;
  salary_range: string | null;
  apply_url: string | null;    // null para vacantes de empresa (source: 'company')
  description_excerpt: string | null;
  published_at: string | null; // ISO 8601
  scraped_at: string;          // ISO 8601
  match_score: number | null;  // 0.0-1.0
  is_featured: boolean;        // true en vacantes de empresa destacadas
  source: 'computrabajo' | 'getonboard' | 'user_submitted' | 'company';
}

type SavedJobStatus = 'saved' | 'applied' | 'interviewing' | 'accepted' | 'rejected';

interface SavedJob {
  public_id: string;
  status: SavedJobStatus;
  applied_at: string | null;
  cv_generated_at: string | null;
  cv_package: CvPackage | null;
  created_at: string;
  updated_at: string;
  job: JobListing;
}

interface SearchMeta {
  query: string;
  limit: number;
  count: number;
  location: string | null;
  is_remote: boolean | null;
  source: string | null;
}

interface SearchFilters {
  q: string;
  limit?: number;
  location?: string;
  is_remote?: boolean;
  source?: 'computrabajo' | 'getonboard' | 'company';
}
```

---

## Notas para PDF

La generación de PDF es **responsabilidad del frontend**. El backend entrega todo el contenido como texto/objetos. Opciones recomendadas:

- **`html2pdf.js`** — convierte HTML renderizado a PDF. Simple de integrar.
- **`jsPDF`** — genera PDFs programáticamente desde JavaScript.
- **`@react-pdf/renderer`** — si el frontend usa React, permite diseñar PDFs como componentes.

Cada sección del `cv_package` debe tener su propio botón "Descargar PDF" y "Copiar".

---

## Panel de administración — Reviews

Todos los endpoints requieren autenticación como `admin`.

### GET /api/v1/admin/reviews
Lista paginada de reviews. Requiere `postula.reviews.view`.

**Query params:**
| Param | Tipo | Descripción |
|---|---|---|
| `rating` | integer (1-5) | Filtrar por puntuación exacta |
| `is_featured` | boolean | Filtrar por estado destacado |
| `per_page` | integer (1-1000) | Registros por página (default: 15) |

**Respuesta `200`:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "public_id": "01JXYZ...",
        "rating": 5,
        "content": "Excelente plataforma.",
        "is_featured": true,
        "created_at": "2026-03-27T12:00:00Z",
        "user": {
          "public_id": "01JABC...",
          "name": "María López",
          "email": "maria@example.com"
        }
      }
    ],
    "meta": {
      "current_page": 1,
      "per_page": 15,
      "total": 42,
      "last_page": 3
    }
  }
}
```

### PATCH /api/v1/admin/reviews/{publicId}
Marca o desmarca un review como destacado. Requiere `postula.reviews.feature`.

**Body:**
```json
{ "is_featured": true }
```

**Respuesta `200`:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01JXYZ...",
    "rating": 5,
    "content": "Excelente plataforma.",
    "is_featured": true
  }
}
```

### DELETE /api/v1/admin/reviews/{publicId}
Elimina un review permanentemente. Requiere `postula.reviews.delete`.

**Respuesta `200`:**
```json
{ "ok": true, "data": { "deleted": true } }
```

**TypeScript:**
```typescript
interface AdminReviewItem {
  public_id: string;
  rating: number;
  content: string;
  is_featured: boolean;
  created_at: string;
  user: { public_id: string; name: string; email: string };
}
```

---

## Panel de administración — Empresas

Todos los endpoints requieren autenticación como `admin`.

### GET /api/v1/admin/companies
Lista paginada de empresas. Requiere `postula.companies.view`.

**Query params:** `q` (nombre empresa o email), `is_verified` (boolean), `industry` (string), `per_page`

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "id": "01HZ...",
        "name": "Acme Corp",
        "industry": "Tecnología",
        "size": "51-200",
        "website": "https://acme.com",
        "logo_url": null,
        "is_verified": true,
        "user": {
          "id": "01HZ...",
          "email": "empresa@acme.com",
          "status": "active",
          "registered_at": "2026-01-10T14:00:00Z"
        }
      }
    ],
    "meta": { "current_page": 1, "per_page": 15, "total": 8, "last_page": 1 }
  }
}
```

---

### GET /api/v1/admin/companies/{id}
Detalle completo de la empresa. Requiere `postula.companies.view`. `rfc` nunca se expone.

**Respuesta 200:** Incluye description, mission, vision, created_at, updated_at, user con suspended_at.

---

### PUT /api/v1/admin/companies/{id}
Edita datos de empresa. Requiere `postula.companies.edit`. `rfc` e `is_verified` **no se aceptan aquí**.

**Body (al menos un campo):** `name`, `logo_url`, `description`, `website`, `size`, `industry`, `mission`, `vision`

---

### POST /api/v1/admin/companies/{id}/verify
Toggle `is_verified`. Requiere `postula.companies.verify`. Sin body.

**Respuesta 200:**
```json
{ "ok": true, "data": { "id": "01HZ...", "is_verified": true } }
```

---

### POST /api/v1/admin/companies/{id}/suspend
Toggle `active ↔ suspended` del usuario empresa. Requiere `postula.companies.suspend`. Sin body.

**Respuesta 200:**
```json
{ "ok": true, "data": { "id": "01HZ...", "user_status": "suspended", "suspended_at": "2026-03-27T15:00:00Z" } }
```

---

### DELETE /api/v1/admin/companies/{id}
Elimina empresa y todos sus datos. Requiere `postula.companies.delete`. **Irreversible.**

> Cascade: propuestas de entrevista → solicitudes de CV → vacantes propias → perfil empresa → sesiones → perfil base → usuario.

---

## Panel de administración — Vacantes del catálogo

### GET /api/v1/admin/jobs
Lista paginada de vacantes scrapeadas. Requiere `postula.jobs.view`.

**Query params:** `q` (título o empresa), `source` (string), `is_active` (boolean), `per_page`

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "id": "01HZ...",
        "title": "Desarrollador PHP Senior",
        "company_name": "Blackcore",
        "source": "computrabajo",
        "location": "Ciudad de México",
        "is_remote": false,
        "is_active": true,
        "scraped_at": "2026-03-01T08:00:00Z"
      }
    ],
    "meta": { "current_page": 1, "per_page": 15, "total": 1240, "last_page": 83 }
  }
}
```

---

### GET /api/v1/admin/jobs/{id}
Detalle completo. Requiere `postula.jobs.view`. Incluye `description`, `description_structured`, `salary_range`, `contract_type`, `apply_url`.

---

### POST /api/v1/admin/jobs/{id}/toggle
Toggle `is_active`. Requiere `postula.jobs.toggle`. Sin body.

**Respuesta 200:**
```json
{ "ok": true, "data": { "id": "01HZ...", "is_active": false } }
```

---

### DELETE /api/v1/admin/jobs/{id}
Elimina la vacante del catálogo. Requiere `postula.jobs.delete`.

---

## Panel de administración — Vacantes de empresa

### GET /api/v1/admin/company-jobs
Lista paginada de vacantes publicadas por empresas. Requiere `postula.company_jobs.view`.

**Query params:** `q` (título o nombre empresa), `is_featured` (boolean), `is_active` (boolean), `per_page`

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "id": "01HZ...",
        "title": "Backend Developer",
        "company": { "id": "01HZ...", "name": "Acme Corp" },
        "location": "Remoto",
        "modality": "remote",
        "salary_min": 25000,
        "salary_max": 40000,
        "is_featured": false,
        "is_active": true,
        "created_at": "2026-03-10T12:00:00Z"
      }
    ],
    "meta": { "current_page": 1, "per_page": 15, "total": 34, "last_page": 3 }
  }
}
```

---

### GET /api/v1/admin/company-jobs/{id}
Detalle completo. Requiere `postula.company_jobs.view`. Incluye `description`, `required_hard_skills`, `required_soft_skills`, `min_compatibility`.

---

### PUT /api/v1/admin/company-jobs/{id}
Edita campos de la vacante. Requiere `postula.company_jobs.edit`. `is_featured` está excluido (usar `/feature`).

**Body (al menos un campo):** `title`, `description`, `location`, `modality`, `salary_min`, `salary_max`, `required_hard_skills`, `required_soft_skills`, `min_compatibility`, `is_active`

---

### POST /api/v1/admin/company-jobs/{id}/feature
Toggle `is_featured`. Requiere `postula.company_jobs.feature`. Sin body.

**Respuesta 200:**
```json
{ "ok": true, "data": { "id": "01HZ...", "is_featured": true } }
```

---

### DELETE /api/v1/admin/company-jobs/{id}
Elimina la vacante de empresa. Requiere `postula.company_jobs.delete`.

---

## Panel de administración — Solicitudes de CV

### GET /api/v1/admin/cv-requests
Lista paginada. Solo lectura. Requiere `postula.cv_requests.view`.

**Query params:** `status` (`pending` | `accepted` | `rejected`), `q` (nombre empresa o título vacante), `per_page`

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "id": "01HZ...",
        "status": "pending",
        "compatibility_score": 0.82,
        "candidate_response_at": null,
        "created_at": "2026-03-20T10:00:00Z",
        "company":   { "id": "01HZ...", "name": "Acme Corp" },
        "candidate": { "id": "01HZ...", "name": "Pablo Azuara", "email": "pablo@ejemplo.com" },
        "job":       { "id": "01HZ...", "title": "Backend Developer" }
      }
    ],
    "meta": { "current_page": 1, "per_page": 15, "total": 19, "last_page": 2 }
  }
}
```

> No hay endpoints de modificación en este módulo — las solicitudes las gestiona el candidato.

---

## Panel de administración — Candidatos

Todos los endpoints requieren autenticación como `admin`. Cada ruta tiene su propio permiso (ver sección "Roles y permisos").

### GET /api/v1/admin/candidates
Lista paginada de candidatos. Requiere `postula.candidates.view`.

**Query params:**
| Param | Tipo | Descripción |
|-------|------|-------------|
| `q` | string | Busca por nombre o email |
| `is_open_to_work` | boolean | Filtra por disponibilidad |
| `status` | `active` \| `suspended` | Filtra por estado de cuenta |
| `per_page` | integer | Resultados por página (max 1000, default 15) |

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "data": [
      {
        "id": "01HZ...",
        "name": "Pablo Azuara",
        "email": "pablo@ejemplo.com",
        "status": "active",
        "account_type": "candidate",
        "registered_at": "2026-01-10T14:00:00Z",
        "profile": {
          "seniority_level": "mid",
          "is_open_to_work": true,
          "has_cv": true,
          "cv_word_count": 350
        }
      }
    ],
    "meta": {
      "current_page": 1,
      "per_page": 15,
      "total": 42,
      "last_page": 3
    }
  }
}
```

> `profile` es `null` si el candidato aún no ha completado su perfil.
> `has_cv` es `true` si el candidato subió un CV; `cv_text` nunca se expone.

---

### GET /api/v1/admin/candidates/{id}
Detalle completo del candidato. Requiere `postula.candidates.view`.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "id": "01HZ...",
    "name": "Pablo Azuara",
    "email": "pablo@ejemplo.com",
    "status": "active",
    "account_type": "candidate",
    "registered_at": "2026-01-10T14:00:00Z",
    "suspended_at": null,
    "profile": {
      "seniority_level": "mid",
      "desired_title": "Desarrollador PHP",
      "desired_location": "Ciudad de México",
      "work_modality": "both",
      "is_open_to_work": true,
      "has_cv": true,
      "cv_word_count": 350,
      "cv_updated_at": "2026-02-01T09:30:00Z",
      "hard_skills": ["PHP", "Laravel", "PostgreSQL"],
      "soft_skills": ["Comunicación", "Trabajo en equipo"]
    }
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `RESOURCE_NOT_FOUND` | 404 | El id no corresponde a un candidato |

---

### PUT /api/v1/admin/candidates/{id}
Edita nombre, email o status del candidato. Requiere `postula.candidates.edit`.

**Body (al menos un campo):**
```json
{
  "name": "Pablo Azuara García",
  "email": "nuevo@email.com",
  "status": "suspended"
}
```

**Respuesta 200:** mismo shape que el detalle.

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `RESOURCE_NOT_FOUND` | 404 | El id no corresponde a un candidato |
| `VALIDATION_ERROR` | 422 | Email duplicado, status inválido, o ningún campo enviado |

---

### POST /api/v1/admin/candidates/{id}/suspend
Toggle de suspensión: `active ↔ suspended`. Requiere `postula.candidates.suspend`.

No requiere body.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "id": "01HZ...",
    "status": "suspended",
    "suspended_at": "2026-03-27T15:00:00Z"
  }
}
```

---

### DELETE /api/v1/admin/candidates/{id}
Elimina permanentemente el candidato y todos sus datos. Requiere `postula.candidates.delete`.

**Respuesta 200:**
```json
{
  "ok": true,
  "data": { "message": "Candidato eliminado permanentemente." }
}
```

> Esta acción es **irreversible**. Elimina en cascada: propuestas de entrevista, solicitudes de CV, vacantes guardadas, reviews, borrador de wizard, perfil de candidato, visibilidad, sesiones y perfil base.

**TypeScript:**
```typescript
interface AdminCandidateListItem {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'suspended';
  account_type: 'candidate';
  registered_at: string;
  profile: {
    seniority_level: string | null;
    is_open_to_work: boolean;
    has_cv: boolean;
    cv_word_count: number | null;
  } | null;
}

interface AdminCandidateDetail extends AdminCandidateListItem {
  suspended_at: string | null;
  profile: {
    seniority_level: string | null;
    desired_title: string | null;
    desired_location: string | null;
    work_modality: 'remote' | 'onsite' | 'both';
    is_open_to_work: boolean;
    has_cv: boolean;
    cv_word_count: number | null;
    cv_updated_at: string | null;
    hard_skills: string[];
    soft_skills: string[];
  } | null;
}
```

---

## Módulo Empresarial

### POST /api/v1/auth/register-company
Registro de un nuevo usuario con cuenta de empresa. **Endpoint público.** Rate limit: throttle de registro.

**Body:**
```json
{
  "name": "Pablo Azuara",
  "email": "pablo@empresa.com",
  "password": "SecurePassword123!",
  "password_confirmation": "SecurePassword123!",
  "company_name": "Acme Corp"
}
```

| Campo | Regla |
|-------|-------|
| `name` | Requerido, string, max 255 |
| `email` | Requerido, email válido, único |
| `password` | Requerido, min 12 chars, confirmado |
| `company_name` | Requerido, string, max 200 |

**Respuesta 201:**
```json
{
  "ok": true,
  "data": {
    "user": {
      "id": "01HZ...",
      "name": "Pablo Azuara",
      "email": "pablo@empresa.com",
      "account_type": "company"
    },
    "company": {
      "id": "01HZ...",
      "name": "Acme Corp",
      "is_verified": false
    },
    "access_token": "eyJ...",
    "token_type": "bearer",
    "expires_in": 3600
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `VALIDATION_ERROR` | 422 | Campos faltantes, email duplicado o contraseña inválida |

**Notas para UI:**
- `is_verified` siempre es `false` al crear. La verificación es manual por el equipo de Postula.
- Almacenar el `access_token` igual que en el registro de candidato.
- `account_type: "company"` puede usarse para ajustar la UI post-login (redirigir al dashboard de empresa).

**TypeScript:**
```typescript
interface CompanyRegisterResponse {
  user: {
    id: string;
    name: string;
    email: string;
    account_type: 'company';
  };
  company: {
    id: string;
    name: string;
    is_verified: boolean;
  };
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
}
```

---

### GET /api/v1/company/profile
Retorna el perfil completo de la empresa del usuario autenticado. **Auth requerida.**

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "id": "01HZ...",
    "name": "Acme Corp",
    "logo_url": null,
    "description": "Empresa de tecnología especializada en...",
    "website": "https://acme.com",
    "size": "51-200",
    "industry": "Tecnología",
    "mission": "Empoderar a las empresas con tecnología de punta.",
    "vision": "Ser líderes en transformación digital.",
    "is_verified": false,
    "created_at": "2026-03-26T20:00:00+00:00",
    "updated_at": "2026-03-26T20:05:00+00:00"
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | El usuario no tiene account_type='company' |

> `rfc` nunca aparece en ninguna respuesta — es dato fiscal sensible gestionado solo internamente.

---

### PUT /api/v1/company/profile
Actualización parcial del perfil de empresa. Todos los campos son opcionales. **Auth requerida.**

**Body (cualquier subconjunto es válido):**
```json
{
  "name": "Acme Corp Actualizado",
  "logo_url": "https://cdn.acme.com/logo.png",
  "description": "Descripción actualizada.",
  "website": "https://acme.com",
  "size": "51-200",
  "industry": "Tecnología",
  "mission": "Nueva misión.",
  "vision": "Nueva visión.",
  "rfc": "XAXX010101000"
}
```

| Campo | Tipo | Regla |
|-------|------|-------|
| `name` | string | max 200 |
| `logo_url` | string\|null | URL válida, max 500 |
| `description` | string\|null | max 5000 |
| `website` | string\|null | URL válida, max 300 |
| `size` | string\|null | `1-10`, `11-50`, `51-200`, `201-500`, `500+` |
| `industry` | string\|null | max 100 |
| `mission` | string\|null | max 2000 |
| `vision` | string\|null | max 2000 |
| `rfc` | string\|null | Formato RFC mexicano (12-13 chars) |

**Respuesta 200:** mismo shape que `GET /api/v1/company/profile`.

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | El usuario no tiene account_type='company' |
| `VALIDATION_ERROR` | 422 | Algún campo no cumple la validación |

> `is_verified` no se acepta desde el request — solo el admin puede modificarlo.

**TypeScript:**
```typescript
interface CompanyProfile {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  website: string | null;
  size: '1-10' | '11-50' | '51-200' | '201-500' | '500+' | null;
  industry: string | null;
  mission: string | null;
  vision: string | null;
  is_verified: boolean;
  created_at: string;   // ISO 8601
  updated_at: string;   // ISO 8601
}
```

---

### PUT /api/v1/profile/visibility
Actualiza la visibilidad del candidato para las empresas. Sincroniza `candidate_visibility` y `candidate_profiles`. **Auth requerida. Solo para candidatos.**

**Body:**
```json
{ "is_open_to_work": true }
```

| Campo | Regla |
|-------|-------|
| `is_open_to_work` | Requerido, boolean |

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "is_open_to_work": true
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | El usuario tiene account_type='company' |
| `VALIDATION_ERROR` | 422 | Campo faltante o no booleano |

**Notas para UI:**
- Mostrar como un toggle en la sección de perfil del candidato.
- El valor también está disponible en `GET /api/v1/profile` → campo `is_open_to_work`.
- Las empresas no tienen acceso a este endpoint — verificar `account_type` antes de mostrar el control.

---

## CRUD de vacantes de empresa

Los siguientes endpoints son exclusivos para cuentas con `account_type: "company"`. Todos requieren autenticación.

### POST /api/v1/company/jobs
Crea una nueva vacante. El embedding semántico se genera automáticamente de forma best-effort (la vacante se crea aunque OpenAI falle). **Rate limit: 30 req/min.**

**Body:**
```json
{
  "title": "Senior Laravel Developer",
  "description": "Buscamos un desarrollador backend con experiencia en Laravel...",
  "location": "Ciudad de México",
  "modality": "remoto",
  "salary_min": 30000,
  "salary_max": 50000,
  "required_hard_skills": ["PHP", "Laravel", "MySQL"],
  "required_soft_skills": ["Trabajo en equipo", "Comunicación efectiva"],
  "min_compatibility": 70
}
```

| Campo | Tipo | Regla |
|-------|------|-------|
| `title` | string | Requerido, max 200 |
| `description` | string | Requerido, max 10000 |
| `location` | string\|null | Opcional, max 200 |
| `modality` | string | Requerido: `remoto`, `híbrido`, `presencial` |
| `salary_min` | integer\|null | Opcional, min 0 |
| `salary_max` | integer\|null | Opcional, min 0, >= salary_min |
| `required_hard_skills` | string[] | Opcional, máx 20 elementos de max 100 chars cada uno |
| `required_soft_skills` | string[] | Opcional, máx 20 elementos de max 100 chars cada uno |
| `min_compatibility` | integer | Opcional, 0–100. Umbral de compatibilidad para el motor de matching |

**Respuesta 201:**
```json
{
  "ok": true,
  "data": {
    "id": "01HZ...",
    "title": "Senior Laravel Developer",
    "description": "Buscamos un desarrollador backend...",
    "location": "Ciudad de México",
    "modality": "remoto",
    "salary_min": 30000,
    "salary_max": 50000,
    "is_featured": false,
    "is_active": true,
    "required_hard_skills": ["PHP", "Laravel", "MySQL"],
    "required_soft_skills": ["Trabajo en equipo"],
    "min_compatibility": 70,
    "created_at": "2026-03-27T10:00:00+00:00",
    "updated_at": "2026-03-27T10:00:00+00:00"
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | El usuario no tiene account_type='company' |
| `VALIDATION_ERROR` | 422 | Campos faltantes o inválidos |

---

### GET /api/v1/company/jobs
Lista todas las vacantes de la empresa autenticada (activas e inactivas). **Auth requerida.**

**Respuesta 200:** array con el mismo shape que POST /api/v1/company/jobs.

---

### GET /api/v1/company/jobs/{id}
Detalle de una vacante propia. **Auth requerida.**

El `{id}` es el `public_id` (ULID) de la vacante. Retorna 404 si la vacante no pertenece a la empresa del usuario autenticado.

---

### PUT /api/v1/company/jobs/{id}
Actualización parcial de una vacante. Todos los campos son opcionales. **Auth requerida.**

Si `title` o `description` cambian, el embedding se regenera automáticamente (best-effort).

**Body:** mismo shape que POST, todos los campos opcionales. Adicionalmente:
- `is_active` (boolean) — para reactivar una vacante desactivada.
- `is_featured` (boolean) — para destacar/quitar destacado.

**Respuesta 200:** shape completo de la vacante actualizada.

---

### DELETE /api/v1/company/jobs/{id}
Desactiva la vacante (soft delete semántico — el registro permanece en la base de datos con `is_active: false`). **Auth requerida.**

**Respuesta 200:**
```json
{ "ok": true, "data": { "message": "Vacancy deactivated successfully." } }
```

> Para reactivar una vacante desactivada, usar `PUT /api/v1/company/jobs/{id}` con `{ "is_active": true }`.

**TypeScript:**
```typescript
interface CompanyJobListing {
  id: string;           // public_id ULID
  title: string;
  description: string;
  location: string | null;
  modality: 'remoto' | 'híbrido' | 'presencial';
  salary_min: number | null;
  salary_max: number | null;
  is_featured: boolean;
  is_active: boolean;
  required_hard_skills: string[] | null;
  required_soft_skills: string[] | null;
  min_compatibility: number | null;  // 0–100
  created_at: string;   // ISO 8601
  updated_at: string;   // ISO 8601
}
```

---

## Motor de matching con candidatos

### GET /api/v1/company/jobs/{id}/candidates
Retorna candidatos compatibles con la vacante, ordenados por similitud semántica descendente. **Auth requerida. Solo para cuentas empresa.**

La similitud se calcula mediante coseno entre el embedding de la vacante y los embeddings de perfil de los candidatos. Solo se incluyen candidatos con `is_open_to_work: true` y embedding generado.

**Query params:**
| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `limit` | integer (1–50) | 20 | Máximo de resultados |
| `min_compatibility` | integer (0–100) | valor de `min_compatibility` de la vacante | Umbral mínimo de compatibilidad (porcentaje) |

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "candidates": [
      {
        "candidate_id": "01HZ...",
        "compatibility": 0.9214,
        "hard_skills": ["PHP", "Laravel"],
        "soft_skills": ["Trabajo en equipo"],
        "seniority_level": "senior",
        "desired_title": "Desarrollador Backend",
        "work_modality": "both",
        "cv_access_status": "none"
      }
    ]
  }
}
```

**Campos de respuesta:**
| Campo | Tipo | Descripción |
|-------|------|-------------|
| `candidate_id` | string (ULID) | `public_id` de `CandidateProfile` — nunca es un ID numérico |
| `compatibility` | float (0.0–1.0) | Similitud coseno. Mostrar como porcentaje (× 100) |
| `hard_skills` | string[] | Habilidades técnicas declaradas por el candidato |
| `soft_skills` | string[] | Habilidades blandas declaradas por el candidato |
| `seniority_level` | string\|null | Ej: "junior", "mid", "senior" |
| `desired_title` | string\|null | Título de puesto que busca el candidato |
| `work_modality` | string | Modalidad de trabajo preferida (`remote`, `onsite`, o `both`) |
| `cv_access_status` | string | Estado de la solicitud de acceso al CV de este candidato para esta vacante |

**Valores de `cv_access_status`:**
| Valor | Significado |
|-------|-------------|
| `none` | No se ha enviado solicitud de acceso |
| `pending` | Solicitud enviada, pendiente de respuesta del candidato |
| `accepted` | El candidato aceptó compartir su CV |
| `rejected` | El candidato rechazó compartir su CV |

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | El usuario no tiene account_type='company' |
| `EMBEDDING_NOT_READY` | 422 | La vacante no tiene embedding generado aún (OpenAI falló al crear) |

**Notas para UI:**
- `candidate_id` es opaco — úsalo solo para referenciar al candidato en solicitudes de acceso a CV.
- Nunca se expone nombre, email, foto ni texto del CV del candidato. Esos datos son PII y requieren que el candidato acepte compartirlos.
- Mostrar `cv_access_status` como badge: "Solicitar CV" (none), "Pendiente" (pending), "CV disponible" (accepted), "Rechazado" (rejected).
- Si el embedding de la vacante no se generó (`EMBEDDING_NOT_READY`), mostrar un mensaje "El análisis de compatibilidad estará disponible en breve" y permitir reintentar en unos minutos.
- `min_compatibility` puede enviarse como query param para refinar los resultados sin modificar la vacante.

---

## Solicitudes de CV y Propuestas de Entrevista

Este módulo implementa el flujo de contacto empresa→candidato: la empresa puede solicitar acceso al CV de un candidato que aparece en los resultados de matching, el candidato acepta o rechaza, y si acepta la empresa puede proponer entrevista.

### Resumen del flujo

```
Empresa solicita CV  →  Candidato acepta/rechaza  →  Empresa propone entrevista  →  Candidato responde
```

---

### POST /api/v1/company/cv-requests
Solicita acceso al CV de un candidato para una vacante propia. **Auth requerida. Solo empresa.** Rate limit: 30/min.

**Body:**
```json
{
  "candidate_id": "01HZ...",
  "job_listing_id": "01HZ..."
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `candidate_id` | string (ULID) | `public_id` del `CandidateProfile` — obtenido de `/company/jobs/{id}/candidates` |
| `job_listing_id` | string (ULID) | `public_id` de la vacante propia (`CompanyJobListing`) |

**Respuesta 201:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01HZ...",
    "status": "pending",
    "compatibility_score": 0.8742,
    "candidate_response_at": null,
    "created_at": "2026-03-27T10:00:00+00:00",
    "job": {
      "id": "01HZ...",
      "title": "Senior Laravel Developer",
      "modality": "remoto",
      "location": "Ciudad de México"
    }
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | Usuario no es empresa |
| `NOT_FOUND` | 404 | Candidato no existe o vacante no pertenece a la empresa |
| `ALREADY_REQUESTED` | 409 | Ya existe solicitud para esta combinación candidato+vacante |

---

### GET /api/v1/company/cv-requests
Lista todas las solicitudes de CV enviadas por la empresa autenticada. **Auth requerida. Solo empresa.**

**Respuesta 200:** array con el mismo shape que POST (incluye `job` nested).

---

### GET /api/v1/company/cv-requests/{id}/cv
Descarga el CV del candidato. **Solo disponible cuando `status='accepted'`.** **Auth requerida. Solo empresa.**

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "candidate_name": "Pablo Azuara",
    "candidate_email": "pablo@ejemplo.com",
    "cv_text": "Pablo Azuara\n\nSOBRE MÍ\nDesarrollador con 5 años de experiencia..."
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | Usuario no es empresa |
| `CV_ACCESS_DENIED` | 403 | El candidato no ha aceptado la solicitud |
| `CV_NOT_AVAILABLE` | 404 | El candidato no tiene CV subido |

**Notas para UI:**
- `candidate_name` y `candidate_email` son PII — solo accesibles cuando el candidato aceptó explícitamente.
- Mostrar el nombre del candidato y su email en la vista de detalle una vez que `status='accepted'`.
- `cv_text` es texto plano — renderizarlo en un área de texto o tarjeta con formato `white-space: pre-wrap`.
- El botón "Ver CV" solo debe aparecer cuando `status='accepted'`. Para otros estados, mostrar el badge correspondiente.

---

### GET /api/v1/candidate/cv-requests
Lista todas las solicitudes de CV recibidas por el candidato autenticado. **Auth requerida. Solo candidatos.**

**Respuesta 200:**
```json
{
  "ok": true,
  "data": [
    {
      "public_id": "01HZ...",
      "status": "pending",
      "compatibility_score": 0.8742,
      "candidate_response_at": null,
      "created_at": "2026-03-27T10:00:00+00:00",
      "company": {
        "id": "01HZ...",
        "name": "Acme Corp",
        "logo_url": "https://cdn.acme.com/logo.png",
        "industry": "Tecnología"
      },
      "job": {
        "id": "01HZ...",
        "title": "Senior Laravel Developer",
        "modality": "remoto",
        "location": "Ciudad de México"
      }
    }
  ]
}
```

**Notas para UI:**
- `rfc` NUNCA aparece en esta respuesta — dato fiscal sensible.
- `compatibility_score` (0.0–1.0) indica qué tan compatible es el candidato con la vacante. Mostrar como porcentaje.
- Mostrar botones "Aceptar" / "Rechazar" solo cuando `status='pending'`.
- `candidate_response_at` indica cuándo respondió el candidato — mostrar en solicitudes ya respondidas.

---

### PUT /api/v1/candidate/cv-requests/{id}
El candidato acepta o rechaza una solicitud de acceso a su CV. **Auth requerida. Solo candidatos.**

**Body:**
```json
{ "status": "accepted" }
```

| Campo | Valores válidos |
|-------|----------------|
| `status` | `accepted` \| `rejected` |

**Respuesta 200:** mismo shape que GET con `status` y `candidate_response_at` actualizados.

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `NOT_FOUND` | 404 | La solicitud no existe o no pertenece al candidato |
| `ALREADY_RESPONDED` | 409 | El candidato ya respondió esta solicitud |

---

### GET /api/v1/candidate/company-jobs/{id}
Retorna el detalle público de una vacante empresarial por su `public_id`. Usar el `job.id` devuelto por `GET /api/v1/candidate/cv-requests` para ver la vacante completa (botón "ver vacante"). **Auth requerida. Cualquier usuario autenticado.**

**Respuesta 200:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01HZ...",
    "title": "Senior Laravel Developer",
    "description": "Buscamos un desarrollador con experiencia en...",
    "location": "Ciudad de México",
    "modality": "remoto",
    "salary_min": 50000,
    "salary_max": 80000,
    "required_hard_skills": ["PHP", "Laravel", "MySQL"],
    "required_soft_skills": ["Comunicación", "Trabajo en equipo"],
    "is_featured": false,
    "created_at": "2026-03-20T10:00:00+00:00",
    "company": {
      "id": "01HZ...",
      "name": "Acme Corp",
      "logo_url": "https://cdn.acme.com/logo.png",
      "industry": "Tecnología"
    }
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `NOT_FOUND` | 404 | Vacante no existe o no está activa |

**Notas para UI:**
- Usar `job.id` de la respuesta de `GET /api/v1/candidate/cv-requests` como `{id}` en esta llamada.
- Solo se exponen vacantes con `is_active=true`.
- `rfc` nunca aparece — es datos fiscal sensible de la empresa.

---

### POST /api/v1/company/interview-proposals
Propone una entrevista a un candidato que aceptó la solicitud de CV. **Auth requerida. Solo empresa.**

**Prerequisito:** la `CvAccessRequest` referenciada debe tener `status='accepted'`.

**Body:**
```json
{
  "cv_access_request_id": "01HZ...",
  "proposed_slots": [
    "2026-04-05T10:00:00-06:00",
    "2026-04-06T15:00:00-06:00",
    "2026-04-07T09:00:00-06:00"
  ]
}
```

| Campo | Tipo | Regla |
|-------|------|-------|
| `cv_access_request_id` | string (ULID) | Requerido — `public_id` de la `CvAccessRequest` aceptada |
| `proposed_slots` | string[] | Requerido, 1–3 timestamps ISO 8601 |

**Respuesta 201:**
```json
{
  "ok": true,
  "data": {
    "public_id": "01HZ...",
    "status": "pending",
    "proposed_slots": ["2026-04-05T10:00:00-06:00", "2026-04-06T15:00:00-06:00"],
    "candidate_slots": null,
    "confirmed_slot": null,
    "created_at": "2026-03-27T10:00:00+00:00"
  }
}
```

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `FORBIDDEN` | 403 | Usuario no es empresa |
| `NOT_FOUND` | 404 | `CvAccessRequest` no existe o no pertenece a la empresa |
| `CV_REQUEST_NOT_ACCEPTED` | 422 | La solicitud de CV no está en estado `accepted` |
| `PROPOSAL_ALREADY_EXISTS` | 409 | Ya existe una propuesta para esta solicitud de CV |

---

### GET /api/v1/company/interview-proposals
Lista todas las propuestas de entrevista enviadas por la empresa autenticada. **Auth requerida. Solo empresa.**

**Respuesta 200:** array con el mismo shape que POST.

---

### GET /api/v1/candidate/interview-proposals
Lista todas las propuestas de entrevista recibidas por el candidato autenticado. **Auth requerida. Solo candidatos.**

**Respuesta 200:**
```json
{
  "ok": true,
  "data": [
    {
      "public_id": "01HZ...",
      "status": "pending",
      "proposed_slots": ["2026-04-05T10:00:00-06:00", "2026-04-06T15:00:00-06:00"],
      "candidate_slots": null,
      "confirmed_slot": null,
      "created_at": "2026-03-27T10:00:00+00:00",
      "company": {
        "id": "01HZ...",
        "name": "Acme Corp",
        "logo_url": "https://cdn.acme.com/logo.png",
        "industry": "Tecnología"
      },
      "job": {
        "id": "01HZ...",
        "title": "Senior Laravel Developer",
        "modality": "remoto",
        "location": "Ciudad de México"
      }
    }
  ]
}
```

---

### PUT /api/v1/candidate/interview-proposals/{id}
El candidato acepta o rechaza una propuesta de entrevista. **Auth requerida. Solo candidatos.**

**Body:**
```json
{
  "status": "accepted",
  "candidate_slots": ["2026-04-05T10:00:00-06:00"]
}
```

| Campo | Tipo | Regla |
|-------|------|-------|
| `status` | string | Requerido: `accepted` \| `rejected` |
| `candidate_slots` | string[] | Opcional — disponibilidad del candidato (ISO 8601) |

**Respuesta 200:** mismo shape que GET con campos actualizados.

**Comportamiento al aceptar:**
- Si hay un solo `proposed_slot`, se confirma automáticamente como `confirmed_slot`.
- Si hay más de un `proposed_slot`, `confirmed_slot` queda `null` hasta que la empresa elija.
- `candidate_slots` se persiste si el candidato aporta su propia disponibilidad.
- La empresa recibe un email con el nombre y email del candidato (datos de contacto).

**Errores:**
| Código | HTTP | Cuándo |
|--------|------|--------|
| `NOT_FOUND` | 404 | La propuesta no existe o no pertenece al candidato |
| `ALREADY_RESPONDED` | 409 | El candidato ya respondió esta propuesta |

**Notas para UI:**
- `confirmed_slot` (ISO 8601 o `null`) — si no es null, mostrar la fecha/hora confirmada.
- `candidate_slots` — disponibilidad aportada por el candidato. Puede ser null o un array.
- Mostrar botones "Aceptar" / "Rechazar" solo cuando `status='pending'`.
- `rfc` nunca aparece en ninguna respuesta del módulo empresarial.

---

**TypeScript:**
```typescript
type CvRequestStatus = 'pending' | 'accepted' | 'rejected';
type InterviewProposalStatus = 'pending' | 'accepted' | 'rejected';

interface CvAccessRequest {
  public_id: string;
  status: CvRequestStatus;
  compatibility_score: number;        // 0.0–1.0
  candidate_response_at: string | null; // ISO 8601
  created_at: string;
  job?: {
    id: string;
    title: string;
    modality: string;
    location: string | null;
  };
  company?: {
    id: string;
    name: string;
    logo_url: string | null;
    industry: string | null;
  };
}

interface CvData {
  candidate_name: string;
  candidate_email: string;
  cv_text: string;
}

interface InterviewProposal {
  public_id: string;
  status: InterviewProposalStatus;
  proposed_slots: string[];           // ISO 8601 timestamps
  candidate_slots: string[] | null;
  confirmed_slot: string | null;      // ISO 8601, null hasta confirmar
  created_at: string;
  company?: {
    id: string;
    name: string;
    logo_url: string | null;
    industry: string | null;
  };
  job?: {
    id: string;
    title: string;
    modality: string;
    location: string | null;
  };
}
```

---

## Resumen de endpoints

| Método | Endpoint | Auth | Rate limit |
|--------|----------|------|-----------|
| POST | `/api/v1/auth/register-invited` | ❌ | — |
| POST | `/api/v1/auth/register-company` | ❌ | throttle registro |
| POST | `/api/v1/auth/login` | ❌ | — |
| POST | `/api/v1/contact` | ❌ | 3/hora por IP |
| GET | `/api/v1/jobs/search` | ✅ | 20/min |
| GET | `/api/v1/jobs/{id}` | ✅ | — |
| POST | `/api/v1/jobs/{id}/report` | ✅ | — |
| POST | `/api/v1/jobs/submit` | ✅ | 5/hora por usuario |
| GET | `/api/v1/candidate/profile` | ✅ | — |
| PUT | `/api/v1/candidate/profile` | ✅ | — |
| DELETE | `/api/v1/profile` | ✅ | — |
| PUT | `/api/v1/profile/visibility` | ✅ (solo candidatos) | — |
| GET | `/api/v1/company/profile` | ✅ (solo empresa) | — |
| PUT | `/api/v1/company/profile` | ✅ (solo empresa) | — |
| GET | `/api/v1/saved-jobs` | ✅ | — |
| POST | `/api/v1/saved-jobs` | ✅ | — |
| GET | `/api/v1/saved-jobs/{id}` | ✅ | — |
| PATCH | `/api/v1/saved-jobs/{id}` | ✅ | — |
| DELETE | `/api/v1/saved-jobs/{id}` | ✅ | — |
| POST | `/api/v1/saved-jobs/{id}/generate-cv` | ✅ | 5/min |
| GET | `/api/v1/saved-jobs/{id}/download/docx` | ✅ | — |
| GET | `/api/v1/dashboard` | ✅ | — |
| GET | `/api/v1/profile/wizard` | ✅ | — |
| PUT | `/api/v1/profile/wizard` | ✅ | — |
| POST | `/api/v1/profile/generate-cv-draft` | ✅ | — |
| GET | `/api/v1/reviews/featured` | ❌ | 60/min por IP |
| POST | `/api/v1/reviews` | ✅ | 5/hora por usuario |
| POST | `/api/v1/company/jobs` | ✅ (solo empresa) | 30/min |
| GET | `/api/v1/company/jobs` | ✅ (solo empresa) | — |
| GET | `/api/v1/company/jobs/{id}` | ✅ (solo empresa) | — |
| PUT | `/api/v1/company/jobs/{id}` | ✅ (solo empresa) | — |
| DELETE | `/api/v1/company/jobs/{id}` | ✅ (solo empresa) | — |
| GET | `/api/v1/company/jobs/{id}/candidates` | ✅ (solo empresa) | — |
| GET | `/api/v1/admin/companies` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/companies/{id}` | ✅ (admin) | throttle:admin |
| PUT | `/api/v1/admin/companies/{id}` | ✅ (admin) | throttle:admin |
| POST | `/api/v1/admin/companies/{id}/verify` | ✅ (admin) | throttle:admin |
| POST | `/api/v1/admin/companies/{id}/suspend` | ✅ (admin) | throttle:admin |
| DELETE | `/api/v1/admin/companies/{id}` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/jobs` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/jobs/{id}` | ✅ (admin) | throttle:admin |
| POST | `/api/v1/admin/jobs/{id}/toggle` | ✅ (admin) | throttle:admin |
| DELETE | `/api/v1/admin/jobs/{id}` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/company-jobs` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/company-jobs/{id}` | ✅ (admin) | throttle:admin |
| PUT | `/api/v1/admin/company-jobs/{id}` | ✅ (admin) | throttle:admin |
| POST | `/api/v1/admin/company-jobs/{id}/feature` | ✅ (admin) | throttle:admin |
| DELETE | `/api/v1/admin/company-jobs/{id}` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/cv-requests` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/reviews` | ✅ (admin) | throttle:admin |
| PATCH | `/api/v1/admin/reviews/{id}` | ✅ (admin) | throttle:admin |
| DELETE | `/api/v1/admin/reviews/{id}` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/candidates` | ✅ (admin) | throttle:admin |
| GET | `/api/v1/admin/candidates/{id}` | ✅ (admin) | throttle:admin |
| PUT | `/api/v1/admin/candidates/{id}` | ✅ (admin) | throttle:admin |
| POST | `/api/v1/admin/candidates/{id}/suspend` | ✅ (admin) | throttle:admin |
| DELETE | `/api/v1/admin/candidates/{id}` | ✅ (admin) | throttle:admin |
| POST | `/api/v1/company/cv-requests` | ✅ (solo empresa) | 30/min |
| GET | `/api/v1/company/cv-requests` | ✅ (solo empresa) | — |
| GET | `/api/v1/company/cv-requests/{id}/cv` | ✅ (solo empresa) | — |
| GET | `/api/v1/candidate/cv-requests` | ✅ (solo candidatos) | — |
| PUT | `/api/v1/candidate/cv-requests/{id}` | ✅ (solo candidatos) | — |
| GET | `/api/v1/candidate/company-jobs/{id}` | ✅ (auth requerida) | — |
| POST | `/api/v1/company/interview-proposals` | ✅ (solo empresa) | — |
| GET | `/api/v1/company/interview-proposals` | ✅ (solo empresa) | — |
| GET | `/api/v1/candidate/interview-proposals` | ✅ (solo candidatos) | — |
| PUT | `/api/v1/candidate/interview-proposals/{id}` | ✅ (solo candidatos) | — |
