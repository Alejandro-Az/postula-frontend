# Legacy And Migration Notes

Status: historical

## Usalo Cuando
- La tarea mencione documentación vieja, decisiones históricas o un refactor derivado de la adaptación desde Kaan Core.
- Encuentres instrucciones contradictorias y sospeches que vienen de una etapa anterior del proyecto.

## No Lo Uses Para
- Tomar decisiones nuevas de arquitectura, rutas o contratos.
- Justificar cambios si el código actual dice otra cosa.

## Fuente De Verdad
- El código actual y los docs activos mandan sobre este archivo.
- Revisa primero `src/app/router.tsx`, `docs/active/FRONTEND_INTEGRATION.md`, `docs/reference-core/CONTRACTS.md` y `docs/agents/source-of-truth.md`.

## Que Se Considera Legado
- Referencias a `docs/backend-integration.md`
- Instrucciones antiguas que describen el proyecto como una fase inicial del shell público
- Notas de migración que hablan de mover rutas o pantallas como si todavía no existieran
- Nombres históricos como `Job fAInder` cuando el código y la documentación vigente ya hablan de Postula

## Señales De Mezcla
- Mezcla instrucciones para agentes con especificaciones funcionales del producto
- Describe cambios futuros como si siguieran pendientes cuando ya están implementados
- Usa enlaces a documentos que ya no existen o cambiaron de nombre
- Combina límites de Kaan Core con decisiones de diseño específicas de Postula en un solo bloque

## Que Hacer Si Encuentras Inconsistencias
- No copies la instrucción vieja a nuevos documentos.
- Verifica primero el código actual.
- Si la regla sigue vigente, muévela a un doc temático.
- Si era una nota de migración ya resuelta, déjala fuera o márcala como histórica.

## Docs Relacionados
- `docs/agents/source-of-truth.md`
- `docs/agents/doc-governance.md`
