# Jobs And Candidate

## Busqueda de vacantes

### `GET /api/v1/jobs/search`

Auth requerida. Rate limit: 20/min.

Query params:

| Param | Tipo | Notas |
|---|---|---|
| `q` | string | Requerido, 3-500 |
| `page` | integer | Paginacion estandar |
| `per_page` | integer | Recomendado |
| `limit` | integer | Alias legado de `per_page` |
| `location` | string | Coincidencia parcial |
| `modality` | `remote\|hybrid\|onsite` | Nuevo filtro preferido |
| `is_remote` | boolean | Legado; se ignora si llega `modality` |
| `source` | string | `computrabajo` o `company` |

Campos importantes de respuesta:

- `data[*].modality`
- `data[*].match_type` = `exact` o `related`
- `data[*].description_summary`
- `meta.query_normalized`
- `meta.exact_total`
- `meta.related_total`
- `meta.fallback_applied`

La busqueda normaliza mayusculas/minusculas, espacios repetidos y acentos comunes para que `Desarrollador backend`, `desarrollador backend` y busquedas como `disenador` contra `Diseñador` sean consistentes. No es fuzzy search completo: typos fuertes como `desarollador` vs `desarrollador` quedan fuera de v1.

### `description_summary`

Presente solo en vacantes scrapeadas (`source != 'company'`). Contiene una narrativa de 2-4 oraciones en español (`descripcion_puesto`) generada por IA a partir del campo `description_structured`. Puede ser `null` si el resumen aun no se ha generado. No implica llamadas adicionales a la API en tiempo de busqueda.

Reglas de UI:

- Mostrar `description_summary` como vista previa de la vacante cuando este disponible.
- Si `description_summary` es `null`, usar fallback a `description` o no mostrar preview.
- No mostrar `match_score` como porcentaje de relevancia.
- Si `fallback_applied=true` y `exact_total=0`, mostrar:
  `No encontramos coincidencias exactas. Mostrando resultados relacionados.`
- Usar `links.prev` y `links.next` para paginacion.
- Mostrar `modality`, no `is_remote`, en UI nueva.

## Vacantes

- `POST /api/v1/jobs/{public_id}/report`
- `GET /api/v1/jobs/{public_id}`
- `POST /api/v1/jobs/submit`

### `POST /api/v1/jobs/submit` - agregar vacante manual

Auth requerida. Rate limit: 5/hora por usuario.

Este endpoint ya no scrapea la URL ni extrae todos los datos con IA. El frontend debe enviar un formulario estructurado; el backend verifica la URL, parafrasea unicamente la descripcion con IA, publica la vacante en el catalogo y la guarda automaticamente para el candidato.

Request:

```json
{
  "url": "https://empresa.com/vacante",
  "title": "Backend Laravel Developer",
  "company_name": "Acme Corp",
  "modality": "remote",
  "location": "Guadalajara, Jalisco",
  "salary_min": 25000,
  "salary_max": 40000,
  "description": "Descripcion escrita por el usuario"
}
```

Reglas:

- `url` debe ser publica `http/https`; se rechazan localhost, IPs privadas/reservadas y dominios locales.
- `salary_min` y `salary_max` son opcionales; el backend los guarda como `salary_range` de texto.
- `description` original no se persiste; se guarda la version parafraseada.
- `apply_url` siempre apunta a la URL original/normalizada para mandar trafico a la vacante fuente.

Response `201` si se crea vacante nueva; `200` si la URL ya existia activa y solo se reutiliza/asegura el guardado:

```json
{
  "ok": true,
  "data": {
    "job": {
      "id": "01J...",
      "title": "Backend Laravel Developer",
      "company_name": "Acme Corp",
      "modality": "remote",
      "salary_range": "$25,000 - $40,000",
      "source": "user_submitted",
      "apply_url": "https://empresa.com/vacante"
    },
    "saved_job": {
      "id": "01J...",
      "status": "saved"
    }
  }
}
```

Errores relevantes:

| Code | Status | Causa |
|---|---:|---|
| `VALIDATION_ERROR` | 422 | Campos incompletos o invalidos |
| `URL_NOT_ALLOWED` | 422 | URL bloqueada por seguridad o moderacion |
| `URL_UNREACHABLE` | 422 | No se pudo verificar la URL |
| `GENERATION_FAILED` | 503 | Fallo al parafrasear la descripcion |

### `POST /api/v1/jobs/{public_id}/report`

Reporta una vacante como invalida o vencida. Un usuario solo puede reportar la misma vacante una vez.

Al llegar a 5 reportes unicos, el backend marca `is_active=false`; la vacante deja de aparecer en busqueda, pero no se borra fisicamente de la BD.

### `GET /api/v1/jobs/{public_id}` — detalle de vacante

Este endpoint soporta dos tipos de vacante. El campo `job_type` en la respuesta indica de cual se trata.

Comportamiento de 404: se retorna solo si el `publicId` no existe en ninguna de las dos fuentes (`job_listings` ni `company_job_listings`).

#### `job_type: "scraped"` — vacante scrapeada

Shape identico al anterior mas el campo `job_type`. Campos relevantes:

| Campo | Tipo | Notas |
|---|---|---|
| `job_type` | `"scraped"` | Siempre presente |
| `description` | string | Texto completo de la vacante |
| `description_structured` | object\|null | Generado por OpenAI. Usar `description` como fallback |
| `match_with_profile` | float (0-1)\|null | Compatibilidad con perfil del candidato |

`has_applied` **no esta presente** en vacantes scrapeadas. Estas vacantes no tienen flujo de postulacion dentro de la plataforma.

#### `job_type: "company"` — vacante nativa de empresa

Shape de `CompanyJobListingResource` con campos adicionales:

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string (ULID) | |
| `title` | string | |
| `description` | string | |
| `location` | string | |
| `modality` | `remote\|hybrid\|onsite` | |
| `salary_min` | int\|null | |
| `salary_max` | int\|null | |
| `is_featured` | boolean | |
| `is_active` | boolean | |
| `status` | string | `active`, etc. |
| `required_hard_skills` | string[] | |
| `required_soft_skills` | string[] | |
| `min_compatibility` | float\|null | |
| `application_count` | int | |
| `view_count` | int\|null | |
| `created_at` | ISO 8601 | |
| `updated_at` | ISO 8601 | |
| `job_type` | `"company"` | Siempre presente |
| `has_applied` | boolean | Ver nota abajo |
| `description_structured` | object\|null | |
| `match_with_profile` | float\|null | |

##### Campo `has_applied`

- Solo presente en `job_type: "company"`.
- `true` si el usuario autenticado ya tiene un `CvAccessRequest` para esa vacante; `false` si no se ha postulado.
- El frontend debe usar este campo al cargar la pantalla de detalle para deshabilitar el boton "Postularse" de forma inmediata, sin esperar interaccion del usuario.
- Es la primera linea de defensa en UI. El backend retorna `409 ALREADY_APPLIED` en `POST /api/v1/jobs/{publicId}/apply` como segunda linea de defensa.

#### Ejemplo de respuesta `job_type: "company"`

```json
{
  "ok": true,
  "data": {
    "id": "01JQXYZ...",
    "title": "Backend Developer",
    "description": "...",
    "location": "CDMX",
    "modality": "remote",
    "salary_min": 30000,
    "salary_max": 50000,
    "is_featured": false,
    "is_active": true,
    "status": "active",
    "required_hard_skills": ["PHP", "Laravel"],
    "required_soft_skills": ["Comunicacion"],
    "min_compatibility": null,
    "application_count": 0,
    "view_count": null,
    "created_at": "2026-04-06T00:00:00+00:00",
    "updated_at": "2026-04-06T00:00:00+00:00",
    "job_type": "company",
    "has_applied": false,
    "description_structured": null,
    "match_with_profile": null
  }
}
```

#### Notas generales del endpoint

- `description_structured` puede ser `null` en ambos tipos. Usar `description` como fallback.
- `match_with_profile` es la senal util para mostrar compatibilidad en detalle.
- `user_submitted` identifica vacantes enviadas manualmente por usuario (solo en `scraped`).

## Wizard de CV

- `GET /api/v1/profile/wizard`
- `PUT /api/v1/profile/wizard`
- `POST /api/v1/profile/generate-cv-draft`

Flujo recomendado:

1. Guardar draft al avanzar pasos.
2. Generar borrador de CV al final.
3. Revisar en editor.
4. Guardar en perfil candidato.

### Shape del payload para `generate-cv-draft`

`POST /api/v1/profile/generate-cv-draft` acepta el shape viejo y uno enriquecido.

Campos globales nuevos y opcionales:

```json
{
  "years_of_experience": 4,
  "target_role": "Desarrollador Backend",
  "target_industry": "Tecnologia"
}
```

Estos campos ayudan a que la IA redacte un CV mas creible y mejor orientado al puesto objetivo. No reemplazan al resto del payload.

### Shape de experiencia

En experiencia laboral, backend sigue sin recibir un campo separado `responsibilities`.
El payload minimo compatible por empleo sigue siendo:

```json
{
  "company": "ACME Corp",
  "position": "Backend Developer",
  "start_date": "2022",
  "end_date": "2024",
  "achievements": [
    "Responsabilidad o logro 1",
    "Responsabilidad o logro 2"
  ]
}
```

Reglas:

- `experience` acepta hasta 6 entradas.
- `experience[].achievements` debe ser un array de strings.
- Cada string individual dentro de `experience[].achievements[]` acepta hasta `2000` caracteres.
- Si frontend separa visualmente "responsabilidades" y "logros clave", ambas deben mapearse a ese mismo array `achievements`.

El payload enriquecido por empleo ahora tambien puede incluir:

```json
{
  "company": "ACME Corp",
  "position": "Analista de operaciones",
  "start_date": "2022",
  "end_date": "2024",
  "context_or_area": "Atencion a clientes y soporte operativo",
  "main_responsibility": "Seguimiento de incidencias y coordinacion de casos",
  "tools_or_methods_used": ["CRM", "Excel", "llamadas"],
  "what_you_improved_or_delivered": "Mejor control del seguimiento de casos",
  "challenge_faced": "Volumen alto de solicitudes",
  "result_or_impact": "Continuidad en la atencion y mejor trazabilidad",
  "achievements": [
    "Documente y di seguimiento a incidencias prioritarias."
  ]
}
```

Reglas adicionales:

- Todos los campos nuevos son opcionales.
- `tools_or_methods_used` debe ser `string[]`, no texto libre unico.
- Los nuevos campos no sustituyen `achievements`; complementan el contexto.
- El backend usa estos campos para mejorar la redaccion del CV, pero sigue aceptando payloads viejos sin romper compatibilidad.
- `POST /api/v1/profile/generate-cv-draft` no guarda el draft del wizard. Solo devuelve `cv_text` y derivados. Frontend no debe rehidratar el wizard desde `cv_text`.
- La unica fuente de verdad para restaurar el wizard sigue siendo `GET /api/v1/profile/wizard`.

## Perfil del candidato

- `GET /api/v1/profile`
- `PUT /api/v1/profile`
- `DELETE /api/v1/profile`

Reglas:

- `cv_text` nunca aparece en respuesta.
- La eliminacion de cuenta tiene gracia de 48 horas.

### Campos del perfil

| Campo | Tipo | Notas |
|---|---|---|
| `id` | string (ULID) | Identificador publico |
| `desired_title` | string\|null | |
| `desired_location` | string\|null | |
| `work_modality` | `remote\|onsite\|both\|null` | Preferencia de modalidad |
| `years_of_experience` | int\|null | Reemplaza `seniority_level` (eliminado) |
| `availability` | `immediate\|not_looking\|from_date\|null` | Disponibilidad del candidato |
| `available_from` | string `YYYY-MM-DD`\|null | Solo relevante cuando `availability = from_date` |
| `is_open_to_work` | boolean | Se sincroniza automaticamente: si `availability = not_looking`, pasa a `false` |
| `has_cv` | boolean | |
| `cv_word_count` | int\|null | |
| `cv_updated_at` | ISO 8601\|null | |
| `satellite_jobs` | string[] | Puestos alternativos generados por IA. Array vacio si no se han generado. Persiste en BD — leer de aqui al recargar, no regenerar |
| `has_satellite_jobs` | boolean | Atajo para saber si el array tiene contenido |
| `preferred_positions` | string[] | Hasta 3 puestos preferidos por el usuario. Persistidos en BD |

### Campos enviables en `PUT /api/v1/profile`

| Campo | Tipo | Notas |
|---|---|---|
| `years_of_experience` | int 0-60\|null | |
| `availability` | `immediate\|not_looking\|from_date\|null` | |
| `available_from` | date\|null | Requerido si `availability = from_date` |
| `work_modality` | `remote\|onsite\|both\|null` | |
| `desired_title` | string max:200\|null | |
| `desired_location` | string max:200\|null | |
| `preferred_positions` | string[]\|null | Max 3 items |
| `cv_text` | string max:50000\|null | Dispara regeneracion de embedding |

> **Nota:** `seniority_level` ya no se acepta. Enviar ese campo no tiene efecto.

## Simulador de entrevistas IA

Beta privada: no consume creditos ni pagos todavia. Es una seccion independiente de vacantes guardadas y CV.

Endpoints:

- `GET /api/v1/candidate/interview-simulations`
- `POST /api/v1/candidate/interview-simulations`
- `GET /api/v1/candidate/interview-simulations/{id}`
- `POST /api/v1/candidate/interview-simulations/{id}/answers`
- `POST /api/v1/candidate/interview-simulations/{id}/transcribe-answer`

### Crear entrevista

```json
{
  "language_mode": "es",
  "replace": false
}
```

`language_mode`: `es`, `en`, `mixed`.

Reglas:

- Hay un solo intento vigente por modo.
- Si ya existe un intento del mismo modo y `replace=false`, backend responde `409 INTERVIEW_SIMULATION_EXISTS`.
- Si `replace=true`, se reemplazan respuestas y diagnostico anterior de ese modo.
- `mixed` genera 8 preguntas en espanol y 7 en ingles.

### Responder

```json
{
  "answer": "Mi respuesta..."
}
```

La API avanza una pregunta por request. Al responder la pregunta 15, backend genera el diagnostico con IA y marca la simulacion como `completed`.

### Transcribir audio

Este endpoint es una capa previa para UX con microfono. No guarda el audio, no guarda `answer_text` y no avanza la entrevista.

Request `multipart/form-data`:

```txt
audio: File
```

MIME permitidos:

- `audio/webm`
- `video/webm`
- `audio/mpeg`
- `audio/mp4`
- `video/mp4`
- `audio/wav`
- `audio/x-wav`
- `audio/ogg`
- `application/ogg`
- `audio/x-m4a`
- `audio/aac`

Tamano maximo: 10 MB.

Nota para navegadores: `MediaRecorder` en Chrome, Edge y Brave puede producir `video/webm` o `audio/webm;codecs=opus` aunque la grabacion sea solo de audio. Backend normaliza esos MIME y tambien acepta `application/octet-stream` solo cuando el archivo tiene extension de audio conocida o la firma binaria corresponde a un contenedor de audio soportado. No hace falta transcodificar con Web Audio API para v1.

Si el navegador envia el archivo con nombre generico como `blob`, backend deriva un nombre seguro con extension (`answer.webm`, `answer.ogg`, etc.) antes de enviarlo a OpenAI. Aun asi, frontend debe preferir mandar un `File` con nombre estable para reducir ambiguedad.

Response:

```json
{
  "ok": true,
  "data": {
    "transcript": "Texto transcrito de la respuesta.",
    "language": "es"
  }
}
```

Flujo recomendado en frontend:

1. Grabar audio.
2. Envolver el `Blob` en un `File` con nombre y tipo estables, por ejemplo `answer.webm`.
3. Enviar a `transcribe-answer`.
4. Poner `data.transcript` en el textarea.
5. Permitir edicion manual.
6. Enviar el texto final a `/answers`.

Ejemplo:

```ts
const type = blob.type || 'audio/webm'
const file = new File([blob], 'answer.webm', { type })
const formData = new FormData()
formData.append('audio', file)
// No configurar Content-Type manualmente; el navegador debe agregar el boundary multipart.
await api.post(`/candidate/interview-simulations/${simulationId}/transcribe-answer`, formData)
```

Campos relevantes de respuesta:

- `language_mode`: `es`, `en`, `mixed`
- `status`: `in_progress`, `completed`
- `current_question_index`
- `total_questions`
- `current_question`
- `answers`
- `overall_score`
- `category_scores`
- `feedback_summary`
- `strengths`
- `improvement_areas`
- `answer_rewrites`
- `language_feedback`
- `next_practice_steps`

Errores relevantes:

| Code | Status | Causa |
|---|---:|---|
| `INTERVIEW_SIMULATION_EXISTS` | 409 | Ya existe intento vigente para ese modo |
| `INTERVIEW_SIMULATION_COMPLETED` | 409 | La simulacion ya fue completada |
| `INTERVIEW_SIMULATION_NOT_FOUND` | 404 | Simulacion o pregunta actual no encontrada |
| `VALIDATION_ERROR` | 422 | Payload invalido |
| `GENERATION_FAILED` | 503 | Fallo al generar diagnostico |
| `TRANSCRIPTION_FAILED` | 503 | Fallo al transcribir audio |

### Comportamiento de `availability = not_looking`

Cuando el candidato guarda `availability: "not_looking"`, el backend automaticamente:
- Fuerza `is_open_to_work = false` en el perfil
- Actualiza `candidate_visibility` para que la empresa no lo vea

No es necesario llamar a `PUT /api/v1/profile/visibility` por separado.

## Configuracion de cuenta

- `GET /api/v1/settings`
- `PUT /api/v1/settings` o `PUT /api/v1/settings/personal`
- `PUT /api/v1/settings/password`
- `PUT /api/v1/settings/notifications`

### `GET /api/v1/settings`

Devuelve la configuracion personal del usuario autenticado:

```json
{
  "data": {
    "name": "Juan Perez",
    "email": "juan@ejemplo.com",
    "phone": "+52 55 1234 5678",
    "account_type": "candidate",
    "notification_channel": "email"
  }
}
```

### `PUT /api/v1/settings` o `PUT /api/v1/settings/personal`

Actualiza datos personales. Todos los campos son opcionales (partial update):

| Campo | Tipo | Notas |
|---|---|---|
| `name` | string max:200 | |
| `email` | email | Si cambia, `email_verified_at` se resetea — pedir reverificacion |
| `phone` | string max:20\|null | |

Devuelve el mismo schema que `GET /api/v1/settings`.

### `PUT /api/v1/settings/password`

| Campo | Tipo |
|---|---|
| `current_password` | string (requerido) |
| `password` | string min:12 (requerido) |
| `password_confirmation` | string (requerido) |

Error especifico: `WRONG_CURRENT_PASSWORD` (422) si la contrasena actual no coincide.

### `PUT /api/v1/settings/notifications`

| Campo | Valores |
|---|---|
| `notification_channel` | `email` \| `in_app` \| `both` |

### `GET /api/v1/auth/me`

Ahora incluye dos campos adicionales:

```json
{
  "data": {
    "id": "...",
    "name": "...",
    "email": "...",
    "username": "...",
    "account_type": "candidate",
    "phone": "+52 55 1234 5678",
    "roles": [...],
    "permissions": [...]
  }
}
```

## Vacantes guardadas

- `GET /api/v1/saved-jobs`
- `POST /api/v1/saved-jobs`
- `PATCH /api/v1/saved-jobs/{public_id}`
- `DELETE /api/v1/saved-jobs/{public_id}`
- `POST /api/v1/saved-jobs/{public_id}/generate-cv`
- `GET /api/v1/saved-jobs/{public_id}/download/docx`

Reglas:

- `ALREADY_SAVED` retorna 409.
- `PROFILE_INCOMPLETE` si falta CV antes de generar paquete.
- `CV_NOT_GENERATED` si se intenta descargar DOCX antes de tener `cv_package`.

## `cv_package`

Campos principales:

- `adapted_cv`
- `cover_letter`
- `why_apply`
- `interview_questions`
- `study_plan`

## Entrevistas — formato de fechas de slots

Los arrays `proposed_slots` y `candidate_slots` en propuestas de entrevista siempre retornan strings ISO 8601 normalizados por el backend (via Carbon). Es seguro pasarlos directamente a `new Date()` en el frontend.

El backend tambien valida que todos los slots enviados sean fechas validas. Enviar un slot con formato invalido retornara error de validacion.

## Notificaciones de candidato

### `GET /api/v1/candidate/notifications/summary`

Auth requerida: candidato autenticado. Retorna conteos derivados del estado real:

```json
{
  "pending_cv_requests": 1,
  "pending_interview_proposals": 1,
  "pending_interview_outcomes": 1
}
```

| Campo | Descripcion |
|---|---|
| `pending_cv_requests` | Solicitudes de CV pendientes de aceptar o rechazar |
| `pending_interview_proposals` | Propuestas de entrevista pendientes de responder con disponibilidad |
| `pending_interview_outcomes` | Entrevistas confirmadas pendientes de marcar como realizadas o no contactadas |

### `PUT /api/v1/candidate/interview-proposals/{publicId}/outcome`

Registra el cierre de una entrevista confirmada desde el lado candidato. Solo aplica cuando `status = "confirmed"` y `confirmed_slot` no es null.

**Request body:**
```json
{ "outcome": "company_no_show" }
```

| Valor | Efecto |
|---|---|
| `completed` | Marca que la entrevista si ocurrio y resta un strike efectivo a la empresa si existia |
| `company_no_show` | Suma un strike a la empresa para revision administrativa posterior |

Repetir el mismo outcome es idempotente. Intentar cambiarlo despues retorna `409 OUTCOME_ALREADY_RECORDED`.

## Contacto, reviews y dashboard

- `POST /api/v1/contact`
- `GET /api/v1/reviews/featured`
- `POST /api/v1/reviews`
- `GET /api/v1/dashboard`

Notas:

- `contact` es publico.
- `reviews/featured` es publico.
- Crear review requiere al menos un `cv_package`.
