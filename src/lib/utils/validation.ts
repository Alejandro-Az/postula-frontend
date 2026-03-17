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
