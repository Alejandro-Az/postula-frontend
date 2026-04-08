# Manual de Administrador — Kaan Core Admin Panel

Status: manual

Usa este documento para soporte, operación o documentación funcional del panel admin.
No lo uses para decisiones de implementación técnica salvo que la tarea trate el flujo descrito.

> **Audiencia:** Operador/administrador maestro del sistema (tú, el proveedor del software).

---

## 1. Acceso al panel

Navega a tu instancia e inicia sesión con tus credenciales de superadmin. El sistema acepta **email o nombre de usuario** en el campo de login.

**¿Olvidaste tu contraseña?**
Usa el enlace de recuperación de contraseña en la pantalla de inicio de sesión. Recibirás un enlace por email válido por 60 minutos. Al resetearla, **todas tus sesiones activas se revocan automáticamente**.

**Política de contraseñas:** mínimo 12 caracteres, al menos una mayúscula, una minúscula y un número.

---

## 2. Dashboard

Vista de estado operacional en tiempo real. Lo que ves depende de tus permisos — como superadmin verás todo:

- **Métricas:** total de usuarios, roles configurados, sesiones activas, entradas de auditoría, intentos de login fallidos en las últimas 24 h.
- **Kernel Health:** estado de la base de datos y versión del backend.
- **Policy Engine:** si el Policy Center está activo y en qué modo opera (normal o degradado).

> Si alguna métrica no aparece, el módulo correspondiente está desactivado en `.env`.

---

## 3. Usuarios

Gestión completa de cuentas de usuario del sistema.

### Crear usuario

Completa: nombre, email, username (opcional), contraseña, confirmación, rol y estado (activo/inactivo). El rol determina qué puede hacer el usuario en el panel.

### Editar usuario

Puedes cambiar nombre, email, username, rol y estado. El campo **New Password** es opcional — déjalo vacío si no quieres cambiarla.

### Suspender usuario

Cambia el estado a **Inactivo**. El usuario no podrá iniciar sesión. Sus sesiones activas siguen en BD hasta que expiren o las revoques manualmente desde la sección Security.

### Eliminar usuario

Acción irreversible. Confirma antes de proceder.

### Búsqueda y filtros

Usa el buscador para filtrar por nombre, email o username. También puedes filtrar por estado (activo/inactivo/suspendido).

---

## 4. Roles y Permisos

El sistema usa **RBAC** (Role-Based Access Control). Un usuario tiene un rol, un rol tiene permisos, y los permisos controlan qué ve y qué puede hacer el usuario en el panel.

### Crear un rol

Solo necesitas un nombre. Después asigna permisos.

### Asignar permisos a un rol

Clic en el ícono de llave (🔑) junto al rol. Busca y selecciona los permisos que correspondan. Los cambios aplican a todos los usuarios con ese rol de forma inmediata.

### Tabla de permisos clave

| Permiso | Qué permite |
|---|---|
| `admin.users.manage` | Ver y gestionar usuarios |
| `admin.roles.manage` | Ver y gestionar roles |
| `admin.audit.view` | Ver logs de auditoría |
| `admin.security.view` | Ver intentos de login y sesiones |
| `admin.service_accounts.manage` | Ver y gestionar cuentas de servicio |
| `admin.api_keys.manage` | Gestionar API keys de cuentas de servicio |
| `admin.policies.view` | Ver Policy Center |
| `admin.policies.manage` | Editar policies |

### Eliminar un rol

Solo es posible si ningún usuario lo tiene asignado actualmente.

> **Regla de oro:** nunca controles visibilidad de UI por el nombre del rol — siempre por permisos específicos. El propio sistema lo garantiza.

---

## 5. Auditoría

Log inmutable de todas las acciones significativas del sistema. Útil para compliance, debugging e investigación de incidentes.

**Filtros disponibles:** por usuario (ID), tipo de acción, rango de fechas (desde / hasta).

Los registros no se pueden eliminar desde la UI. La retención se configura en Policy Center (`audit.retention_days`).

---

## 6. Security

### Intentos de login

Lista de todos los intentos de autenticación: exitosos, fallidos y bloqueados.

**Filtros:** texto libre, IP, estado (success / failed / blocked), rango de fechas.

Útil para detectar ataques de fuerza bruta o identificar usuarios con problemas de acceso.

### Sesiones activas (tu perfil)

Desde tu perfil puedes ver todos tus dispositivos activos, cerrar sesiones individuales o cerrar todas excepto la actual.

---

## 7. Cuentas de Servicio y API Keys

Para integraciones máquina-a-máquina — cuando un sistema externo (CI/CD, script, app de terceros) necesita autenticarse contra la API sin ser un usuario humano.

> Esta sección solo aparece si `KAAN_FEATURE_API_KEYS=true` en el `.env`.

### Crear una cuenta de servicio

Dale un nombre descriptivo (ej: `ci-pipeline-prod`, `erp-integration`). El estado activo/inactivo permite suspender el acceso sin eliminar las keys.

### Crear una API Key

Dentro de la cuenta de servicio, asigna un nombre a la key y créala. **La key completa solo se muestra una vez** — cópiala y guárdala en un gestor de secretos antes de cerrar la ventana. Si la pierdes, debes rotar.

### Rotar una key

Invalida la key anterior y genera una nueva. La nueva key también se muestra una sola vez. Úsalo cuando sospeches que una key fue comprometida o como rotación periódica de seguridad.

### Revocar una key

Eliminación permanente. La key deja de funcionar inmediatamente.

---

## 8. Policy Center

> Solo visible si `KAAN_FEATURE_POLICY_CENTER=true`. **Esta sección es para ti, no para tus clientes.**

Configuración operacional del backend en caliente, sin tocar `.env` ni reiniciar el servidor.

### Qué puedes cambiar

| Policy | Efecto |
|---|---|
| `api.pagination.default_per_page` | Registros devueltos por defecto en listados de la API |
| `api.pagination.max_per_page` | Techo máximo que puede pedir cualquier cliente vía `?per_page=` |
| `audit.retention_days` | Días que se conservan los logs de auditoría |

### Qué NO puedes cambiar aquí

- **Feature flags** (`KAAN_FEATURE_*`) — solo vía `.env` + reinicio del servidor.
- Valores con badge **Read Only** — informativos únicamente.
- Valores con badge **Sensitive / Redacted** — el backend los oculta por seguridad.

### El badge "Source"

Indica si el valor actual viene de la BD (modificado previamente desde este panel) o del `.env` (valor por defecto de arranque).

### La advertencia del token ETag

Si ves _"Falta el token de versión de políticas"_, tu servidor web está eliminando el header `ETag` de las respuestas. Configura Apache/Nginx para preservarlo. Mientras no lo corrijas, no podrás guardar cambios.

### Modo degradado

Si ves la advertencia naranja, el backend no pudo cargar las policies desde BD y opera con los defaults del `.env`. Las ediciones siguen funcionando y el sistema se recupera solo.

---

## 9. Tu Perfil

- Cambia tu nombre, email y username.
- Cambia tu contraseña (requiere la contraseña actual).
- Ve y revoca tus sesiones activas por dispositivo.

---

## 10. Gestión de deployments para clientes

Como vendedor del software, controlas qué ve cada cliente mediante dos mecanismos:

### Feature flags en `.env` por deployment

```env
KAAN_FEATURE_POLICY_CENTER=false    # clientes no ven policies
KAAN_FEATURE_API_KEYS=false         # clientes no ven cuentas de servicio
```

### Permisos por rol

Los roles que asignes a los admins de tus clientes no deben incluir `admin.policies.view` ni `admin.policies.manage`. Aunque Policy Center esté activo en el servidor, ellos no lo verán.

**Regla general:** Policy Center y Service Accounts son módulos operacionales para ti. Los deployments de cliente deben tenerlos desactivados por defecto.
