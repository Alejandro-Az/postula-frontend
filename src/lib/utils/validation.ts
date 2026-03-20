import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 12;

/**
 * Esquema base para validación de contraseñas de Kaan Core.
 * Cumple con: 12+ caracteres, mayúscula, minúscula y número.
 */
export const passwordComplexitySchema = z
    .string()
    .trim()
    .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number');

/**
 * Factory que devuelve el mismo esquema de contraseña con mensajes traducidos.
 * Usar dentro de useMemo([t]) para que los mensajes sigan el idioma activo.
 */
export function createPasswordComplexitySchema(t: (key: string, opts?: Record<string, unknown>) => string) {
    return z
        .string()
        .trim()
        .min(PASSWORD_MIN_LENGTH, t('auth.validation.passwordMin', { count: PASSWORD_MIN_LENGTH }))
        .regex(/[A-Z]/, t('auth.validation.passwordUppercase'))
        .regex(/[a-z]/, t('auth.validation.passwordLowercase'))
        .regex(/[0-9]/, t('auth.validation.passwordNumber'));
}
