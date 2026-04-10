# Postula — Guía de Integración con IA

> **Versión:** 1.0
> **Audiencia:** Desarrolladores que modifican o extienden las funcionalidades de IA
> **Última actualización:** Marzo 2026

---

## Introducción

Postula usa OpenAI para tres propósitos distintos:

1. **Embeddings** — convertir texto a vectores para búsqueda semántica
2. **Generación de documentos** — CV, cartas, entrevistas (texto libre)
3. **Estructuración de datos** — convertir texto crudo en JSON estructurado

Cada propósito tiene patrones distintos. Esta guía explica cómo funciona cada uno y qué considerar al modificarlos.

---

## Wrapper de OpenAI — `OpenAIService`

Toda comunicación con OpenAI pasa por `app/Services/OpenAIService.php`. Nunca usar la biblioteca de OpenAI directamente en controllers o jobs.

### Métodos disponibles

```php
// Genera un embedding de un texto (vector de 1536 dims)
$openAI->embed(string $text): array

// Genera embeddings de múltiples textos en una sola llamada API
$openAI->embedBatch(array $texts): array  // retorna float[][]

// Genera texto libre con un modelo y prompt
$openAI->generate(string $prompt, string $model = 'gpt-4o'): string
```

### ¿Cuándo usar `embed` vs `embedBatch`?

- `embed()` — cuando necesitas embedding de UN solo texto (búsqueda del usuario)
- `embedBatch()` — cuando tienes VARIOS textos (scraping de una página entera)

`embedBatch` es ~20× más económico que llamar `embed()` en un loop.

---

## Prompts — Convenciones

Todos los prompts viven en `app/Prompts/` como clases finales estáticas:

```php
final class MiPrompt
{
    public static function build(string $param1, string $param2): string
    {
        return <<<PROMPT
        ... instrucciones para el modelo ...
        PROMPT;
    }
}
```

**Reglas:**
- Sin constructor, sin dependencias
- Parámetros solo los datos necesarios (texto del CV, descripción de la vacante, etc.)
- Los prompts que deben retornar JSON deben decirlo explícitamente: "Responde ÚNICAMENTE con JSON válido"
- Truncar inputs largos antes de interpolar (`mb_substr($text, 0, 3000)`)
- El output se limpia siempre con `parseJson()` o similar

---

## Prompts de generación de documentos (CV Package)

Estos prompts generan texto libre para el candidato. Se llaman desde `CVGeneratorService`.

| Prompt | Input | Output | Modelo |
|---|---|---|---|
| `AdaptedCvPrompt` | CV del candidato + descripción de vacante | CV reescrito en texto | `gpt-4o` |
| `CoverLetterPrompt` | CV + vacante | Carta de presentación en texto | `gpt-4o` |
| `InterviewQuestionsPrompt` | CV + vacante | Lista de preguntas numeradas | `gpt-4o` |
| `StudyPlanPrompt` | CV + vacante | JSON con recursos y temas | `gpt-4o-mini` |
| `WhyApplyPrompt` | CV + vacante | JSON con análisis de compatibilidad | `gpt-4o` |

## Prompts del wizard de CV

### `CvDraftPrompt`

Genera un borrador de CV completo en texto plano a partir de los datos recopilados por el wizard. Se llama desde `CvWizardController::generate()`.

| Prompt | Input | Output | Modelo |
|---|---|---|---|
| `CvDraftPrompt` | Datos del wizard (experience, education, skills, languages, etc.) | CV en texto plano estructurado | `gpt-4o` (configurable vía `services.openai.generation_model`) |

**Comportamiento especial:** si `about_me` viene vacío, el prompt instruye a GPT a redactarlo automáticamente en 3-4 oraciones profesionales basándose en la experiencia y habilidades del candidato.

**Campos soportados:** `full_name`, `professional_title`, `years_of_experience`, `target_role`, `target_industry`, `about_me`, `experience`, `education`, `courses`, `technical_skills`, `soft_skills`, `personality` (strengths y weaknesses), `achievements`, `licenses` (max 5), `languages`, `challenges` (max 2), `links`.

El output es texto plano con secciones en MAYÚSCULAS (ej: `EXPERIENCIA PROFESIONAL`, `HABILIDADES TÉCNICAS`). No es JSON — no requiere `parseJson()`.

**Lineamientos activos de calidad para `CvDraftPrompt`:**
- Priorizar evidencia tecnica, contexto de proyecto e impacto real sobre listas genericas de responsabilidades.
- Reescribir tareas vagas para que suenen concretas y profesionales, sin inventar empresas, fechas, cargos ni tecnologias.
- Si faltan metricas verificables, expresar impacto cualitativo y defendible; no inventar porcentajes, dinero, usuarios ni resultados numericos.
- Agrupar habilidades por categorias relevantes en lugar de lanzarlas como una lista unica.
- Integrar logros y retos dentro de la experiencia cuando correspondan al mismo empleo; usar `PROYECTOS DESTACADOS` solo si realmente son independientes.
- Cada bullet de experiencia debe aterrizarse con al menos dos piezas entre: contexto o area, accion concreta, herramienta/metodo/stack y resultado funcional especifico.
- El prompt incluye una lista negra de frases vagas y ejemplos internos de bullet debil vs bullet fuerte para forzar redaccion mas concreta.
- Si existen `years_of_experience` o `target_role`, el prompt los usa para orientar seniority y narrativa principal del CV.
- El prompt ya no asume categorias tecnicas por defecto; intenta agrupar habilidades segun el perfil real del candidato.
- `experience` puede enriquecerse con campos universales como `context_or_area`, `main_responsibility`, `tools_or_methods_used`, `what_you_improved_or_delivered`, `challenge_faced` y `result_or_impact`.

---

## Prompts de estructuración (JSON)

Estos prompts transforman texto crudo en JSON estructurado. Siempre usar `parseJson()` para el output.

### `JobSummaryPrompt`

Convierte la descripción raw de una vacante en 4 secciones legibles:

```json
{
  "descripcion_puesto": "Resumen narrativo del rol...",
  "responsabilidades": ["Desarrollar APIs REST", "..."],
  "requisitos": ["3+ años PHP", "..."],
  "beneficios": ["Trabajo remoto", "..."]
}
```

### `WhyApplyPrompt`

Análisis de compatibilidad candidato-vacante:

```json
{
  "why_apply_paragraph": "...",
  "match_percentage": 78,
  "verdict": "Buena compatibilidad",
  "strong_points": [...],
  "areas_to_improve": [...],
  "reasons_in_favor": [...],
  "points_to_investigate": [...],
  "key_tips": {
    "for_this_vacancy": [...],
    "for_future_search": [...]
  }
}
```

### `StudyPlanPrompt`

Plan de estudio con recursos verificados:

```json
{
  "topics": [
    {
      "name": "Laravel",
      "relevance": "Alta",
      "priority": 1,
      "resources": [
        { "name": "Laravel Docs", "type": "documentation", "url": "https://laravel.com/docs" }
      ]
    }
  ]
}
```

Tipos de recurso válidos: `documentation`, `book`, `course`, `video`, `practice`, `podcast`

---

## parseJson — Manejo de respuestas JSON

GPT a veces envuelve el JSON en markdown fences (` ```json ... ``` `). Siempre limpiar antes de decodificar.

### En `CVGeneratorService`:

```php
private function parseJson(string $raw): array
{
    $cleaned = preg_replace('/^```(?:json)?\s*/m', '', $raw);
    $cleaned = preg_replace('/^```\s*$/m', '', (string) $cleaned);
    $decoded = json_decode(trim((string) $cleaned), true);
    return is_array($decoded) ? $decoded : ['raw' => $raw];
}
```

### En `JobDetailController` (retorna null en fallo):

```php
private function parseJson(string $raw): ?array
{
    $cleaned = preg_replace('/^```(?:json)?\s*/m', '', $raw);
    $cleaned = preg_replace('/^```\s*$/m', '', (string) $cleaned);
    $decoded = json_decode(trim((string) $cleaned), true);
    return is_array($decoded) ? $decoded : null;
}
```

> **Nota:** Si alguna vez se centraliza este helper, crear `app/Support/JsonParser.php` en lugar de duplicar.

---

## Modelos usados y cuándo cambiarlos

| Modelo | Uso actual | Cuándo cambiar |
|---|---|---|
| `text-embedding-3-small` | Todos los embeddings | Si se quiere más precisión: migrar a `text-embedding-3-large` (pero requiere re-embebber todas las vacantes) |
| `gpt-4o` | Generación de documentos de alta calidad | Si los costos se vuelven prohibitivos: migrar partes a `gpt-4o-mini` |
| `gpt-4o-mini` | Plan de estudio, descripción estructurada | Si la calidad no es suficiente: subir a `gpt-4o` |

### ⚠️ Cambio de modelo de embedding

Cambiar de `text-embedding-3-small` a otro modelo invalida **todos los embeddings existentes**. Los nuevos embeddings serían incompatibles dimensionalmente con los existentes.

Para migrar:
1. Actualizar `OpenAIService::embed()` y `embedBatch()` con el nuevo modelo
2. Re-embebber todas las vacantes: crear un comando artisan que recorra todos los `job_listings` y regenere `job_embedding`
3. Esto puede costar dinero si hay muchas vacantes

---

## Consideraciones de seguridad en prompts

### Inyección de prompt

El contenido de las vacantes (descriptions) viene de un scraper de terceros (Computrabajo). Un scraper malicioso o una empresa malintencionada podría insertar instrucciones en la descripción de una vacante para manipular las respuestas del modelo.

**Mitigación actual:** Los inputs se truncan a 3000 caracteres. El sistema prompt establece el rol claramente ("Eres un especialista en RR.HH.").

**Mitigación recomendada (no implementada):** Envolver el contenido del usuario entre delimitadores claros:
```
---DESCRIPCIÓN DE VACANTE---
{contenido_scrapeado}
---FIN DE DESCRIPCIÓN---
```

### Información sensible

El CV del candidato contiene información personal (nombre, teléfono, dirección). Verificar que el proveedor (OpenAI) no usa los datos de API para entrenar modelos. OpenAI ofrece el nivel `Zero Data Retention` para clientes enterprise.

---

## Agregar un nuevo prompt

1. Crear `app/Prompts/NuevoPrompt.php` siguiendo el patrón existente
2. Si retorna JSON: incluir instrucción explícita "Sin markdown, solo JSON válido"
3. Si retorna texto libre: no hay restricción especial
4. Llamarlo desde el servicio correspondiente usando `$openAI->generate($prompt, 'gpt-4o-mini')`
5. Para JSON: procesar con `parseJson()`
6. Documentar la estructura de output en `FRONTEND_INTEGRATION.md` si es expuesto al cliente

---

## Testing de prompts

La forma más rápida de probar un prompt modificado:

```bash
php artisan tinker
```

```php
$openAI = app(App\Services\OpenAIService::class);
$prompt = App\Prompts\MiPrompt::build("input de prueba");
$response = $openAI->generate($prompt, 'gpt-4o-mini');
echo $response;
```

Para prompts que retornan JSON, verificar que el output es parseable:
```php
$decoded = json_decode($response, true);
var_dump($decoded);
```
