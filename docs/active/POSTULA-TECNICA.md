# Documentación Técnica — Postula Frontend

Status: active-engineering

Usa este documento cuando necesites contexto amplio de arquitectura, módulos y decisiones técnicas del producto.
No lo uses para tareas pequeñas si `AGENTS.md`, `CLAUDE.md` o `docs/agents/*` ya resuelven la duda.

> Guía completa para desarrolladores que se incorporan o continúan el proyecto.
> Audiencia: ingenieros de software, tech leads, arquitectos.
> Léer también: `CLAUDE.md` (índice operativo), `docs/agents/postula-shells.md` (mapa actual de shells), `docs/active/FRONTEND_INTEGRATION.md` (contratos de API).

---

## 1. Visión general del sistema

Postula Frontend es una SPA (Single Page Application) construida sobre **Kaan Core Frontend** — una base administrativa reutilizable de Kaan Forge Solutions. El producto agrega un **shell público** de búsqueda de empleo encima del núcleo administrativo existente.

### Arquitectura de dos shells

```
┌─────────────────────────────────────────────────────────────┐
│                        ROUTER RAÍZ                          │
├────────────────────────┬────────────────────────────────────┤
│   SHELL PÚBLICO        │        SHELL ADMIN                 │
│   /login               │        /dashboard/*                │
│   /register            │                                    │
│   /inicio              │  Kaan Core — Panel de              │
│   /buscar              │  administración (usuarios,         │
│   /vacantes/:id        │  roles, permisos, auditoría,       │
│   /guardadas           │  service accounts, policies)       │
│   /mi-perfil           │                                    │
│                        │                                    │
│  Layout: PublicLayout  │  Layout: DashboardLayout           │
│  Tema: Azul / Jade     │  Tema: Negro / Dorado              │
│  Fuente: Outfit        │  Fuente: Outfit                    │
└────────────────────────┴────────────────────────────────────┘
```

**Regla fundamental:** El núcleo de Kaan Core es **inmutable**. Solo se extiende. Nunca modificar archivos en `src/pages/` (salvo `public/`), `src/components/layout/`, `src/lib/store/`, `src/lib/hooks/` del core, ni `src/app/routes/`.

---

## 2. Stack tecnológico

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| UI Framework | React | 19 | Con `use`, `Suspense`, transitions |
| Build tool | Vite | 7 | ESM nativo, HMR rápido |
| Lenguaje | TypeScript | Estricto | `noImplicitAny`, `strictNullChecks` |
| Estilos | Tailwind CSS | 4 | Utilidades + variables CSS custom |
| Estado global | Zustand | — | `authStore`, `capabilitiesStore`, `uiStore` |
| Formularios | React Hook Form + Zod | — | Validación tipada en el cliente |
| Routing | React Router | 7 | `lazy()` + `Suspense` por defecto |
| Fetch wrapper | `apiClient.ts` | — | JWT auto-attach, retry logic, envelope |
| i18n | i18next | — | ES / EN, namespace `common` |
| Tablas | TanStack Table | — | Solo en shell admin |
| Animaciones | Framer Motion | — | Transiciones de página y elementos |
| Toasts | Sonner | — | Notificaciones no bloqueantes |
| Íconos | Lucide React | — | SVG components tree-shakeable |
| Markdown | react-markdown + remark-gfm | — | Render del paquete de CV |
| Testing | Vitest + Testing Library | — | Unit + feature tests |

---

## 3. Estructura de carpetas

```
src/
├── app/
│   ├── router.tsx              ← Router principal, aquí se agregan rutas
│   └── routes/                 ← Guards de autorización (NO modificar)
│       ├── GuestRoute.tsx      ← Redirige a /inicio si ya está autenticado
│       ├── ProtectedRoute.tsx  ← Redirige a /login si no está autenticado
│       ├── PermissionRoute.tsx ← Redirige si no tiene permiso RBAC
│       └── CapabilityRoute.tsx ← Redirige si el feature flag está off
│
├── components/
│   ├── feedback/               ← AppBootScreen, InlineAlert, skeletons...
│   ├── jobs/                   ← Componentes del shell público
│   │   ├── JobCard.tsx         ← Tarjeta de resultado de búsqueda
│   │   ├── MatchScore.tsx      ← Badge de relevancia (0–100%)
│   │   ├── StatusBadge.tsx     ← Badge de estado de vacante guardada
│   │   └── CvPackagePanel.tsx  ← Tabs del paquete de CV generado
│   ├── layout/                 ← Sidebar, Topbar admin (NO modificar)
│   └── ui/                     ← Button, Input, Modal, Badge, Select...
│
├── layouts/
│   └── PublicLayout.tsx        ← Layout del shell público con nav + dark mode
│
├── lib/
│   ├── api/
│   │   ├── apiClient.ts        ← Fetch wrapper base (NO modificar)
│   │   ├── types.ts            ← Tipos de dominio Postula
│   │   ├── jobsApi.ts          ← GET /jobs/search
│   │   ├── savedJobsApi.ts     ← CRUD /saved-jobs + generate-cv
│   │   ├── candidateProfileApi.ts ← GET/PUT /candidate/profile
│   │   └── postulaApi.ts       ← GET /dashboard (datos del inicio)
│   ├── hooks/
│   │   ├── useCvGeneration.ts  ← Hook de polling para generación de CV
│   │   └── useJobSearch.ts     ← Hook de búsqueda con debounce
│   ├── store/
│   │   ├── authStore.ts        ← JWT token, user, expiresAt
│   │   ├── capabilitiesStore.ts← Feature flags del backend
│   │   └── uiStore.ts          ← Estado global de UI
│   └── utils.ts                ← formatCompanyName y otras utilidades
│
├── locales/
│   ├── es/common.json          ← Traducciones en español
│   └── en/common.json          ← Traducciones en inglés
│
└── pages/
    ├── public/                 ← Páginas del shell público
    │   ├── LoginPublicPage.tsx
    │   ├── RegisterInvitedPage.tsx
    │   ├── InicioPage.tsx      ← Dashboard del candidato
    │   ├── SearchPage.tsx      ← Búsqueda semántica
    │   ├── JobDetailPage.tsx   ← Detalle + paquete de CV
    │   ├── SavedJobsPage.tsx   ← Kanban de vacantes guardadas
    │   └── CandidateProfilePage.tsx
    └── [admin pages]/          ← Kaan Core (NO modificar)
```

---

## 4. Flujo de autenticación

```
Usuario abre app
      │
      ▼
useAuthBootstrap.ts
      │
      ├─ ¿Token en localStorage?
      │         │
      │    SÍ → refresh silencioso → store.setToken()
      │    NO → store.clear()
      │
      ▼
Router evalúa guards
      │
      ├─ Ruta pública (/login, /register) + autenticado → /inicio
      ├─ Ruta protegida + no autenticado → /login
      └─ Ruta /dashboard/* + no admin → /inicio
```

El `apiClient` inyecta automáticamente el `Authorization: Bearer {token}` en cada request. Si recibe 401, limpia el store y redirige al login correspondiente.

---

## 5. Capa API — convenciones

### Envelope universal
Toda respuesta del backend sigue exactamente:
```typescript
// Éxito
{ ok: true, data: T, error: null, retryAfter: null }

// Error
{ ok: false, data: null, error: { code: string, message: string, details: Record<string, string[]> | null }, retryAfter: number | null }
```

El `apiClient` normaliza esto. Los componentes solo ven `result.ok`, `result.data` y `result.error`.

### Patrón de un cliente API
```typescript
// src/lib/api/exampleApi.ts
import { apiClient } from './apiClient'
import type { ApiResult } from '@/lib/types/api'

export interface ExampleResource { id: string; name: string }

export async function getExample(id: string): Promise<ApiResult<ExampleResource>> {
  return apiClient.get<ExampleResource>(`/example/${id}`)
}

export async function createExample(body: { name: string }): Promise<ApiResult<ExampleResource>> {
  return apiClient.post<ExampleResource>('/example', body)
}
```

### IDs siempre ULIDs
Los IDs son strings ULID de 26 caracteres. Nunca números. Ejemplo: `01KM8HKV5GQHG2AR150Y74Q16N`.

---

## 6. Flujo de generación de CV — detalle técnico

Es el flujo más crítico y complejo del sistema. Involucra un endpoint asíncrono:

```
Usuario → "Generar paquete"
      │
      ▼
POST /saved-jobs/:id/generate-cv
      │ Responde 202 inmediatamente
      │ (el backend encola el trabajo en la IA)
      │
      ▼
useCvGeneration.ts inicia polling:
setInterval(cada 5 segundos) → GET /saved-jobs/:id
      │
      ├─ cv_generated_at === null → seguir polling (máx. 20 intentos = 100 s)
      ├─ cv_generated_at !== null → detener polling, llamar onDone(updatedJob)
      └─ > 20 intentos → error TIMEOUT
      │
      ▼
onDone actualiza estado local → CvPackagePanel aparece
```

**Estados del hook `useCvGeneration`:**

| Estado | Descripción | UI mostrada |
|---|---|---|
| `idle` | Sin actividad | Botón "Generar paquete con IA" |
| `generating` | Polling activo | `CvGenerationScreen` con pasos animados |
| `done` | CV listo | `CvPackagePanel` con las 5 tabs |
| `error` | Timeout o error de API | Mensaje de error con botón reintentar |

**Error especial `PROFILE_INCOMPLETE`:** El backend devuelve este código cuando el candidato no tiene CV subido. El frontend muestra un aviso con link directo a `/mi-perfil`.

---

## 7. Sistema de diseño — shell público

### Variables CSS
Todas las variables del shell están bajo el selector `.public-shell` en `src/index.css`. El tema oscuro se aplica agregando la clase `.dark` al mismo elemento.

```
.public-shell              ← Light mode (default)
.public-shell.dark         ← Dark mode

Variables principales:
--postula-blue             ← Acento primario (azul)
--postula-jade             ← Acento secundario (verde jade)
--postula-bg               ← Fondo de la página
--postula-bg-card          ← Fondo de tarjetas
--postula-text             ← Texto principal
--postula-muted            ← Texto secundario
--postula-border           ← Bordes
--postula-error-*          ← Variantes de error
--postula-warn-*           ← Variantes de advertencia
```

La preferencia de tema se persiste en `localStorage` bajo la clave `postula-theme` con valores `'light'` o `'dark'`.

### Clases utilitarias del shell
```css
.public-btn-primary   ← Botón azul con sombra y hover
.public-input         ← Input con border y focus ring del shell
.cv-markdown          ← Contenedor de contenido markdown del paquete de CV
```

### Colores por estado de vacante
```
saved:        fondo gris claro  / texto gris oscuro
applied:      fondo jade claro  / texto jade oscuro
interviewing: fondo azul claro  / texto azul oscuro
offered:      fondo jade claro  / texto jade oscuro
accepted:     fondo jade claro  / texto jade oscuro
rejected:     fondo rojo claro  / texto rojo oscuro
```

---

## 8. i18n — convenciones

- Namespace único: `common` (archivo `src/locales/{lang}/common.json`)
- Todas las keys de Postula bajo el prefijo `postula.*`
- Siempre agregar en **ambos** archivos (`es` y `en`) al mismo tiempo
- El hook `useTranslation('common')` es el estándar

### Estructura de keys del shell público
```
postula.
├── inicio.*           ← InicioPage
├── search.*           ← SearchPage
├── jobDetail.*        ← JobDetailPage
├── savedJobs.*        ← SavedJobsPage
├── profile.*          ← CandidateProfilePage
├── cvPackage.*        ← CvPackagePanel
├── matchScore.*       ← MatchScore component
├── status.*           ← Etiquetas de SavedJobStatus
└── errors.*           ← Mensajes de error genéricos
```

---

## 9. Estado global — Zustand stores

### `authStore`
```typescript
{
  token: string | null       // JWT Bearer token
  user: { id, name, email } | null
  expiresAt: number | null   // timestamp Unix

  setAuth(token, user, expiresAt): void
  clearAuth(): void
}
```

### `capabilitiesStore`
Feature flags del backend (respuesta del `/health`). Usado en el shell admin. No relevante para el shell público en el MVP.

### `uiStore`
Estado de UI global (sidebar open/closed, loading global). Raramente necesario en el shell público.

---

## 10. Testing — estándares

### Stack de testing
- **Vitest** como runner
- **@testing-library/react** para render de componentes
- **jsdom** como entorno
- `vi.mock()` para mocks de módulos

### Qué testear en el shell público
1. **Estados de carga** — skeletons presentes mientras el fetch no resuelve
2. **Estado de éxito** — contenido correcto se renderiza
3. **Estado de error** — `role="alert"` presente con mensaje correcto
4. **Interacciones** — clicks, cambios de select llaman las funciones correctas
5. **Renders condicionales** — ej. botón "Generar CV" vs `CvPackagePanel` según si existe `cv_package`

### Patrón de test para páginas con API
```typescript
describe('MiPage', () => {
  beforeEach(() => {
    vi.mocked(miApi.getResource).mockResolvedValue({
      ok: true, data: fixture, error: null, retryAfter: null,
    })
  })

  afterEach(() => { cleanup(); vi.clearAllMocks() })

  it('muestra skeleton mientras carga', () => {
    vi.mocked(miApi.getResource).mockReturnValue(new Promise(() => {}))
    render(<MiPage />)
    expect(document.querySelector('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('renderiza contenido tras carga exitosa', async () => {
    render(<MiPage />)
    await waitFor(() => {
      expect(screen.getByText('Título esperado')).toBeInTheDocument()
    })
  })
})
```

### Comandos de testing
```bash
npx vitest run              # Una pasada (CI)
npm run test                # Watch mode
npx vitest run --coverage   # Con cobertura
npx tsc -b                  # Type-check sin emitir (siempre antes de PR)
```

---

## 11. Agregar una nueva página al shell público

**Checklist completo:**

- [ ] Crear `src/pages/public/MiNuevaPagina.tsx` con estados loading / error / data
- [ ] Si necesita datos: crear `src/lib/api/miNuevoApi.ts` con tipos en `src/lib/api/types.ts`
- [ ] Si tiene lógica compleja: extraerla a `src/lib/hooks/useMiFeature.ts`
- [ ] Agregar lazy import en `src/app/router.tsx`
- [ ] Registrar ruta dentro del bloque `<ProtectedRoute>` del shell público
- [ ] Agregar keys i18n en `src/locales/es/common.json` y `src/locales/en/common.json`
- [ ] Agregar enlace en `PublicLayout.tsx` si corresponde al nav
- [ ] Escribir tests en `src/pages/public/MiNuevaPagina.test.tsx`
- [ ] `npx tsc -b` sin errores
- [ ] `npx vitest run` sin fallos

---

## 12. Agregar una nueva ruta de API

```typescript
// 1. Definir tipos en src/lib/api/types.ts si son nuevos
export interface NuevoRecurso {
  id: string
  nombre: string
}

// 2. Crear src/lib/api/nuevoRecursoApi.ts
import { apiClient } from './apiClient'
import type { ApiResult } from '@/lib/types/api'
import type { NuevoRecurso } from './types'

export async function getNuevoRecurso(id: string): Promise<ApiResult<NuevoRecurso>> {
  return apiClient.get<NuevoRecurso>(`/nuevo-recurso/${id}`)
}

// 3. Usar en componente o hook
const result = await getNuevoRecurso(id)
if (result.ok) {
  setData(result.data)
} else {
  setError(result.error.message)
}
```

---

## 13. Variables de entorno

```bash
# .env (copiar desde .env.example)
VITE_API_URL=http://localhost:8000/api/v1
```

Solo `VITE_API_URL` es requerida. Todas las variables `VITE_*` son públicas (se incluyen en el bundle). No poner secrets aquí.

---

## 14. Dependencias notables y por qué existen

| Paquete | Por qué |
|---|---|
| `react-markdown` + `remark-gfm` | Renderizar el contenido del paquete de CV que viene en Markdown desde la IA |
| `sonner` | Toasts minimalistas y accesibles (no bloqueantes) |
| `framer-motion` | Transiciones de pantalla y micro-animaciones |
| `lucide-react` | SVG icons tree-shakeable, tamaño mínimo en bundle |
| `zod` | Validación de formularios con inferencia de tipos TypeScript |
| `@tanstack/react-table` | Solo en shell admin — tablas con sorting/pagination |

---

*Versión: 1.0.0 · Actualizado: 2026-03-24 · Postula — Kaan Forge Solutions*
