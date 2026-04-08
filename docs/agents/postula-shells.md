# Postula Shells Guide

Status: active

## Usalo Cuando
- La tarea toque rutas, layouts, navegación o experiencia entre candidato, empresa y admin.
- Necesites una foto rápida del mapa actual de shells sin leer todo el router.

## No Lo Uses Para
- Reglas de API, stores o contratos backend.
- Decisiones de código fino como imports, naming o tests.

## Fuente De Verdad
- `src/app/router.tsx`
- `src/layouts/AuthShell.tsx`
- `src/layouts/PublicLayout.tsx`
- `src/pages/public/*`
- `src/pages/empresa/*`

## Mapa Actual De Shells
- Landing pública: `/`
- Auth pública para invitados: `/login`, `/register`, `/register-company`
- Shell público para candidato autenticado: `/inicio`, `/buscar`, `/vacantes/:id`, `/mis-propuestas/vacantes/:id`, `/guardadas`, `/mi-perfil`, `/crear-cv`, `/mis-propuestas`
- Shell empresa: `/empresa/dashboard`, `/empresa/vacantes`, `/empresa/vacantes/nueva`, `/empresa/vacantes/:id/candidatos`, `/empresa/perfil`, `/empresa/solicitudes`, `/empresa/entrevistas`
- Shell admin: `/dashboard/*`
- Login admin: `/dashboard/login`

## Layouts Y Wrappers
- `LandingPage` vive fuera de los shells autenticados.
- `AuthShell` envuelve login y registro públicos.
- `PublicLayout` envuelve las áreas autenticadas de candidato y empresa.
- El shell admin sigue montado sobre `DashboardLayout`.

## Reglas De Navegacion
- Reutiliza guards existentes antes de crear lógica paralela.
- Los cambios de rutas deben verificarse contra `src/app/router.tsx`, no contra documentos viejos.
- Si una instrucción de otro markdown contradice el router actual, manda el código actual.

## Reglas De UI Relacionadas
- Código en inglés, copy visible en español.
- Mobile-first.
- Reutiliza variables CSS del tema de Postula.
- Mantén compatibilidad con dark mode basado en variables.

## Docs Relacionados
- `docs/agents/ui-and-i18n.md`
- `docs/agents/architecture.md`
