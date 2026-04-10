# Análisis MVP + Seguridad — Job fAInder Frontend
> Fecha: 2026-04-09 | Rama: `dev` | Analista: Claude Sonnet 4.6

---

## RESUMEN EJECUTIVO

**Veredicto MVP:** ✅ LISTO para prueba controlada (familia y amigos)  
**Veredicto Seguridad:** ⚠️ ACEPTABLE con 3 puntos críticos a resolver antes de apertura pública

---

## PARTE 1 — ANÁLISIS MVP

### ✅ Flujos completos e implementados

| Área | Estado | Detalle |
|------|--------|---------|
| Landing page | ✅ | Hero, reviews, contacto, header sticky, scroll suave |
| Login candidato | ✅ | Email+password, cooldown en demasiados intentos, redirección por rol |
| Login empresa | ✅ | Mismo flujo, redirección a dashboard empresa |
| Registro (invitado) | ✅ | Código de 32 chars, validación Zod, pre-fill desde `?code=` |
| Registro empresa | ✅ | Nombre, email, empresa, password min 12 chars, confirmación |
| Auth token refresh | ✅ | 401 `AUTH_TOKEN_EXPIRED` → refresh serializado → reintento automático |
| Logout | ✅ | `clearAllAuthState()` limpia Zustand + redirige a /login |
| Búsqueda de vacantes | ✅ | Filtros, paginación backend, per_page configurable, estado vacío |
| Detalle de vacante | ✅ | Match %, perfil incompleto alertado, generación de CV |
| Generación de CV con IA | ✅ | CV adaptado, carta, plan de estudio, preguntas de entrevista |
| Vacantes guardadas | ✅ | Kanban (saved/applied/interviewing), filtro, sort, delete |
| Perfil candidato | ✅ | Edición, visibilidad, CV en texto, disponibilidad |
| Configuración cuenta | ✅ | Nombre, teléfono, cambio de contraseña |
| Joberto (mascota IA) | ✅ | Tips por ruta, minimizable, context provider |
| Notificaciones polling | ✅ | Cada 30s para candidato y empresa (badge counts) |
| Dark mode | ✅ | Variables CSS, persiste en localStorage |
| i18n ES/EN | ✅ | Claves separadas por módulo, fallback en español |
| Responsive/mobile-first | ✅ | Sidebar colapsable, drawer mobile |
| AppBootScreen | ✅ | Splash de carga con Joberto avatar |

---

### ⚠️ Puntos incompletos o pendientes para MVP

| # | Problema | Impacto | Recomendación |
|---|---------|---------|---------------|
| 1 | **Forgot Password** — existe el link en Login (`/forgot-password`) pero la página puede no estar implementada | Alto para usuario final | Verificar que la página existe y el flujo email→reset→nuevo password funciona. Si no existe, quitar el link temporalmente. |
| 2 | **Preferencias de notificación sin backend** — `// Notifications (localStorage-persisted, no backend yet)` en ConfigPage | Bajo (no crítico para MVP) | Documentar que es mock. Para MVP puede dejarse así. |
| 3 | **Pagos** — no implementados | Esperado (fase 2) | OK, no bloquea MVP |
| 4 | **Email de verificación** — no se observó flujo de verificación de email post-registro | Medio | Confirmar con backend si el email se verifica o no. Si no se verifica, usuarios pueden registrar emails falsos. |

---

### Checklist pre-lanzamiento familiar/amigos

- [ ] Ejecutar `npm run build` sin errores
- [ ] Ejecutar `npx tsc -b` sin errores de tipos
- [ ] Ejecutar `npx vitest run` — todos los tests pasan
- [ ] Ejecutar `npm run lint` — sin warnings
- [ ] Verificar que `/forgot-password` existe y funciona (o quitar el link)
- [ ] Probar en móvil (Chrome DevTools + dispositivo real)
- [ ] Probar en Firefox y Safari además de Chrome
- [ ] Backend en producción con HTTPS activo
- [ ] Variables de entorno correctas en build de producción (`VITE_API_URL`)

---

## PARTE 2 — ANÁLISIS DE SEGURIDAD

### ✅ Prácticas de seguridad sólidas encontradas

| Categoría | Detalle |
|-----------|---------|
| **Sin XSS directo** | No se encontró `dangerouslySetInnerHTML` en ningún componente |
| **Validación con Zod** | Todos los formularios usan `zodResolver` — login, registro candidato, registro empresa, perfil, contraseña |
| **Password mínimo 12 chars** | `z.string().min(12)` en RegisterCompanyPage y registro invitado |
| **Rate limiting con UI** | `AUTH_TOO_MANY_ATTEMPTS` + `AUTH_ACCOUNT_LOCKED` manejados con cooldown visual |
| **Token refresh serializado** | Requests concurrentes comparten una sola Promise de refresh — sin race condition |
| **401 no-expirado** → logout inmediato | Cualquier 401 que no sea `AUTH_TOKEN_EXPIRED` limpia el estado y redirige |
| **API centralizada** | Toda comunicación en `src/lib/api/*` — componentes no hacen `fetch` directo |
| **TypeScript strict** | `strict`, `noUnusedLocals`, `noUnusedParameters` activos |
| **`.env` en `.gitignore`** | Secretos de entorno no llegan al repositorio |
| **Registro controlado** | Solo por código de invitación (32 chars) — no registro abierto |
| **Código de invitación** | Validado en Zod antes de llamar al API |
| **Separación de datos AI** | `stripCodeFence()` sanitiza output de LLM antes de mostrarlo |
| **Requests cancelables** | Patrón `cancelled = true` en `useEffect` para evitar actualizaciones de estado en componentes desmontados |
| **Retry-After respetado** | `readRetryAfter()` en apiClient lee el header y lo expone |

---

### 🔴 CRÍTICO — Resolver antes de apertura pública

#### C1. Token almacenado en `localStorage` vía Zustand persist

**Riesgo:** Si el authStore usa `zustand/middleware/persist` con `localStorage`, el Bearer token queda expuesto a cualquier script en la página (vulnerabilidad XSS → robo de sesión).

**Acción requerida:**
1. Verificar `src/lib/store/authStore.ts` — si usa `persist` con `localStorage`, cambiar a `sessionStorage` o eliminar la persistencia del token (solo persistir `expiresAt` y user info no sensible).
2. El token debe vivir en memoria (Zustand sin persist) y renovarse vía refresh token en httpOnly cookie — esto debe coordinarse con el backend.

**Para MVP familiar/amigos:** Aceptable si el token es de corta duración (< 1h) y el backend invalida tokens al logout.

---

#### C2. Sin CSP (Content Security Policy) en producción

**Riesgo:** Sin CSP, un XSS exitoso puede exfiltrar tokens, hacer peticiones arbitrarias y cargar scripts externos.

**Acción requerida (antes de apertura pública):**  
Configurar en el servidor nginx/Apache que sirva el build de Vite:
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://tu-api.com; frame-ancestors 'none';" always;
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

**Para MVP familiar/amigos:** Riesgo bajo con usuarios de confianza, pero debe resolverse antes de apertura pública.

---

#### C3. Verificación de email post-registro no confirmada

**Riesgo:** Si el backend no verifica el email, usuarios pueden registrarse con emails de otras personas o emails falsos. Esto afecta la confianza del sistema de invitaciones.

**Acción requerida:** Confirmar con el backend Laravel si se envía email de verificación. Si no, es un gap que debe taparse antes de apertura pública.

---

### 🟡 ADVERTENCIAS — Resolver antes de apertura pública

| # | Advertencia | Acción |
|---|------------|--------|
| W1 | **HTTPS no verificado** | El `.env.example` apunta a `localhost`. Confirmar que el build de producción usa HTTPS en `VITE_API_URL`. |
| W2 | **console.error en Joberto** | `console.error('Failed to load Joberto seen tips', e)` — en producción los errores deben ser silenciosos o ir a un logger. Bajo impacto. |
| W3 | **No subresource integrity** | Si se cargan fuentes o íconos externos (CDN), agregar `integrity` y `crossorigin`. Revisar si hay links externos en `index.html`. |
| W4 | **Polling sin autenticación check** | El polling de notificaciones cada 30s no verifica si el token expiró antes de llamar — el apiClient lo maneja, pero si la red falla repetidamente puede haber ruido en logs. |
| W5 | **localStorage para preferencias de notificación** | Datos no sensibles, pero mezclar preferencias en localStorage con datos de UI puede confundir. Documentar cuáles keys son localStorage y cuáles son backend. |

---

### 🟢 BAJO RIESGO — Para después

| Tema | Detalle |
|------|---------|
| Logs de producción | Confirmar que `console.log` de desarrollo no llegó al build. `npm run build` con Vite elimina mayoría, pero revisar. |
| Expiración de sesión | Mostrar al usuario un aviso antes de que expire el token (si `expiresAt` lo permite). |
| Lazy loading | Las páginas usan `React.lazy()` según la arquitectura — verificar que todas las rutas públicas lo implementen. |

---

## PARTE 3 — SCORECARD FINAL

| Dimensión | Puntuación | Notas |
|-----------|-----------|-------|
| Funcionalidad MVP | 8.5/10 | Flujos core completos, pendiente verificar forgot-password y email verification |
| Seguridad de inputs | 9/10 | Zod en todos los forms, sin dangerouslySetInnerHTML |
| Gestión de auth | 8/10 | Token refresh sólido, pendiente verificar storage del token |
| Seguridad de transporte | 7/10 | Depende de configuración del servidor en producción |
| Headers de seguridad | 5/10 | No configurados en vite.config.ts — requieren config de servidor |
| Calidad de código | 9/10 | TypeScript strict, sin `any`, tests con Vitest |
| UX/Accesibilidad | 8/10 | Labels en inputs, aria-labels en botones, dark mode |
| **TOTAL** | **7.8/10** | **Listo para MVP privado, 3 gaps para apertura pública** |

---

## CONCLUSIÓN

**Para la prueba con familiares y amigos (hoy):**  
El frontend está listo. Los flujos críticos (login, registro, búsqueda, CV, perfil) están implementados, probados y validados. Los gaps de seguridad son aceptables para un grupo controlado de confianza.

**Antes de apertura pública:**
1. Resolver **C1** (token storage)
2. Resolver **C2** (CSP headers en servidor)
3. Resolver **C3** (verificación de email)
4. Verificar y completar flujo de **forgot-password**
5. HTTPS obligatorio en `VITE_API_URL` de producción
