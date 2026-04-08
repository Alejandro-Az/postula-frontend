# Guía de Internacionalización (i18n) — Kaan Core Frontend

Status: reference-core

Usa este documento cuando cambies traducciones, locales o infraestructura i18n.
No lo uses para reglas generales de UI si no hay cambios de idioma o traducción.

## Arquitectura

El sistema de i18n se basa en `i18next` + `react-i18next` + `i18next-browser-languagedetector`.

- **Configuración central:** `src/lib/i18n.ts`
- **Archivos de traducción:** `src/locales/{idioma}/common.json`
- **Idiomas soportados:** `es` (español), `en` (inglés)
- **Fallback:** `en` (si falta una clave en el idioma activo, se muestra en inglés)
- **Namespace por defecto:** `common`

## Convención de Claves

Las claves se organizan por **dominio funcional**, usando dot notation:

```
{dominio}.{sección}.{clave}
```

### Dominios actuales

| Dominio | Uso |
|---|---|
| `shell.*` | Sidebar, Topbar, navegación, logout |
| `topbar.*` | Elementos específicos del Topbar (ej. Profile, Logout) |
| `dashboard.*` | Métricas, alertas, kernel health, policy engine |
| `users.*` | CRUD de usuarios, tabla, filtros, paginación, formularios |
| `roles.*` | Gestión de roles y permisos RBAC |
| `auditLogs.*` | Registros de auditoría del sistema |
| `security.*` | Intentos de login y telemetría de seguridad |
| `policies.*` | Centro de políticas y configuración en runtime |
| `auth.*` | Autenticación, registro y recuperación de contraseña |
| `profile.*` | Perfil de usuario y revisión de permisos |
| `sessions.*` | Visualización y revocación de sesiones activas |
| `errorBoundary.*` | Error boundary de módulo |
| `common.*` | Textos genéricos reutilizables (loading, retry, etc.) |

### Ejemplos

```typescript
// ✅ Correcto — clave estática y auditable
t('users.table.user')
t('dashboard.metrics.sessions')
t('shell.nav.dashboard')

// ❌ Incorrecto — clave dinámica difícil de auditar
t(`users.status.${status}`)  // Evitar si no es estrictamente necesario
```

## Cómo Agregar Nuevas Traducciones

1. Añadir la clave en **ambos** archivos de locale:
   - `src/locales/es/common.json`
   - `src/locales/en/common.json`

2. Usar la clave en el componente con `useTranslation()`:
   ```typescript
   import { useTranslation } from 'react-i18next';

   const MiComponente = () => {
       const { t } = useTranslation();
       return <h1>{t('miDominio.miClave')}</h1>;
   };
   ```

3. Para componentes de clase, importar la instancia directamente:
   ```typescript
   import i18n from '@/lib/i18n';
   // Usar: i18n.t('miDominio.miClave')
   ```

## Interpolación

Para valores dinámicos, usar doble llave `{{variable}}`:

```json
{
  "pagination": {
    "page": "Página {{current}} de {{total}} — {{count}} usuarios en total"
  }
}
```

```typescript
t('users.pagination.page', { current: 1, total: 5, count: 75 })
```

## Reglas

1. **Paridad obligatoria:** toda clave en `es` debe existir en `en` y viceversa.
2. **Sin hardcode nuevo:** si tocas un archivo migrado, no dejes strings en el JSX.
3. **Fallback seguro:** si una clave falta, i18next muestra la clave misma (no crashea).
4. **Sin claves dinámicas:** preferir mapeos explícitos sobre interpolación de nombres de clave.
