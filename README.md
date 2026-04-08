# Kaan Core Frontend

Base de frontend administrativa reutilizable para el backend de Kaan Core.

## Estado Actual

- **v0.2.0-alpha** — Todos los contratos del backend están implementados al 100 %.
- Módulos activos: Auth completo, Usuarios, Roles, Auditoría, Seguridad, Cuentas de Servicio + API Keys, Policy Center.
- Token refresh transparente implementado en `apiClient` (serializado, sin loops).
- Cobertura i18n completa en ES/EN incluyendo todas las páginas de auth.
- Feature flags por módulo (`serviceAccountsEnabled`, `policyCenterEnabled`) gestionados desde `/health`.
- El alcance se limita a la plataforma core — los módulos de negocio específicos están fuera de alcance por diseño.

## Inicio Rápido

1. Instalar dependencias:
   - `npm install`
2. Configurar el endpoint de la API en `.env`:
   - `VITE_API_URL=http://localhost:8000/api/v1`
3. Ejecutar en modo desarrollo:
   - `npm run dev`
4. Validar calidad:
   - `npm run lint`
   - `npx tsc -b`

## Manuales de Usuario

| Documento | Audiencia |
|---|---|
| [Manual del Administrador](docs/product/manual-administrador.md) | Operador/proveedor — cubre todas las secciones incluyendo Policy Center, Service Accounts y gestión de deployments para clientes |
| [Manual del Cliente](docs/product/manual-cliente.md) | Administrador del sistema contratado — cubre usuarios, roles, auditoría y seguridad |

## Documentación Core

- [Arquitectura Técnica (Nivel 1)](docs/reference-core/ARQUITECTURA.md)
- [Contratos de Integración de Frontend (Nivel 2)](docs/active/FRONTEND_INTEGRATION.md)
- [Documentación de Producto (Nivel 3)](docs/product/PRODUCTO.md)
- [Contratos Globales de API](docs/reference-core/CONTRACTS.md)
- [Matriz de Permisos y Capacidades](docs/active/frontend-permission-matrix.md)
- [Lista de Verificación de Regresión](docs/active/frontend-regression-checklist.md)
- [Aprobación Alpha (Sign-off)](docs/historical/alpha-signoff.md)
- [Guía de Adaptación del Core](docs/reference-core/core-adaptation-guide.md)
- [Lanzamiento del Baseline del Core](docs/historical/core-baseline-release.md)
- [Guía de Internacionalización (i18n)](docs/active/i18n-guidelines.md)

## Internacionalización (i18n)

El core incluye soporte de internacionalización con `i18next` + `react-i18next`.

- **Idiomas soportados:** Español (`es`), Inglés (`en`)
- **Idioma por defecto:** Se detecta automáticamente del navegador. Fallback: `en`.
- **Archivos de traducción:** `src/locales/{idioma}/common.json`
- **Componentes migrados:** Login, Registro, Recuperación de contraseña, Verificación de email, Interfaz Principal (Sidebar, Topbar), Dashboard, Usuarios, Roles, Centro de Seguridad, Auditoría, Cuentas de Servicio, Centro de Políticas, Perfil, Error Boundary

Para agregar traducciones o nuevos idiomas, consulta la [Guía de i18n](docs/active/i18n-guidelines.md).

## CI Gate Obligatorio

El proyecto incluye un workflow de GitHub Actions (`.github/workflows/ci.yml`) que se ejecuta automáticamente en cada PR y push a `main`:

1. **Lint** (`npm run lint`)
2. **Build** (`npm run build`, incluye verificación de TypeScript vía `tsc -b`)
3. **Tests** (`npm run test`)

> Si alguno de estos pasos falla, el merge queda bloqueado para proteger la rama de producción.

## Nota sobre el Entorno Conocido

`npm run build` puede fallar en algunos entornos Windows con `spawn EPERM` (Vite/esbuild).
Valide la compilación en CI o en un entorno limpio antes de etiquetar una versión.

## Credenciales de Demostración (si se usa el seed del backend de demo)

| Correo Electrónico | Contraseña |
|---|---|
| `admin@demo.kaanforge.test` | `Secret123456` |
| `admin2@demo.kaanforge.test` | `Secret123456` |
| `admin@test.com` | `Secret123456` |
