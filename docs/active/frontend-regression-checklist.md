# Lista de Verificación de Regresión del Frontend - Kaan Core

Status: active-qa

Usa este documento antes de release, QA manual o cambios amplios con riesgo de regresión.
No lo uses como checklist obligatorio para microcambios locales.

Pase de QA manual para validar antes de etiquetar un lanzamiento o fusionar a main.

---

## Autenticación (Auth)

- [ ] **Login** - credenciales válidas -> redirige a `/dashboard`
- [ ] **Login** - credenciales inválidas -> error inline, sin redirección
- [ ] **Login** - límite de tasa 429 -> contador de tiempo visible en el botón
- [ ] **Registro** - flujo habilitado -> crea usuario, redirige a `/login`
- [ ] **Registro** - deshabilitado por backend -> la página muestra mensaje de deshabilitado
- [ ] **Olvidé Contraseña** - email válido -> toast de éxito, sin crash
- [ ] **Olvidé Contraseña** - email inválido -> error de validación a nivel de campo
- [ ] **Restablecer Contraseña** - token válido -> contraseña cambiada, redirige a `/login`
- [ ] **Restablecer Contraseña** - token expirado/inválido -> se renderiza mensaje de error
- [ ] **Verificar Email** - autenticado + `verified=1` -> estado de éxito
- [ ] **Verificar Email** - autenticado + `verified=0` -> estado pendiente + botón de reenvío
- [ ] **Verificar Email** - no autenticado -> redirige a `/login`

---

## Autoservicio (Self-Service)

- [ ] **Perfil** - muestra nombre, email, nombre de usuario, roles (solo lectura)
- [ ] **Sesiones** - lista sesiones activas con IP, user agent, fecha de creación
- [ ] **Revocar Sesión** - sesión individual revocada, eliminada de la lista
- [ ] **Revocar Otras** - todas las sesiones excepto la actual revocadas
- [ ] **Revocar Todas** - todas las sesiones revocadas, el usuario cierra sesión

---

## Administración - Usuarios

- [ ] **Lista** - paginada, del lado del servidor
- [ ] **Búsqueda** - filtro `q` con debounce, reinicia a la página 1
- [ ] **Filtro de Estado** - los filtros `active` / `pending` / `suspended` funcionan
- [ ] **Crear** - nombre, email, contraseña, asignación de roles -> el usuario aparece en la lista
- [ ] **Crear** - errores de validación renderizados (incluyendo fallback de `roles` / `roles.0`)
- [ ] **Actualizar** - editar nombre, email, estado, cambio de contraseña opcional
- [ ] **Eliminar** - diálogo de confirmación -> usuario eliminado -> paginación ajustada si era el último

---

## Administración - Roles

- [ ] **Lista** - paginada, del lado del servidor
- [ ] **Búsqueda** - filtro `q` con debounce
- [ ] **Crear** - nombre del rol validado (mínimo 2 caracteres)
- [ ] **Actualizar** - nombre del rol actualizado
- [ ] **Eliminar** - diálogo de confirmación -> rol eliminado
- [ ] **Sincronizar Permisos** - se abre el modal, se cambian permisos, se sincroniza -> toast de éxito
- [ ] **Catálogo de Permisos No Disponible** - se muestra banner de advertencia, botón de sincronizar deshabilitado

---

## Observabilidad - Logs de Auditoría

- [ ] **Lista** - paginada, del lado del servidor
- [ ] **Búsqueda** - filtro `q` con debounce
- [ ] **Filtro de Acción** - coincidencia exacta, sensible a mayúsculas
- [ ] **Rango de Fechas** - los filtros `from` / `to` funcionan
- [ ] **Modal de Detalle** - acción, usuario, modelo, IP, user agent, detalles JSON renderizados

---

## Observabilidad - Seguridad (Intentos de Login)

- [ ] **Lista** - paginada, del lado del servidor
- [ ] **Búsqueda** - filtro `q` con debounce por identificador de login
- [ ] **Filtro de IP** - coincidencia exacta de IP
- [ ] **Filtro de Estado** - `success` / `failed` / `blocked`
- [ ] **Rango de Fechas** - los filtros `from` / `to` funcionan
- [ ] **Modal de Detalle** - login enmascarado, estado, IP, user agent, bloqueado hasta

---

## Kernel - Dashboard

- [ ] `/health` exitoso -> DB UP, estado del Centro de Políticas, versión mostrada
- [ ] `/health` falla -> las tarjetas muestran UNKNOWN, banners de advertencia visibles
- [ ] Tarjetas de métricas muestran conteos reales de la API (`per_page=1` -> `meta.total`)
- [ ] Centro de Políticas habilitado -> badge ENABLED, enlace en sidebar visible
- [ ] Centro de Políticas deshabilitado -> badge DISABLED, enlace en sidebar oculto
- [ ] Centro de Políticas degradado -> badge DEGRADED, banner de advertencia

---

## Kernel - Políticas

- [ ] Ruta protegida por la capacidad `policyCenterEnabled`
- [ ] Ruta protegida por el permiso `admin.policies.view`
- [ ] Capacidad no disponible -> estado de error con botón de Reintentar (`CapabilityRoute`)
- [ ] El renderizado de grupos funciona desde los metadatos de políticas del backend
- [ ] Los inputs boolean/integer/string/array se renderizan según el tipo de política
- [ ] Los valores redactados/sensibles nunca se filtran en texto plano
- [ ] Los permisos de solo lectura y gestión se comportan correctamente
- [ ] El guardado con `If-Match` funciona y maneja correctamente la UX de conflictos

---

## Transversales (Cross-Cutting)

- [ ] **Sidebar** - muestra solo enlaces permitidos + protegidos por capacidad
- [ ] **Cerrar Sesión** - limpia estado de auth + capacidades, redirige a `/login`
- [ ] **Interceptor 401** - token expirado -> redirección automática a `/login`
- [ ] **403 / Prohibido** - renderiza ForbiddenPage
- [ ] **404** - renderiza NotFoundPage
- [ ] **`npm run build`** - finaliza con éxito (exit 0)
- [ ] **`npm run lint`** - finaliza con éxito (exit 0)
