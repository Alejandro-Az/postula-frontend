# Mapa de Documentación

> Este archivo separa qué documentos describen el **core reusable**, cuáles describen el **estado del repositorio**, y cuáles pertenecen al **producto Postula**.

---

## 1. Gobernanza y operación del repositorio

Leer cuando la tarea afecte forma de trabajo, alcance o interpretación documental.

| Documento | Rol |
|---|---|
| `AGENTS.md` | Núcleo normativo y matriz de carga |
| `STATUS.md` | Estado actual del repositorio y fase vigente |
| `.ai/agent-context/*.md` | Anexos operativos cargables bajo demanda |
| `.ai/workflows/*.md` | Flujo de trabajo por tipo de tarea |
| `.ai/skill-profiles/*.md` | Profiles activados por workflow |
| `CLAUDE.md` | Bootstrap corto para Claude Code |

## 2. Documentación reusable de Kaan Core

Leer cuando la tarea afecte capacidades base, integración reusable o posicionamiento del core.

| Documento | Rol |
|---|---|
| `docs/CONTRACTS.md` | Contratos formales y referencia de mayor precedencia |
| `docs/GETTING-STARTED.md` | Guía de adopción del core reusable |
| `docs/PRODUCTO.md` | Documento de producto de Kaan Core |
| `docs/PITCH_COMERCIAL.md` | Pitch comercial del core |
| `docs/PRODUCTION-READINESS.md` | Checklist y criterios operativos del core |
| `docs/security-center.md` | Centro de seguridad del core |
| `docs/policy-center.md` | Centro de políticas del core |
| `docs/COMMANDS.md` | Comandos operativos del proyecto |
| `README.md` | Entrada general del proyecto |
| `DOCUMENTATION.md` | Documentación técnica general del core |

## 3. Documentación específica de Postula

Leer cuando la tarea afecte comportamiento, onboarding o producto del repo actual.

| Documento | Rol |
|---|---|
| `FRONTEND_INTEGRATION.md` | Integración frontend real del producto actual |
| `docs/frontend-integration/*.md` | Capítulos modulares de integración frontend de Postula |
| `docs/POSTULA-ARQUITECTURA.md` | Arquitectura de Postula sobre Kaan Core |
| `docs/POSTULA-IA.md` | Uso de IA y prompts del producto |
| `docs/POSTULA-MANTENIMIENTO.md` | Operación y mantenimiento de Postula |
| `docs/POSTULA-ONBOARDING.md` | Onboarding específico del repo/producto |
| `docs/POSTULA-PRODUCTO.md` | Documento de producto de Postula |
| `docs/POSTULA-SCRAPING.md` | Diseño y reglas de scraping del producto |

## 4. Regla de interpretación

Si hay mezcla temática, interpretar así:

1. Primero distinguir si el tema pertenece al **core reusable** o al **producto Postula**
2. Si es governance, obedecer `AGENTS.md`
3. Si es estado vigente del repo, leer `STATUS.md`
4. Si es detalle operativo puntual, cargar solo el anexo o doc específico

## 5. Regla anti-contaminación

No promover automáticamente a “regla general del core” nada que exista solo porque este repositorio hoy aloja Postula.

---

_Versión: 1.0.0 · Última actualización: 2026-04-01_
