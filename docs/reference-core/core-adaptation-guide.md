# Guía de Adaptación del Core

Status: reference-core

Usa este documento solo si vas a adaptar Kaan Core a otro proyecto o necesitas entender decisiones de reutilización del core.
No lo uses para implementar features normales de Postula.

Esta guía explica cómo reutilizar el frontend de Kaan Core en diferentes proyectos sin comprometer la arquitectura original.

## Objetivo

Partir de un core estable y adaptar el branding, los permisos y los módulos de negocio con el mínimo riesgo posible.

## Qué es Reutilizable Hoy

- Flujos de autenticación y gestión de sesiones.
- Patrones de guardas de rutas y permisos (`ProtectedRoute`, `PermissionRoute`, `CapabilityRoute`).
- Shell administrativo (`DashboardLayout`, `Sidebar`, componentes de UI compartidos).
- Módulos core:
  - Usuarios
  - Roles
  - Logs de Auditoría
  - Seguridad
  - Centro de Políticas
- Componentes de feedback compartidos y patrones de cliente de API.

## Qué Debería Mantenerse en el Core

- Estrategia de guardas de rutas.
- Manejo del sobre (envelope) de la API (`ok`, `data`, `error`, `retryAfter`, `etag`).
- Límites de los stores (`authStore`, `capabilitiesStore`, `uiStore`).
- Disciplina en la matriz de permisos y capacidades.

## Qué Personalizar por Proyecto

- Identidad visual:
  - Logo
  - Colores de marca
  - Textos y etiquetas (Copy)
- Convenciones de nombres de roles y permisos iniciales (seeds).
- Módulos de dominio específicos para cada negocio.
- Páginas públicas fuera del shell administrativo.

## Secuencia Recomendada de Adaptación

1. Configurar el entorno (`VITE_API_URL`) para apuntar a su backend.
2. Validar la base:
   - `npm run lint`
   - `npx tsc -b`
3. Confirmar el comportamiento de la matriz de acceso con `docs/active/frontend-permission-matrix.md`.
4. Ejecutar la lista de verificación de regresión manual antes de los cambios de dominio.
5. Añadir módulos de negocio en PRs aisladas (un módulo por PR).

## Reglas de Protección para la Reutilización

- No elimine las guardas core para "acelerar" la implementación.
- No ignore las comprobaciones de permisos en la UI o en las rutas.
- Mantenga las comprobaciones de capacidades basadas en tiempo de ejecución (`/health`) en lugar de flags de compilación.
- Evite refactorizaciones amplias mientras añade el primer módulo de negocio.

## Definición de "Hecho" (Done) para un Nuevo Proyecto usando este Core

- Las rutas core funcionan sin cambios.
- Matriz de permisos y capacidades documentada para el nuevo proyecto.
- Lista de verificación de regresión ejecutada.
- Verificaciones de Lint y TypeScript aprobadas.
