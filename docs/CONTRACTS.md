# Contratos de API — v0.1.0-alpha

> **Ley del Core.** Este documento define qué está congelado, qué no, y qué constituye un cambio de ruptura (breaking change).
> Cualquier módulo nuevo (incluido **Módulo 4: API Keys / Service Accounts**) **debe heredar estos contratos**.

---

## 1) Principio Rector

| Nivel | Qué Aplica |
|---|---|
| **Contrato fuerte** (No romper) | Status HTTP + `error.code` + forma mínima (shape) |
| **Contrato débil** (Puede evolucionar) | `error.message` (copy/i18n), contenido exacto de `error.details` |
| **No congelar** (Expansión libre) | Campos adicionales, orden de llaves JSON, textos |

> **Ley:** Cambiar el `error.code` o el status HTTP de un error existente es un **cambio de ruptura**, aunque el JSON "se vea igual".

---

## 2) Sobre Global (Envelope)

### Éxito (Success)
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

**Invariantes Congeladas**

- `ok` siempre existe y es booleano.
- Éxito: existe `data` y no existe `error`.
- Error: existe `error` y no existe `data`.
- `error` siempre incluye `code`, `message`, `details`.
- `details` puede ser `null` si no aplica (pero la clave siempre está presente).

---

## 3) Semántica HTTP — Política Canónica

El Core evita el status `204` para no romper el sobre universal. En su lugar se usa `200` con `data`.

| Status | Semántica |
| ------ | --------- |
| `200`  | OK |
| `201`  | Recurso creado |
| `401`  | No autenticado / identidad no confiable (token/sesión/credenciales) |
| `403`  | Autenticado pero bloqueado por regla (RBAC/estado/verificación/comportamiento de feature) |
| `404`  | Ruta o recurso no existe |
| `422`  | Error de validación |
| `429`  | Límite de tasa (Rate limit) / bloqueo por abuso |
| `500`  | Error interno no controlado |

> **Ley:** Cambiar 403→401 o 404→403 es un cambio de ruptura aunque el JSON sea igual.

---

## 4) Catálogo Oficial de `error.code` (v0.1.0-alpha)

> Un módulo nuevo no puede inventar códigos fuera de este catálogo sin actualizar este documento + Swagger + tests.

### Validación

- `VALIDATION_ERROR` (422) — `details` = mapa `{campo: [mensajes...]}`

### Auth / JWT / Sesiones

- `AUTH_UNAUTHENTICATED` (401) — falta token / guarda no autentica
- `AUTH_INVALID` (401) — credenciales incorrectas
- `AUTH_TOKEN_EXPIRED` (401) — JWT expirado
- `AUTH_TOKEN_INVALID` (401) — JWT inválido/malformado
- `AUTH_TOKEN_REVOKED` (401) — JWT revocado/blacklist
- `AUTH_SESSION_NOT_FOUND` (401) — no existe sesión DB para `jti`
- `AUTH_SESSION_EXPIRED` (401) — sesión DB expirada
- `AUTH_JWT_ERROR` (401) — error JWT general (no clasificado)

### Autorización y Reglas

- `AUTH_FORBIDDEN` (403)
- `AUTH_USER_INACTIVE` (403)
- `AUTH_EMAIL_NOT_VERIFIED` (403)
- `AUTH_VERIFICATION_INVALID` (403)
- `REGISTRATION_DISABLED` (403)

### Límite de Tasa (Rate limit) / Bloqueos

- `AUTH_TOO_MANY_ATTEMPTS` (429) — límite de tasa login/olvido
- `AUTH_TOO_MANY_REQUESTS` (429) — límite de tasa registro/reenvío — cabecera recomendada: `Retry-After`
- `AUTH_ACCOUNT_LOCKED` (429) — bloqueo por intentos fallidos

### No Encontrado (Not Found)

- `NOT_FOUND` (404) — modelo/recurso no existe (Eloquent)
- `RESOURCE_NOT_FOUND` (404) — ruta no existe (incluye característica de ruteo apagada)

### Errores Internos

- `SERVER_ERROR` (500)
- `CONFIG_VERIFY_EMAIL_URL_MISSING` (500)

### Restablecimiento de Contraseña (Password Reset)

- `AUTH_PASSWORD_RESET_INVALID` (422) — token de restablecimiento inválido o expirado

---

## 5) Política 401 vs 403

- **401** = Identidad no válida/verificable (token/sesión/credenciales).
- **403** = Identidad válida, pero una regla bloquea (RBAC/estado/verificación/comportamiento de feature).

Ejemplos congelados:
- Token revocado / sesión inválida → 401
- Usuario inactivo → 403
- Email no verificado → 403
- Sin permiso RBAC → 403
- Registro deshabilitado → 403

---

## 6) Gating por Feature Flags

### Flags de ruteo (Routing feature flags)

Aplican a flags tipo `config('kaan.features.*')`.

- **Característica APAGADA (OFF)** → la ruta no se registra → `404 RESOURCE_NOT_FOUND`
- **Característica ENCENDIDA (ON)** → la ruta existe y responde normalmente (puede ser 401/403 según auth/RBAC)

**Congelado:** Característica APAGADA nunca devuelve 401/403/500. Solo `404 RESOURCE_NOT_FOUND`.

**Restricción intencional:** Las flags deben ser estables al momento de `php artisan route:cache`. Los cambios requieren limpiar cachés en el despliegue (`config:clear`, `route:clear`).

### Flags de comportamiento (Behavior flags)

Ejemplo: `kaan.auth.allow_public_registration=false` → `403 REGISTRATION_DISABLED` (la ruta existe pero la acción se niega).

---

## 7) Paginación Estándar

```json
{
  "ok": true,
  "data": { "data": [], "links": {}, "meta": {} }
}
```

**Invariantes mínimas congeladas:**
- `data.data` existe y es un array.
- `data.links` existe y es un objeto.
- `data.meta` existe y es un objeto.
- `data.meta.current_page`, `data.meta.per_page`, `data.meta.total` existen y son numéricos.

**No congelar:** conjunto completo de claves en `meta`, URLs exactas en `links`.

---

## 8) Identificadores Públicos

- Todo recurso expone `id` como cadena (ULID).
- Los endpoints `show/update/delete` usan ese `id` como clave de ruta.
- Los IDs internos autoincrementables nunca se exponen.

---

## 9) Contratos Mínimos por Endpoint (Core)

> "Mínimo" = campos que siempre estarán. Agregar campos no es un cambio de ruptura.

| Endpoint | Mínimo Garantizado |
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
- Guarda RBAC = `api` (cambiarlo es un cambio de ruptura).
- Los nombres de permisos se consideran "contrato" desde que se asignan en producción.

---

## 11) Reglas para Pruebas de Contrato (Contract Tests)

### A) El contrato valida la interfaz, no la lógica
- Interfaz: rutas, forma mínima (shape), status, error.code, paginación.
- Lógica: auditoría, revocación, limpieza (prune), etc. → van en pruebas de feature/seguridad.

### B) Congelar mínimos, permitir expansión
- ✅ `assertJsonStructure`, `assertJsonPath`
- ❌ `assertExactJson` salvo casos muy justificados

### C) Nunca congelar `error.message`
- Congelar: status + `error.code`
- No congelar: texto

### D) Matriz de flags
Los contratos de ruteo requieren pruebas ON/OFF para:
- `KAAN_FEATURE_ADMIN`
- `KAAN_FEATURE_AUDIT`
- `KAAN_FEATURE_SECURITY_CENTER`
- `KAAN_FEATURE_API_KEYS` (Módulo 4)

---

## 12) Política de Versionado (Breaking vs Non-breaking)

### Sin ruptura (Non-breaking)
- Agregar campos a respuestas existentes.
- Agregar endpoints.
- Agregar nuevos `error.code` (sin eliminar/alterar los existentes).
- Agregar permisos nuevos.

### Con ruptura (Breaking) — Requiere incremento de versión mayor / `/api/v2`
- Eliminar/renombrar campos o cambiar tipos.
- Cambiar status HTTP de un error existente.
- Cambiar/eliminar un `error.code` existente.
- Cambiar semántica de un endpoint sin cambiar ruta/versión.
- Cambiar política de presencia de `details`.
- Cambiar guarda RBAC.
