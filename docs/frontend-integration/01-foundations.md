# Foundations

## Contrato universal de respuesta

Todas las respuestas siguen el mismo envelope:

```json
{ "ok": true, "data": { ... } }
```

```json
{
  "ok": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Mensaje legible",
    "details": {}
  }
}
```

Reglas:

- `error.details` debe asumirse siempre presente en errores.
- `VALIDATION_ERROR` retorna `details` como mapa por campo.
- Para contrato fuerte y codigos oficiales, usar `docs/CONTRACTS.md`.

## Autenticacion

Todas las rutas protegidas requieren:

```txt
Authorization: Bearer {jwt_token}
```

Endpoints base usados por frontend:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register-invited`
- `POST /api/v1/auth/register-company`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/refresh`

## Roles y acceso

Roles exclusivos:

| Rol | Quien | Uso |
|---|---|---|
| `user` | Candidato | Busqueda, wizard, guardados, reviews |
| `company` | Empresa | Panel empresa, vacantes propias, matching |
| `admin` | Administrador | Panel de administracion |

Deteccion recomendada en frontend:

- Preferir `account_type` del usuario devuelto por login/registro.
- Para UI admin, usar permisos si estan disponibles.

## Reglas de UI por rol

- Candidato: dashboard candidato, wizard, perfil, vacantes guardadas.
- Empresa: dashboard empresa, CRUD de vacantes, matching, solicitudes CV.
- Admin: panel admin modular.

El backend siempre valida; el frontend solo mejora UX ocultando opciones irrelevantes.

## Errores que frontend debe manejar siempre

| Code | HTTP | Accion |
|---|---|---|
| `AUTH_UNAUTHENTICATED` | 401 | Limpiar token y redirigir a login |
| `AUTH_TOKEN_EXPIRED` | 401 | Intentar refresh |
| `AUTH_FORBIDDEN` | 403 | Mostrar sin permisos |
| `AUTH_USER_INACTIVE` | 403 | Mostrar cuenta suspendida |
| `AUTH_EMAIL_NOT_VERIFIED` | 403 | Redirigir a verificacion |
| `VALIDATION_ERROR` | 422 | Mapear a formulario |
| `RATE_LIMIT_EXCEEDED` | 429 | Leer `Retry-After` y mostrar countdown |
| `NOT_FOUND` | 404 | Mostrar no encontrado |
| `RESOURCE_NOT_FOUND` | 404 | Tratar como feature o ruta no disponible |

## Paginacion estandar

Todos los listados paginados deben asumirse asi:

```json
{
  "ok": true,
  "data": {
    "data": [],
    "links": {
      "first": null,
      "last": null,
      "prev": null,
      "next": null
    },
    "meta": {
      "current_page": 1,
      "per_page": 15,
      "total": 0,
      "last_page": 1
    }
  }
}
```
