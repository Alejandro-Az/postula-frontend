// src/pages/ForgotPasswordPage.tsx

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Mail } from 'lucide-react';

import { forgotPassword } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';

function makeForgotPasswordSchema(t: (key: string) => string) {
    return z.object({ email: z.string().email(t('auth.validation.emailInvalid')) });
}

type FormValues = z.infer<ReturnType<typeof makeForgotPasswordSchema>>;

const ForgotPasswordPage: React.FC = () => {
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const { cooldown, isCoolingDown, startCooldown } = useCooldown();

    const schema = useMemo(() => makeForgotPasswordSchema(t), [t]);

    const {
        register,
        handleSubmit,
        formState: { errors },
        setError,
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
    });

    const onSubmit = async (data: FormValues) => {
        if (isCoolingDown) return;

        setIsLoading(true);
        setErrorMessage('');

        try {
            const result = await forgotPassword(data.email);

            if (!result.ok) {
                if (result.error.code === 'AUTH_TOO_MANY_ATTEMPTS') {
                    const seconds = result.retryAfter ?? 60;
                    startCooldown(seconds);
                    setErrorMessage(t('auth.cooldown', { seconds }));
                    return;
                }

                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    if (result.error.details.email?.[0]) {
                        setError('email', { message: result.error.details.email[0] });
                        return;
                    }
                }

                setErrorMessage(result.error.message || t('auth.errors.unexpected'));
                return;
            }

            setIsSubmitted(true);
        } finally {
            setIsLoading(false);
        }
    };

    return (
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

                {/* Card */}
                <div
                    className="rounded-2xl p-8 space-y-6"
                    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                >
                    {!isSubmitted ? (
                        <>
                            <div>
                                <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                                    {t('auth.forgotPasswordPage.title')}
                                </h1>
                                <p className="mt-1 text-sm" style={{ color: 'var(--postula-muted)' }}>
                                    {t('auth.forgotPasswordPage.subtitle')}
                                </p>
                            </div>

                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                                <div>
                                    <label
                                        htmlFor="forgot-email"
                                        className="mb-1.5 block text-sm font-medium"
                                        style={{ color: 'var(--postula-text)' }}
                                    >
                                        {t('users.form.email')}
                                    </label>
                                    <input
                                        id="forgot-email"
                                        type="email"
                                        placeholder={t('auth.placeholders.email')}
                                        className={`public-input${errors.email ? ' public-input--error' : ''}`}
                                        autoComplete="email"
                                        {...register('email')}
                                    />
                                    {errors.email && (
                                        <p className="mt-1 text-sm" style={{ color: 'var(--postula-error)' }}>
                                            {errors.email.message}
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

                                {isCoolingDown && (
                                    <div
                                        className="rounded-lg px-4 py-3 text-sm"
                                        style={{
                                            backgroundColor: 'var(--postula-warn-bg)',
                                            border: '1px solid var(--postula-warn-border)',
                                            color: 'var(--postula-warn-text)',
                                        }}
                                    >
                                        {t('auth.cooldown', { seconds: cooldown })}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading || isCoolingDown}
                                    className="public-btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isLoading && <Loader2 size={16} className="animate-spin" />}
                                    {isLoading
                                        ? t('auth.forgotPasswordPage.sending')
                                        : t('auth.forgotPasswordPage.sendResetLink')}
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className="text-center space-y-4 py-2">
                            <div
                                className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
                                style={{ backgroundColor: 'rgba(14,159,110,0.12)' }}
                            >
                                <Mail size={30} style={{ color: '#0E9F6E' }} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                                    {t('auth.forgotPasswordPage.checkEmailTitle')}
                                </h1>
                                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--postula-muted)' }}>
                                    {t('auth.forgotPasswordPage.checkInboxMessage')}
                                </p>
                            </div>
                        </div>
                    )}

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
            </div>
        </div>
    );
};

export default ForgotPasswordPage;
