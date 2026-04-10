// src/pages/ResetPasswordPage.tsx

import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Loader2, KeyRound } from 'lucide-react';

import { resetPassword } from '@/lib/api/authApi';
import { createPasswordComplexitySchema } from '@/lib/utils/validation';

function makeResetPasswordSchema(t: (key: string, opts?: Record<string, unknown>) => string) {
    return z
        .object({
            password: createPasswordComplexitySchema(t),
            password_confirmation: z.string().trim().min(1, t('auth.validation.passwordConfirmRequired')),
        })
        .refine((data) => data.password.trim() === data.password_confirmation.trim(), {
            message: t('auth.validation.passwordMismatch'),
            path: ['password_confirmation'],
        });
}

type FormValues = z.infer<ReturnType<typeof makeResetPasswordSchema>>;

const ResetPasswordPage: React.FC = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const token = useMemo(() => searchParams.get('token')?.trim() ?? '', [searchParams]);
    const email = useMemo(() => searchParams.get('email')?.trim() ?? '', [searchParams]);

    const schema = useMemo(() => makeResetPasswordSchema(t), [t]);

    const {
        register,
        handleSubmit,
        formState: { errors },
        setError,
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
    });

    const onSubmit = async (data: FormValues) => {
        setIsLoading(true);
        setErrorMessage('');

        try {
            const result = await resetPassword({
                email,
                token,
                password: data.password,
                password_confirmation: data.password_confirmation,
            });

            if (!result.ok) {
                if (result.error.code === 'AUTH_PASSWORD_RESET_INVALID') {
                    setErrorMessage(t('auth.resetPassword.invalidLinkError'));
                    return;
                }

                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    if (result.error.details.password?.[0]) {
                        setError('password', { message: result.error.details.password[0] });
                    }
                    if (result.error.details.password_confirmation?.[0]) {
                        setError('password_confirmation', {
                            message: result.error.details.password_confirmation[0],
                        });
                    }
                    if (result.error.details.email?.[0] || result.error.details.token?.[0]) {
                        setErrorMessage(
                            result.error.details.email?.[0] ||
                            result.error.details.token?.[0] ||
                            result.error.message,
                        );
                    }
                    return;
                }

                setErrorMessage(result.error.message || t('auth.errors.unexpected'));
                return;
            }

            toast.success(t('auth.resetPassword.success'));
            navigate('/login', { replace: true });
        } finally {
            setIsLoading(false);
        }
    };

    const pageWrapper = (children: React.ReactNode) => (
        <div
            className="flex min-h-screen items-center justify-center p-4"
            style={{ backgroundColor: 'var(--postula-bg)' }}
        >
            <div className="w-full max-w-md space-y-6">
                {/* Logo */}
                <Link to="/" className="flex items-center justify-center gap-3 transition-opacity hover:opacity-80">
                    <img
                        src="/logo-icon.png"
                        alt=""
                        aria-hidden="true"
                        className="h-10 w-10 rounded-xl object-contain"
                    />
                    <span className="text-xl font-bold tracking-tight" style={{ color: 'var(--postula-text)' }}>
                        Job f<span style={{ color: '#0E9F6E' }}>AI</span>nder
                    </span>
                </Link>
                {children}
            </div>
        </div>
    );

    if (!token || !email) {
        return pageWrapper(
            <div
                className="rounded-2xl p-8 text-center space-y-6"
                style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
            >
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                        {t('auth.resetPassword.invalidLinkTitle')}
                    </h1>
                    <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                        {t('auth.resetPassword.invalidLinkMessage')}
                    </p>
                </div>
                <Link to="/forgot-password" className="public-btn-primary inline-block text-center">
                    {t('auth.resetPassword.requestNewLink')}
                </Link>
                <div>
                    <Link to="/login" className="text-sm font-medium hover:underline" style={{ color: 'var(--postula-blue)' }}>
                        ← {t('auth.forgotPasswordPage.backToSignIn')}
                    </Link>
                </div>
            </div>
        );
    }

    return pageWrapper(
        <div
            className="rounded-2xl p-8 space-y-6"
            style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
        >
            <div className="flex items-center gap-3">
                <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: 'rgba(14,159,110,0.12)' }}
                >
                    <KeyRound size={18} style={{ color: '#0E9F6E' }} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                        {t('auth.resetPassword.title')}
                    </h1>
                    <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                        {t('auth.resetPassword.subtitle')}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div>
                    <label
                        htmlFor="reset-password"
                        className="mb-1.5 block text-sm font-medium"
                        style={{ color: 'var(--postula-text)' }}
                    >
                        {t('auth.resetPassword.newPassword')}
                    </label>
                    <input
                        id="reset-password"
                        type="password"
                        placeholder={t('auth.placeholders.password')}
                        className={`public-input${errors.password ? ' public-input--error' : ''}`}
                        autoComplete="new-password"
                        {...register('password')}
                    />
                    {errors.password && (
                        <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                            {errors.password.message}
                        </p>
                    )}
                </div>

                <div>
                    <label
                        htmlFor="reset-password-confirm"
                        className="mb-1.5 block text-sm font-medium"
                        style={{ color: 'var(--postula-text)' }}
                    >
                        {t('users.form.passwordConfirmation')}
                    </label>
                    <input
                        id="reset-password-confirm"
                        type="password"
                        placeholder={t('auth.placeholders.password')}
                        className={`public-input${errors.password_confirmation ? ' public-input--error' : ''}`}
                        autoComplete="new-password"
                        {...register('password_confirmation')}
                    />
                    {errors.password_confirmation && (
                        <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                            {errors.password_confirmation.message}
                        </p>
                    )}
                </div>

                {errorMessage && (
                    <div
                        className="rounded-lg px-4 py-3 text-sm"
                        role="alert"
                        style={{
                            backgroundColor: 'var(--postula-error-bg)',
                            border: '1px solid var(--postula-error-border)',
                            color: 'var(--postula-error-text)',
                        }}
                    >
                        {errorMessage}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={isLoading}
                    className="public-btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
                >
                    {isLoading && <Loader2 size={16} className="animate-spin" />}
                    {isLoading ? t('auth.resetPassword.resetting') : t('auth.resetPassword.resetButton')}
                </button>
            </form>

            <div className="text-center">
                <Link
                    to="/login"
                    className="text-sm font-medium hover:underline"
                    style={{ color: 'var(--postula-blue)' }}
                >
                    ← {t('auth.forgotPasswordPage.backToSignIn')}
                </Link>
            </div>
        </div>
    );
};

export default ResetPasswordPage;
