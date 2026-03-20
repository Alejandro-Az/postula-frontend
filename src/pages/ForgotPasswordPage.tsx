// src/pages/ForgotPasswordPage.tsx

import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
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
        if (isCoolingDown) {
            return;
        }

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
        <div className="flex min-h-screen items-center justify-center p-4">
            <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8">
                <div className="mb-8 text-center">
                    <img
                        src="/logo.png"
                        alt="Kaan Forge"
                        className="mx-auto mb-6 h-20 w-20"
                        style={{ filter: 'drop-shadow(0 0 16px rgba(201, 168, 76, 0.7))' }}
                    />
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">
                        {isSubmitted
                            ? t('auth.forgotPasswordPage.checkEmailTitle')
                            : t('auth.forgotPasswordPage.title')}
                    </h1>
                    <p className="mt-2 text-[#7A8394]">
                        {isSubmitted
                            ? t('auth.forgotPasswordPage.checkEmailSubtitle')
                            : t('auth.forgotPasswordPage.subtitle')}
                    </p>
                </div>

                {!isSubmitted ? (
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <Input
                            label={t('users.form.email')}
                            type="email"
                            placeholder={t('auth.placeholders.email')}
                            error={errors.email?.message}
                            {...register('email')}
                        />

                        {errorMessage && (
                            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center text-sm text-red-300">
                                {errorMessage}
                            </div>
                        )}

                        {isCoolingDown && (
                            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-center text-sm text-amber-300">
                                {t('auth.cooldown', { seconds: cooldown })}
                            </div>
                        )}

                        <Button
                            type="submit"
                            variant="gold"
                            className="w-full"
                            disabled={isLoading || isCoolingDown}
                        >
                            {isLoading
                                ? t('auth.forgotPasswordPage.sending')
                                : t('auth.forgotPasswordPage.sendResetLink')}
                        </Button>
                    </form>
                ) : (
                    <div className="rounded-lg border border-[#1AAE7A]/30 bg-[#1AAE7A]/10 p-4 text-center text-sm text-[#1AAE7A]">
                        {t('auth.forgotPasswordPage.checkInboxMessage')}
                    </div>
                )}

                <div className="mt-6 text-center text-sm">
                    <Link to="/login" className="text-[#7A8394] transition-colors hover:text-[#C9A84C]">
                        {t('auth.forgotPasswordPage.backToSignIn')}
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;

