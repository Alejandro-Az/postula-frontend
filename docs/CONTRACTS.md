# API Contracts — v0.1.0-alpha

> **Ley del Core.** Este documento define qué está congelado, qué no, y qué constituye un breaking change.
> Cualquier módulo nuevo (incluido **Módulo 4: API Keys / Service Accounts**) **debe heredar estos contratos**.

---

## 1) Principio rector

| Nivel | Qué aplica |
|---|---|
| **Contrato fuerte** (no romper) | HTTP status + `error.code` + shape mínimo |
| **Contrato débil** (puede evolucionar) | `error.message` (copy/i18n), contenido exacto de `error.details` |
| **No congelar** (expansión libre) | Campos adicionales, orden de llaves JSON, textos |

> **Ley:** cambiar `error.code` o el status HTTP de un error existente es un **breaking change**, aunque el JSON "se vea igual".

---

## 2) Envelope global

### Success
```json
{ "ok": true, "data": { } }
```

### Error
```json
{
  "ok": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Texto legible (NO congelar).",
    "details": null
  }
}
```

**Invariantes congeladas**

- `ok` siempre existe y es boolean.
- Success: existe `data` y no existe `error`.
- Error: existe `error` y no existe `data`.
- `error` siempre incluye `code`, `message`, `details`.
- `details` puede ser `null` si no aplica (pero la key siempre está presente).

---

## 3) Semántica HTTP — política canónica

El Core evita `204` para no romper el envelope universal. En su lugar se usa `200` con `data`.

| Status | Semántica |
| ------ | --------- |
| `200`  | OK |
| `201`  | Recurso creado |
| `401`  | No autenticado / identidad no confiable (token/sesión/credenciales) |
| `403`  | Autenticado pero bloqueado por regla (RBAC/estado/verificación/feature behavior) |
| `404`  | Ruta o recurso no existe |
| `422`  | Error de validación |
| `429`  | Rate limit / bloqueo por abuso |
| `500`  | Error interno no controlado |

> **Ley:** cambiar 403→401 o 404→403 es breaking change aunque el JSON sea igual.

---

## 4) Catálogo oficial de `error.code` (v0.1.0-alpha)

> Un módulo nuevo no puede inventar códigos fuera de este catálogo sin actualizar este documento + Swagger + tests.

### Validación

- `VALIDATION_ERROR` (422) — `details` = mapa `{campo: [mensajes...]}`

### Auth / JWT / Sesiones

- `AUTH_UNAUTHENTICATED` (401) — falta token / guard no autentica
- `AUTH_INVALID` (401) — credenciales incorrectas
- `AUTH_TOKEN_EXPIRED` (401) — JWT expirado
- `AUTH_TOKEN_INVALID` (401) — JWT inválido/malformado
- `AUTH_TOKEN_REVOKED` (401) — JWT revocado/blacklist
- `AUTH_SESSION_NOT_FOUND` (401) — no existe sesión DB para `jti`
- `AUTH_SESSION_EXPIRED` (401) — sesión DB expirada
- `AUTH_JWT_ERROR` (401) — error JWT general (no clasificado)

### Autorización y reglas

- `AUTH_FORBIDDEN` (403)
- `AUTH_USER_INACTIVE` (403)
- `AUTH_EMAIL_NOT_VERIFIED` (403)
- `AUTH_VERIFICATION_INVALID` (403)
- `REGISTRATION_DISABLED` (403)

### Rate limit / bloqueos

- `AUTH_TOO_MANY_ATTEMPTS` (429) — rate limit login/forgot
- `AUTH_TOO_MANY_REQUESTS` (429) — rate limit registro/resend — header recomendado: `Retry-After`
- `AUTH_ACCOUNT_LOCKED` (429) — bloqueo por intentos fallidos

### Not Found

- `NOT_FOUND` (404) — modelo/recurso no existe (Eloquent)
- `RESOURCE_NOT_FOUND` (404) — ruta no existe (incluye routing feature OFF)

### Errores internos

- `SERVER_ERROR` (500)
- `CONFIG_VERIFY_EMAIL_URL_MISSING` (500)

### Password Reset

- `AUTH_PASSWORD_RESET_INVALID` (422) — token de reset inválido o expirado

---

## 5) Política 401 vs 403

- **401** = identidad no válida/verificable (token/sesión/credenciales).
- **403** = identidad válida, pero regla bloquea (RBAC/estado/verificación/feature behavior).

Ejemplos congelados:
- Token revocado / sesión inválida → 401
- Usuario inactivo → 403
- Email no verificado → 403
- Sin permiso RBAC → 403
- Registro deshabilitado → 403

---

## 6) Gating por Feature Flags

### Routing feature flags

Aplican a flags tipo `config('kaan.features.*')`.

- **Feature OFF** → la ruta no se registra → `404 RESOURCE_NOT_FOUND`
- **Feature ON** → la ruta existe y responde normalmente (puede ser 401/403 según auth/RBAC)

**Congelado:** Feature OFF nunca devuelve 401/403/500. Solo `404 RESOURCE_NOT_FOUND`.

**Restricción intencional:** Flags deben ser estables al momento de `php artisan route:cache`. Cambios requieren limpiar cachés en deploy (`config:clear`, `route:clear`).

### Behavior flags

Ejemplo: `kaan.auth.allow_public_registration=false` → `403 REGISTRATION_DISABLED` (ruta existe pero la acción se niega).

---

## 7) Paginación estándar

```json
{
  "ok": true,
  "data": { "data": [], "links": {}, "meta": {} }
}
```

**Invariantes mínimas congeladas:**
- `data.data` existe y es array.
- `data.links` existe y es objeto.
- `data.meta` existe y es objeto.
- `data.meta.current_page`, `data.meta.per_page`, `data.meta.total` existen y son numéricos.

**No congelar:** set completo de keys en `meta`, URLs exactas en `links`.

---

## 8) Identificadores públicos

- Todo recurso expone `id` como string (ULID).
- Endpoints `show/update/delete` usan ese `id` como route key.
- IDs internos auto-increment nunca se exponen.

---

## 9) Contratos mínimos por endpoint (Core)

> "Mínimo" = campos que siempre estarán. Agregar campos es non-breaking.

| Endpoint | Mínimo garantizado |
| --- | --- |
| `POST /auth/login` (200) | `data.access_token`, `data.token_type`, `data.expires_in`, `data.user` |
| `GET /auth/me` (200) | `data.id`, `data.email` |
| `GET /admin/users` (200) | Paginación estándar |
| `POST /admin/users` (201) | `data.id`, `data.name`, `data.email`, `data.status` |
| `GET /admin/users/{id}` (200) | `data.id`, `data.name`, `data.email`, `data.status` |
| `PUT /admin/users/{id}` (200) | `data.id`, `data.name`, `data.email`, `data.status` |

---

## 10) RBAC (Spatie)

- Sin permiso → `403` + `AUTH_FORBIDDEN` (sin excepciones).
- Guard RBAC = `api` (cambiarlo es breaking change).
- Los nombres de permisos se consideran "contrato" desde que se asignan en producción.

---

## 11) Reglas para Contract Tests

### A) Contrato valida interfaz, no lógica
- Interfaz: rutas, shape mínimo, status, error.code, paginación.
- Lógica: auditoría, revocación, prune, etc. → van en feature/security tests.

### B) Congelar mínimos, permitir expansión
- ✅ `assertJsonStructure`, `assertJsonPath`
- ❌ `assertExactJson` salvo casos muy justificados

### C) Nunca congelar `error.message`
- Congelar: status + `error.code`
- No congelar: texto

### D) Matriz de flags
Los contracts de routing requieren tests ON/OFF para:
- `KAAN_FEATURE_ADMIN`
- `KAAN_FEATURE_AUDIT`
- `KAAN_FEATURE_SECURITY_CENTER`
- `KAAN_FEATURE_API_KEYS` (Módulo 4)

---

## 12) Política de versionado (breaking vs non-breaking)

### Non-breaking
- Agregar campos a respuestas existentes.
- Agregar endpoints.
- Agregar nuevos `error.code` (sin eliminar/alterar existentes).
- Agregar permisos nuevos.

### Breaking (requiere bump mayor / `/api/v2`)
- Eliminar/renombrar campos o cambiar tipos.
- Cambiar status HTTP de un error existente.
- Cambiar/eliminar un `error.code` existente.
- Cambiar semántica de endpoint sin cambiar path/version.
- Cambiar política de presencia de `details`.
- Cambiar guard RBAC.
