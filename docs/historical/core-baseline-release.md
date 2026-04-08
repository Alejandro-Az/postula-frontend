# Lanzamiento del Baseline del Core (v0.1.0-alpha.1)

Status: historical

Usa este documento solo para contexto histórico del baseline del core.
No lo uses para decidir implementación actual en Postula.

Versión: `v0.1.0-alpha.1`  
Fecha: 2026-03-10

## Alcance Incluido

- Flujos de autenticación y onboarding.
- Perfil de autoservicio y gestión de sesiones.
- Módulos administrativos:
  - Usuarios
  - Roles
  - Logs de Auditoría
  - Seguridad
- Bootstrap de capacidades en tiempo de ejecución desde `/health`.
- Ruta y página del Centro de Políticas con flujo de actualización seguro:
  - Renderizado agrupado
  - Renderizado de campos tipados
  - Comportamiento de solo lectura vs. gestión
  - UX de manejo de conflictos con `If-Match`
- Documentación de QA:
  - Lista de verificación de regresión
  - Matriz de permisos/capacidades
  - Aprobación alpha (Sign-off)

## Alcance Excluido

- Módulos de dominio específicos de negocio.
- Experiencias públicas de marketing/blog/ecommerce.
- Suites de pruebas automatizadas a gran escala (iteración futura).
- Reescrituras a nivel de arquitectura.

## Verificaciones Requeridas Antes del Etiquetado

- `npm run lint`
- `npx tsc -b`
- Pase de la lista de verificación de regresión manual.
- Matriz de permisos validada contra el comportamiento actual del router/sidebar.

## Nota sobre Riesgos Conocidos

Algunos entornos Windows pueden fallar en `npm run build` con `spawn EPERM` en Vite/esbuild.  
Trate esto como algo específico del entorno y valide la compilación en CI o en una máquina limpia.

## Decisión de Lanzamiento

Este baseline es adecuado como un punto de partida reutilizable para nuevos proyectos que necesiten un core administrativo con RBAC, observabilidad y gating de capacidades en tiempo de ejecución.
