# Docs Router

Este archivo existe para evitar lecturas inútiles.
No leas todo `docs/` por defecto. Entra solo al grupo que aplique.

## 1. Agentes E Instrucciones Operativas

Usa esto para trabajo de implementación, revisión y edición diaria.

- `../AGENTS.md`
- `../CLAUDE.md`
- `agents/*`

## 2. Ingeniería Activa

Lee estos docs solo si la tarea toca esa área concreta.

- `active/FRONTEND_INTEGRATION.md`
  Usa esto cuando la tarea toca contratos API, payloads, errores backend o integración frontend-backend.
- `active/POSTULA-TECNICA.md`
  Usa esto cuando necesitas contexto amplio de arquitectura del producto y módulos actuales.
- `active/POSTULA-ONBOARDING.md`
  Usa esto solo para setup inicial o incorporación de alguien nuevo.
- `active/POSTULA-MANTENIMIENTO.md`
  Usa esto para troubleshooting, operación, mantenimiento o handoff técnico.
- `active/frontend-regression-checklist.md`
  Usa esto antes de release, QA manual o cambios de alto impacto.
- `active/frontend-permission-matrix.md`
  Usa esto cuando toques guards, permisos, capacidades o rutas protegidas.
- `active/i18n-guidelines.md`
  Usa esto cuando cambies traducciones o infraestructura i18n.

## 3. Referencia Core / Legado Util

No empieces por estos docs para tareas normales de Postula.
Léelos solo si estás tocando límites heredados de Kaan Core o validando historia técnica.

- `reference-core/ARQUITECTURA.md`
- `reference-core/CONTRACTS.md`
- `reference-core/core-adaptation-guide.md`
- `reference-core/security-center.md`

## 4. Históricos

No uses estos docs como fuente de verdad para trabajo nuevo salvo que el usuario pida contexto histórico o auditoría documental.

- `historical/alpha-signoff.md`
- `historical/core-baseline-release.md`

## 5. Producto, Comercial Y Manuales

No los leas para programar salvo que la tarea sea de contenido, UX, soporte, ventas o documentación funcional.

- `product/POSTULA-COMERCIAL.md`
- `product/PRODUCTO.md`
- `product/manual-administrador.md`
- `product/manual-cliente.md`

## Regla De Prioridad

Si dos documentos se contradicen:

1. Gana el código actual del área afectada.
2. Luego el doc activo más específico.
3. Luego el índice de agentes en `agents/source-of-truth.md`.
4. Los docs históricos nunca mandan sobre el código actual.
