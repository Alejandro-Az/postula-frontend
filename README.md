# Kaan Core Frontend

Base de frontend administrativa reutilizable para el backend de Kaan Core.

## Estado Actual

- El baseline core Alpha ha sido aprobado para su reutilización.
- El alcance se limita únicamente a la plataforma core (autenticación, autoservicio, base de administración, observabilidad, centro de políticas).
- Los módulos específicos de negocio están intencionalmente fuera del alcance.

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

## Documentación Core

- [Arquitectura Técnica (Nivel 1)](docs/ARQUITECTURA.md)
- [Contratos de Integración de Frontend](docs/frontend-integration.md)
- [Matriz de Permisos y Capacidades](docs/frontend-permission-matrix.md)
- [Lista de Verificación de Regresión](docs/frontend-regression-checklist.md)
- [Aprobación Alpha (Sign-off)](docs/alpha-signoff.md)
- [Guía de Adaptación del Core](docs/core-adaptation-guide.md)
- [Lanzamiento del Baseline del Core](docs/core-baseline-release.md)
- [Guía de Internacionalización (i18n)](docs/i18n-guidelines.md)

## Internacionalización (i18n)

El core incluye soporte de internacionalización con `i18next` + `react-i18next`.

- **Idiomas soportados:** Español (`es`), Inglés (`en`)
- **Idioma por defecto:** Se detecta automáticamente del navegador. Fallback: `en`.
- **Archivos de traducción:** `src/locales/{idioma}/common.json`
- **Componentes migrados:** Login, Interfaz Principal (Sidebar, Topbar), Dashboard, Usuarios, Roles, Centro de Seguridad, Auditoría, Centro de Políticas, Perfil, Error Boundary

Para agregar traducciones o nuevos idiomas, consulta la [Guía de i18n](docs/i18n-guidelines.md).

## Nota sobre el Entorno Conocido

`npm run build` puede fallar en algunos entornos Windows con `spawn EPERM` (Vite/esbuild).
Valide la compilación en CI o en un entorno limpio antes de etiquetar una versión.

## Credenciales de Demostración (si se usa el seed del backend de demo)

| Correo Electrónico | Contraseña |
|---|---|
| `admin@demo.kaanforge.test` | `secret123` |
| `admin2@demo.kaanforge.test` | `secret123` |
| `admin@test.com` | `secret123` |
