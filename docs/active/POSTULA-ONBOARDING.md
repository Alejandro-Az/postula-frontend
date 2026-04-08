# Onboarding para Nuevos Desarrolladores — Postula Frontend

Status: active-onboarding

Usa este documento para setup inicial, incorporación de nuevas personas o reconstrucción del mapa mental del proyecto.
No lo uses como lectura obligatoria para cambios pequeños del día a día.

> Guía para estar productivo en las primeras horas.
> Audiencia: desarrollador que acaba de recibir acceso al repo.
> Tiempo estimado de lectura + setup: 45–60 minutos.

---

## Antes de empezar — lo que debes saber

Este proyecto es una SPA de React construida sobre **Kaan Core Frontend**, un núcleo administrativo empresarial. Postula es el producto público construido **encima** de ese núcleo. Esto significa:

1. **Hay código que no debes tocar** — el núcleo de Kaan Core en `src/pages/` (exceptuando `public/`), `src/components/layout/`, y los guards en `src/app/routes/`.
2. **Hay dos shells visuales** — uno para candidatos (azul/jade, rutas raíz) y uno para admins (negro/dorado, `/dashboard/*`).
3. **El backend es externo** — `postula-backend` en Laravel 12. Para trabajar en el frontend con datos reales, necesitas tenerlo corriendo.

Si solo vas a trabajar en el frontend con mocks, puedes omitir levantar el backend.

---

## Paso 1 — Setup del entorno (10 minutos)

```bash
# 1. Clonar el repo
git clone <url-del-repo>
cd postula-frontend

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Abrir .env y verificar:
# VITE_API_URL=http://localhost:8000/api/v1

# 4. Arrancar el dev server
npm run dev
# → Abre http://localhost:5173
```

Si ves la página de login del shell público, el setup fue exitoso.

---

## Paso 2 — Leer estos documentos en orden (20 minutos)

| Documento | Qué te da |
|---|---|
| `CLAUDE.md` | Índice operativo corto para ubicar la documentación correcta |
| `docs/agents/postula-shells.md` | Mapa actual de shells, rutas y layouts |
| `docs/agents/kaan-core-boundaries.md` | Límites heredados de Kaan Core que no conviene romper |
| `docs/active/POSTULA-TECNICA.md` | Arquitectura detallada, stack, patrones |
| `docs/active/FRONTEND_INTEGRATION.md` | Contratos exactos de la API del backend |
| `STATUS.md` | Estado actual del proyecto — qué está hecho, qué falta |

No es necesario que memorices todo. Es para construir el mapa mental inicial.

---

## Paso 3 — Explorar el código con propósito (15 minutos)

Abre los siguientes archivos **en este orden**. No los modifiques, solo lee para entender la arquitectura:

```
1. src/app/router.tsx                  ← Cómo están organizadas las rutas
2. src/layouts/PublicLayout.tsx        ← Layout del shell público
3. src/pages/public/InicioPage.tsx     ← Página más simple (dashboard)
4. src/pages/public/SearchPage.tsx     ← Página con hook personalizado
5. src/pages/public/JobDetailPage.tsx  ← Página más compleja (CV generation)
6. src/lib/hooks/useCvGeneration.ts    ← Ejemplo de hook con polling
7. src/lib/api/savedJobsApi.ts         ← Ejemplo de cliente API
```

**Lo que deberías poder responder después:**
- ¿Cómo se diferencia el routing del shell público del admin?
- ¿Dónde vive el estado del usuario autenticado?
- ¿Cómo se manejan los estados loading/error/success en una página?

---

## Paso 4 — Ejecutar los tests (5 minutos)

```bash
npx vitest run
```

Deberías ver **162 tests pasando en 28 archivos** (o más si ya se agregaron). Si hay fallos, algo está mal con la instalación o las dependencias.

```bash
# Ver qué archivos de test existen
find src -name "*.test.tsx" -o -name "*.test.ts"
```

Abre uno de los test files (por ejemplo `src/pages/public/InicioPage.test.tsx`) y lee cómo están estructurados. Seguirás el mismo patrón.

---

## Mapa mental — las 5 cosas más importantes

### 1. El envelope de API
Todo response del backend sigue `{ ok: boolean, data: T | null, error: {...} | null }`. El `apiClient` normaliza esto. En los componentes siempre:
```typescript
const result = await miApi.getAlgo()
if (result.ok) {
  setData(result.data)   // TypeScript sabe que data: T aquí
} else {
  setError(result.error.message)  // TypeScript sabe que error está presente
}
```

### 2. El sistema de temas
Los estilos del shell público usan variables CSS bajo `.public-shell`. Nunca hardcodear colores hex directamente. Siempre `var(--postula-blue)`, `var(--postula-text)`, etc.

### 3. Las tres reglas de i18n
- Todos los textos visibles en i18next, nunca strings hardcodeados en JSX
- Siempre actualizar `es/common.json` y `en/common.json` juntos
- Todas las keys de Postula bajo `postula.*`

### 4. Los estados de UI
Toda página con datos async debe manejar los tres estados:
```
isLoading → mostrar skeleton (aria-hidden="true")
error     → mostrar role="alert" con mensaje
data      → mostrar contenido
```
Los spinners genéricos están prohibidos. Usar siempre skeletons.

### 5. TypeScript estricto
El proyecto usa `strict: true` en `tsconfig`. Esto significa:
- No `any` sin comentario justificado
- No nullable access sin check previo
- Los tipos de las props siempre explícitos

---

## Tu primera tarea — cómo abordarla

Cuando recibas tu primer ticket:

1. **Leer `STATUS.md`** — ver en qué fase está el proyecto y si hay dependencias
2. **Identificar los archivos afectados** — antes de tocar nada
3. **Correr los tests existentes** — asegurarte de que todo pasa antes de tu cambio
4. **Hacer el cambio mínimo necesario** — no refactorizar código que no es parte del ticket
5. **Escribir tests** — cada feature nueva debe tener tests
6. **Verificar el checklist antes de PR:**
   ```bash
   npx tsc -b        # Sin errores de tipos
   npx vitest run    # Todos los tests pasan
   npm run lint      # Sin errores de lint
   npm run build     # Build de producción exitoso
   ```

---

## Preguntas frecuentes de onboarding

**¿Por qué hay dos sistemas de rutas (dashboard y rutas raíz)?**
El shell admin (`/dashboard/*`) es el núcleo Kaan Core heredado. El shell público es lo nuevo que Postula agrega. Se mantienen separados para que los cambios en uno no afecten al otro.

**¿Por qué no uso `useState` directamente para el usuario autenticado?**
Porque el usuario autenticado vive en `authStore` (Zustand) para ser accesible desde cualquier componente sin prop drilling. Accedés con `useAuthStore((s) => s.user)`.

**¿Por qué los IDs son strings largos y no números?**
Son ULIDs (Universally Unique Lexicographically Sortable Identifiers). Evitan colisiones, son ordenables por tiempo y no exponen información sobre el volumen de registros en la base de datos.

**¿Por qué el paquete de CV tarda tanto en generarse?**
Porque involucra llamadas a un LLM (modelo de lenguaje) en el backend, que puede tardar 20–60 segundos. Por eso el endpoint responde 202 inmediatamente y el frontend hace polling hasta que el resultado está listo.

**¿Qué hago si un test existente falla con mi cambio?**
Primero entender **por qué** falla. Si es un test legítimo que detectó un bug en tu cambio, arreglar el código. Si es un test que testea el comportamiento anterior que intencionalmente cambiaste, actualizar el test para reflejar el nuevo comportamiento correcto. Nunca eliminar tests que fallan sin entender por qué.

**¿Puedo usar `any` en TypeScript?**
Solo con un comentario que justifique por qué no hay alternativa. En la práctica, casi nunca es necesario. Si lo necesitás, primero consultá si hay un tipo más específico que se pueda usar.

---

## Referencias rápidas

```bash
# Dev server
npm run dev

# Build de producción
npm run build

# Tests (una pasada)
npx vitest run

# Tests (watch mode)
npm run test

# Type-check
npx tsc -b

# Lint
npm run lint
```

```
Backend API base: http://localhost:8000/api/v1
Shell público:    http://localhost:5173 (rutas /, /buscar, etc.)
Shell admin:      http://localhost:5173/dashboard
```

---

## Checklist de onboarding completado

- [ ] Dev server corriendo sin errores
- [ ] 162+ tests en verde
- [ ] Leí `CLAUDE.md` y los docs temáticos que aplican
- [ ] Leí `docs/active/POSTULA-TECNICA.md`
- [ ] Entiendo la arquitectura de dos shells
- [ ] Entiendo el envelope de API `{ ok, data, error }`
- [ ] Entiendo el sistema de temas CSS
- [ ] Entiendo el sistema de i18n
- [ ] Hice login en el shell público con una cuenta de prueba
- [ ] Vi cómo funciona la búsqueda semántica
- [ ] Vi el flujo completo de generación de CV (o lo leí en el código)

---

*Versión: 1.0.0 · Actualizado: 2026-03-24 · Postula — Kaan Forge Solutions*
