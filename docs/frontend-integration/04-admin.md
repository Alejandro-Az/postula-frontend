# Admin

Todos los endpoints requieren autenticacion admin y deben renderizarse segun permisos.

## Reviews

- `GET /api/v1/admin/reviews`
- `PATCH /api/v1/admin/reviews/{publicId}`
- `DELETE /api/v1/admin/reviews/{publicId}`

## Empresas

- `GET /api/v1/admin/companies`
- `GET /api/v1/admin/companies/{id}`
- `PUT /api/v1/admin/companies/{id}`
- `POST /api/v1/admin/companies/{id}/verify`
- `POST /api/v1/admin/companies/{id}/suspend`
- `DELETE /api/v1/admin/companies/{id}`

## Vacantes del catalogo

- `GET /api/v1/admin/jobs`
- `GET /api/v1/admin/jobs/{id}`
- `POST /api/v1/admin/jobs/{id}/toggle`
- `DELETE /api/v1/admin/jobs/{id}`

## Vacantes de empresa

- `GET /api/v1/admin/company-jobs`
- `GET /api/v1/admin/company-jobs/{id}`
- `PUT /api/v1/admin/company-jobs/{id}`
- `POST /api/v1/admin/company-jobs/{id}/feature`
- `DELETE /api/v1/admin/company-jobs/{id}`

## Solicitudes de CV

- `GET /api/v1/admin/cv-requests`

## Candidatos

- `GET /api/v1/admin/candidates`
- `GET /api/v1/admin/candidates/{id}`
- `PUT /api/v1/admin/candidates/{id}`
- `POST /api/v1/admin/candidates/{id}/suspend`
- `DELETE /api/v1/admin/candidates/{id}`

## Regla de frontend admin

- No hardcodear acceso solo por rol.
- Usar permisos para mostrar o esconder modulos.
- Asumir paginacion estandar en todos los listados.
