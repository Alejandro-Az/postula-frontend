// src/lib/api/wizardHelpers.ts

/**
 * Canonical separator used to store responsibilities and achievements in a single field.
 */
export const ACHIEVEMENTS_SEP = '\n\nLogros clave:\n'

/**
 * Fallback separators to handle cases where the backend strips or normalizes newlines.
 */
const ACHIEVEMENTS_SEP_FALLBACKS = [
  '\nLogros clave:\n',
  '\n\nLogros clave:',
  '\nLogros clave:',
  'Logros clave:\n',
  'Logros clave:',
]

/**
 * Splits the internal description string into responsibilities and achievements.
 * Tries the canonical separator first, then fallbacks in case the backend
 * normalizes whitespace around the marker.
 */
export function splitExpDescription(desc: string): { responsibilities: string; achievements: string } {
  // Try canonical separator first
  const canonical = desc.indexOf(ACHIEVEMENTS_SEP)
  if (canonical !== -1) {
    return {
      responsibilities: desc.slice(0, canonical),
      achievements: desc.slice(canonical + ACHIEVEMENTS_SEP.length),
    }
  }

  // Try fallback separators
  for (const sep of ACHIEVEMENTS_SEP_FALLBACKS) {
    const idx = desc.indexOf(sep)
    if (idx !== -1) {
      return {
        responsibilities: desc.slice(0, idx).trimEnd(),
        achievements: desc.slice(idx + sep.length).trimStart(),
      }
    }
  }

  return { responsibilities: desc, achievements: '' }
}

/**
 * Joins responsibilities and achievements into a single internal description string.
 */
export function joinExpDescription(responsibilities: string, achievements: string): string {
  if (!achievements.trim()) return responsibilities
  return `${responsibilities}${ACHIEVEMENTS_SEP}${achievements}`
}
