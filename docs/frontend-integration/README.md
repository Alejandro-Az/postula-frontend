# Postula - Guia de Integracion Frontend

Entrada modular para frontend del producto actual.

## Como leer esta documentacion

- Lee solo el capitulo que corresponda al flujo que vas a implementar.
- Usa `docs/CONTRACTS.md` cuando necesites confirmar contrato fuerte.
- Usa `docs/frontend-integration.md` solo para capacidades reusables del core.

## Mapa

1. [01-foundations.md](C:\xampp\htdocs\postula-backend\docs\frontend-integration\01-foundations.md)
   Envelope, auth, roles, permisos y comportamiento base.
2. [02-jobs-and-candidate.md](C:\xampp\htdocs\postula-backend\docs\frontend-integration\02-jobs-and-candidate.md)
   Busqueda, detalle, wizard, perfil candidato, guardados, reviews y dashboard.
3. [03-company.md](C:\xampp\htdocs\postula-backend\docs\frontend-integration\03-company.md)
   Registro empresa, perfil, vacantes, matching, solicitudes de CV e entrevistas.
4. [04-admin.md](C:\xampp\htdocs\postula-backend\docs\frontend-integration\04-admin.md)
   Panel admin de Postula.
5. [05-types-and-reference.md](C:\xampp\htdocs\postula-backend\docs\frontend-integration\05-types-and-reference.md)
   Tipos TypeScript y resumen rapido de endpoints.

## Regla de consumo eficiente

- No cargues todos los capitulos a la vez.
- Para una tarea puntual, abre primero el capitulo del flujo y solo despues la referencia.
- Si una duda es contractual, valida contra `docs/CONTRACTS.md`.
