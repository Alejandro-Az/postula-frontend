# Guía de Mantenimiento — Postula Frontend

Status: active-operations

Usa este documento para mantenimiento, troubleshooting, operación y handoff técnico.
No lo uses como fuente principal para implementar features nuevas si no hay problema operativo.

> Procesos operacionales, puntos de atención y guía de resolución de problemas.
> Audiencia: desarrolladores responsables del mantenimiento, DevOps, tech lead.

---

## 1. Configuración del entorno de desarrollo

### Requisitos de sistema
- Node.js ≥ 20 LTS
- npm ≥ 10
- Git
- Backend `postula-backend` corriendo en `http://localhost:8000`

### Setup inicial
```bash
git clone <repo>
cd postula-frontend
npm install
cp .env.example .env
# Editar .env: VITE_API_URL=http://localhost:8000/api/v1
npm run dev
```

### Verificación de salud del entorno
```bash
npm run lint          # ESLint sin errores
npx tsc -b            # TypeScript sin errores
npx vitest run        # 162+ tests en verde
npm run build         # Build de producción sin errores
```

Si cualquiera de estos falla en un entorno limpio, hay un problema con las dependencias o la configuración.

---

## 2. Ciclo de vida de una PR

### Antes de hacer merge
```bash
# 1. Type-check
npx tsc -b

# 2. Tests
npx vitest run

# 3. Lint
npm run lint

# 4. Build de producción
npm run build
```

Los cuatro comandos deben terminar sin errores. Un build verde en CI es condición de merge.

### Ramas y versiones
- `main` — rama de producción, siempre deployable
- `dev` — rama de desarrollo activo
- `feature/FE-XX-*` — ramas de feature por PR
- `release/vX.X.X-*` — ramas de release

---

## 3. Actualización de dependencias

### Proceso recomendado (mensual)
```bash
# Ver qué tiene actualizaciones
npx npm-check-updates

# Actualizar solo patch/minor (seguro)
npx npm-check-updates -u --target minor
npm install

# Ejecutar suite completa
npx vitest run && npm run build
```

### Dependencias con mayor riesgo al actualizar

| Paquete | Riesgo | Motivo |
|---|---|---|
| `react` / `react-dom` | Alto | Cambios en reconciliación o hooks pueden romper comportamientos sutiles |
| `react-router-dom` | Alto | API de rutas puede cambiar entre major versions |
| `tailwindcss` | Medio | V4 usa nueva API de config; actualizaciones de minor pueden afectar clases |
| `vite` | Bajo-Medio | Cambios en ESM resolution ocasionalmente rompen imports |
| `react-markdown` | Bajo | API estable, pero verificar que `remark-gfm` sea compatible |
| `@tanstack/react-table` | Bajo | Solo usado en shell admin |

**Regla:** Nunca actualizar múltiples dependencias de alto riesgo en la misma PR.

---

## 4. i18n — mantenimiento de traducciones

### Agregar una key nueva
Siempre en ambos archivos simultáneamente:
```bash
src/locales/es/common.json   # Texto en español (fuente de verdad)
src/locales/en/common.json   # Traducción al inglés
```

### Detectar keys faltantes o sin usar
```bash
# Buscar todos los usos de t() en el código
grep -r "t('" src/ --include="*.tsx" --include="*.ts" | grep "postula\."
```

Comparar contra las keys en `common.json`. Keys en el código pero no en JSON → error en runtime. Keys en JSON pero no en código → dead code.

### Convención de naming
```
postula.{página}.{elemento}
postula.inicio.greetingNamed    ← OK
postula.initGreetingNamed       ← MAL (sin segmento de página)
postula.inicio.greeting.named   ← MAL (demasiados niveles)
```

---

## 5. CSS variables y theming

### Estructura del sistema de temas
El tema del shell público vive enteramente en `src/index.css` bajo dos selectores:
```css
.public-shell { ... }         /* Light mode */
.public-shell.dark { ... }    /* Dark mode */
```

`PublicLayout.tsx` aplica/remueve la clase `.dark` y persiste en `localStorage` (`postula-theme`).

### Agregar una nueva variable de color
1. Agregarla en `.public-shell` (valor light) y `.public-shell.dark` (valor dark)
2. Usar `var(--postula-nueva-var)` en los componentes
3. Nunca hardcodear hex en estilos inline del shell público

### Puntos críticos del sistema de temas
- Los íconos emoji no cambian de tema — usarlos con moderación o reemplazar con Lucide icons
- Las sombras (`box-shadow`) no se adaptan automáticamente al dark mode — revisar que sean visibles en ambos temas
- Las imágenes externas (logos de empresas desde `company_logo_url`) no tienen control de tema

---

## 6. Generación de CV — monitoreo y problemas frecuentes

Esta es la feature más compleja y la más propensa a problemas.

### Comportamiento esperado
1. `POST /saved-jobs/:id/generate-cv` → responde 202 en < 1 segundo
2. Polling cada 5 segundos × máximo 20 intentos (100 segundos total)
3. El backend llama a la IA; el proceso toma típicamente 20–60 segundos
4. Cuando `cv_generated_at` aparece en la respuesta, el polling se detiene

### Síntomas y causas de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| "Timeout" después de 100 segundos | Backend overloaded o IA no responde | Revisar logs del backend; reintentar |
| `PROFILE_INCOMPLETE` al generar | Usuario no tiene CV subido en su perfil | UI ya lo maneja → link a `/mi-perfil` |
| Spinner infinito sin timeout | El interval no se limpia en unmount | Bug en cleanup del hook; ver `useCvGeneration.ts` |
| CV generado pero no aparece | El componente no recibió `onDone` callback | Verificar que `JobDetailPage` actualice el estado local |

### Cómo reproducir el flujo completo en desarrollo
1. Crear usuario con código de invitación
2. Ir a `/mi-perfil` y subir un CV en texto plano
3. Ir a `/buscar` y buscar una vacante
4. Guardar la vacante
5. Ir a `/vacantes/:id` y hacer click en "Generar paquete con IA"
6. Observar los 4 pasos animados en `CvGenerationScreen`

---

## 7. Seguridad — aspectos a mantener

### JWT y tokens
- El token JWT se almacena en `localStorage` (decisión de diseño del core). Esto es aceptable para el MVP pero hay que tener en cuenta XSS.
- El refresh automático ocurre al arrancar la app via `useAuthBootstrap`. Si el token expiró y el refresh falla, el usuario es deslogueado.
- El `apiClient` borra el token y redirige al login si recibe 401.

### Datos sensibles
- El texto del CV del candidato es PII. **Nunca** aparece en respuestas de API (el backend lo confirma explícitamente). No loguearlo ni mostrarlo en consola.
- Los `cv_text` solo viajan en `PUT /candidate/profile` → `body.cv_text`.

### Content Security Policy
Al deploear en producción, configurar headers CSP que permitan:
- `connect-src`: el dominio del backend
- `img-src`: CDN de logos de empresas (si se usa) + `data:` para logos SVG
- Bloquear `eval()` — ningún módulo del proyecto lo usa

### Verificación de URLs externas
El campo `apply_url` proviene del scraping del backend y se usa en `<a target="_blank">`. Siempre incluir `rel="noopener noreferrer"`. Ya está implementado — no removerlo.

---

## 8. Performance — puntos de atención

### Bundle size
```bash
npm run build
# Revisar el output de Vite:
# - Chunks > 500kB merecen investigación
# - La librería más pesada esperada es react-markdown
```

### Lazy loading
Todas las páginas usan `lazy()` + `Suspense`. Si se agrega una página nueva, seguir el mismo patrón en `router.tsx`.

### Búsqueda semántica
El endpoint `GET /jobs/search` tiene **rate limit de 20 req/min**. El hook `useJobSearch` implementa debounce para evitar requests excesivos. No eliminar el debounce.

### Polling de CV
El polling cada 5 segundos es razonable pero hay que asegurar que se limpia el interval cuando:
- El componente se desmonta
- La generación termina (éxito o error)
- El usuario navega a otra página

Esto ya está implementado en `useCvGeneration.ts`. Al hacer cambios, verificar que los `clearInterval` en cleanup siguen siendo correctos.

---

## 9. Base de datos de vacantes — sincronización

El frontend no tiene acceso directo a la base de datos. Las vacantes vienen del backend que las scrapea de fuentes externas. Sin embargo, es importante entender el flujo para diagnosticar problemas:

```
Computrabajo / Getonboard
        │ (scraping periódico en backend)
        ▼
postula-backend DB
        │ (embedding vectorial por IA al ingestarse)
        ▼
GET /api/v1/jobs/search
        │
        ▼
SearchPage.tsx
```

Si los resultados de búsqueda están desactualizados o vacíos, el problema está en el backend/scraper, no en el frontend.

---

## 10. Deploy — lista de verificación

### Variables de entorno en producción
```bash
VITE_API_URL=https://api.tudominio.com/api/v1
```

### Build de producción
```bash
npm run build
# Genera dist/ — servir con nginx, Apache o CDN
```

### Nginx — configuración mínima para SPA
```nginx
location / {
  try_files $uri $uri/ /index.html;
}

# CORS y headers de seguridad
add_header X-Frame-Options "SAMEORIGIN";
add_header X-Content-Type-Options "nosniff";
add_header Referrer-Policy "strict-origin-when-cross-origin";
```

La regla `try_files` es crítica para que React Router maneje las rutas en client-side. Sin ella, un refresh en `/buscar` devuelve 404.

### Verificación post-deploy
- [ ] `/login` carga correctamente
- [ ] Login funciona con credenciales válidas
- [ ] `/buscar` con query retorna resultados
- [ ] Guardar una vacante funciona
- [ ] Dark mode se persiste entre recargas
- [ ] `/dashboard/login` sigue funcionando para el shell admin

---

## 11. Logs y debugging en desarrollo

```bash
# Activar logs detallados del apiClient (si se agrega soporte)
localStorage.setItem('debug-api', 'true')

# Ver el estado de autenticación desde consola
# (en devtools del navegador)
window.__authStore = useAuthStore.getState()

# Simular un CV generado (para testing local sin backend)
# En JobDetailPage, buscar el estado savedJob y mutarlo manualmente
```

### Errores comunes y soluciones

| Error | Causa | Solución |
|---|---|---|
| `CORS error` en desarrollo | Backend no permite `localhost:5173` | Agregar origen en config CORS del backend |
| `Failed to fetch` | Backend no está corriendo | `cd postula-backend && php artisan serve` |
| Página en blanco sin error | Crash en `AppBootScreen` o router | Abrir DevTools → Console |
| `t('postula.xxx')` literal en pantalla | Key faltante en `common.json` | Agregar la key en ambos archivos de locales |
| Tipos TS en rojo sin error lógico | Cache de TypeScript | `npx tsc -b --force` |

---

## 12. Antes de cada release — checklist

- [ ] `npx tsc -b` sin errores
- [ ] `npx vitest run` — todos los tests pasan
- [ ] `npm run lint` sin warnings
- [ ] `npm run build` completa sin errores
- [ ] Verificar light mode y dark mode visualmente en las páginas principales
- [ ] Verificar flujo completo: register → login → buscar → guardar → generar CV
- [ ] Verificar que `/dashboard/login` sigue funcionando
- [ ] Actualizar `STATUS.md` con los PRs completados
- [ ] Tag de versión en git: `git tag v0.X.X`

---

*Versión: 1.0.0 · Actualizado: 2026-03-24 · Postula — Kaan Forge Solutions*
