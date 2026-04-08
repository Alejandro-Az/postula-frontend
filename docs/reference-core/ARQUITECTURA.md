# Arquitectura Técnica — Kaan Core Frontend (v0.2.0-alpha)

Status: reference-core

Usa este documento solo si necesitas entender la base de Kaan Core o validar límites heredados.
No empieces aquí para trabajo normal de Postula; primero usa `docs/agents/*` y el código actual.

Este documento detalla la arquitectura, estándares y flujo de datos del frontend de Kaan Core. Sirve como la **Documentación Técnica de Nivel 1** obligatoria para desarrolladores y arquitectos.

---

## 🏗️ Stack Tecnológico

El sistema está construido sobre un stack moderno y ligero, priorizando la velocidad de carga y la mantenibilidad.

- **Core**: React 18+ con Vite.
- **Styling**: Tailwind CSS (utilidades y tokens corporativos).
- **Estado**: Zustand (gestión ligera y persistente).
- **Formularios**: React Hook Form + Zod (validación tipada).
- **Internacionalización**: i18next.
- **Iconografía**: Lucide React.
- **Feedback**: Sonner (Toasts) y Skeleton loaders personalizados.

---

## 📁 Estructura de Carpetas

Seguimos una organización modular basada en responsabilidades claras:

```bash
src/
├── app/            # Configuración global, ruteo y bootstrap.
├── components/     # Librería de componentes UI, Layouts y Feedback.
├── lib/            # Núcleo lógico: API clients, Stores y Utilities.
├── locales/        # Diccionarios de traducción (ES / EN).
├── pages/          # Pantallas principales del sistema.
└── assets/         # Recursos estáticos (imágenes, logos).
```

### Capas Principales
1.  **API Client (`lib/apiClient.ts`)**: Wrapper sobre `fetch` que garantiza el cumplimiento de los contratos `{ok, data, error}` y orquesta la seguridad (401 redirection, retry-after).
2.  **Stores (`lib/store/`)**: Pequeños almacenes de estado para `auth`, `capabilities` (feature flags) y `ui`.
3.  **Guards (`app/routes/`)**: Capa de autorización que intercepta rutas basándose en estado de autenticación, permisos RBAC o capacidades activas.

---

## 🔐 Seguridad y Autorización

### 1. Flujo de Identidad
El frontend utiliza **JWT Authentication**. El token se almacena de forma persistente y se inyecta automáticamente en cada solicitud mediante el `apiClient`.

### 2. RBAC (Role Based Access Control)
La autorización no se basa en el "Nombre del Rol", sino en **Permisos Granulares** (ej. `admin.users.manage`).
- **Componente `PermissionRoute`**: Protege rutas completas.
- **Función `hasPermission`**: Oculta elementos de la UI (botones, secciones) dinámicamente.

### 3. Gating por Capacidades (Feature Flags)
El shell administrativo utiliza `CapabilityRoute` para habilitar o deshabilitar módulos completos (ej. Policy Center) basándose en la configuración del backend recibida en el `/health`.

---

## 📡 Protocolo de Comunicación (API)

Todas las respuestas del core siguen el **Envelope Universal**:

```typescript
// Contrato de Éxito
{ ok: true, data: T }

// Contrato de Error
{ 
  ok: false, 
  error: { 
    code: string, 
    message: string, 
    details: Record<string, string[]> | null 
  } 
}
```

### Invariantes de ID
Se prohíbe el uso de IDs numéricos autoincrementales en la comunicación. Todos los recursos addressables (Usuarios, Roles, Sesiones) utilizan **ULIDs** (strings) como identificadores públicos.

---

## 🧪 Convenciones de Desarrollo

### 1. Creación de Módulos
Para añadir un nuevo módulo funcional:
1. Definir los tipos y el cliente de API en `src/lib/api/`.
2. Crear la página en `src/pages/`.
3. Registrar la ruta en `src/app/router.tsx` usando las guardas adecuadas.
4. Añadir las traducciones en `src/locales/es/common.json`.

### 2. Estándares de Código
- **Idioma**: Código fuente y comentarios técnicos en **Inglés**. Documentación oficial en **Español**.
- **Tipado**: TypeScript estricto. Se prohíbe el uso de `any` injustificado.
- **Clean Code**: Componentes pequeños, hooks personalizados para lógica compleja y respeto total a los principios de `AGENTS.md`.

### 3. Testing
Cada feature nueva debe incluir:
- **Unit Tests**: Para lógica de negocio y utilidades.
- **Integration/Feature Tests**: Para componentes de página y flujos de API (usando Vitest y Testing Library).

---

## 📘 Documentación Relacionada
- [Contratos de API](CONTRACTS.md)
- [Guía de Integración Frontend](frontend-integration.md)
- [Matriz de Permisos](frontend-permission-matrix.md)
