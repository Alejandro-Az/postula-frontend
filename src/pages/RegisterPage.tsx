// src/pages/RegisterPage.tsx

import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { getMe, register as registerApi } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';
import useAuthStore from '@/lib/store/authStore';
import { createPasswordComplexitySchema } from '@/lib/utils/validation';

type FormValues = {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
};

const RegisterPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const setAuth = useAuthStore((state) => state.setAuth);
    const setProfile = useAuthStore((state) => state.setProfile);

    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const { cooldown, isCoolingDown, startCooldown } = useCooldown();

    const redirectTo = useMemo(() => {
        const state = location.state as { from?: string } | null;
        return state?.from || '/dashboard';
    }, [location.state]);

    const schema = useMemo(
        () =>
            z
                .object({
                    name: z.string().trim().min(2, t('auth.validation.nameMin')),
                    email: z.string().email(t('auth.validation.emailInvalid')),
                    password: createPasswordComplexitySchema(t),
                    password_confirmation: z.string().trim().min(1, t('auth.validation.passwordConfirmRequired')),
                })
                .refine((data) => data.password.trim() === data.password_confirmation.trim(), {
                    message: t('auth.validation.passwordMismatch'),
                    path: ['password_confirmation'],
                }),
        [t],
    );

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
            const result = await registerApi({
                name: data.name,
                email: data.email,
                password: data.password,
                password_confirmation: data.password_confirmation,
            });

            if (!result.ok) {
                if (result.error.code === 'REGISTRATION_DISABLED') {
                    setErrorMessage(t('auth.errors.registrationDisabled'));
                    return;
                }

                if (
                    result.error.code === 'VALIDATION_ERROR' &&
                    result.error.details
                ) {
                    const details = result.error.details;

                    if (details.name?.[0]) {
                        setError('name', { message: details.name[0] });
                    }

                    if (details.email?.[0]) {
                        setError('email', { message: details.email[0] });
                    }

                    if (details.password?.[0]) {
                        setError('password', { message: details.password[0] });
                    }

                    if (details.password_confirmation?.[0]) {
                        setError('password_confirmation', {
                            message: details.password_confirmation[0],
                        });
                    }

                    return;
                }

                if (
                    result.error.code === 'AUTH_TOO_MANY_REQUESTS' ||
                    result.error.code === 'AUTH_TOO_MANY_ATTEMPTS'
                ) {
                    const seconds = result.retryAfter ?? 60;
                    startCooldown(seconds);
                    setErrorMessage(t('auth.cooldown', { seconds }));
                    return;
                }

                setErrorMessage(result.error.message || t('auth.errors.unexpected'));
                return;
            }

            const response = result.data;

            if (response.access_token && response.user) {
                setAuth(
                    {
                        id: response.user.id,
                        name: response.user.name,
                        email: response.user.email,
                    },
                    response.access_token,
                    response.expires_in ?? 3600,
                );

                const meResult = await getMe();

                if (meResult.ok) {
                    setProfile(
                        {
                            id: meResult.data.id,
                            name: meResult.data.name,
                            email: meResult.data.email,
                            username: meResult.data.username,
                        },
                        meResult.data.roles,
                        meResult.data.permissions,
                    );
                }

                toast.success(t('auth.register.success'));
                navigate(redirectTo, { replace: true });
                return;
            }

            toast.success(t('auth.register.requiresVerification'));
            navigate('/login', { replace: true });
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
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">{t('auth.register.title')}</h1>
                    <p className="mt-2 text-[#7A8394]">{t('auth.register.subtitle')}</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <Input
                        label={t('auth.register.fullName')}
                        type="text"
                        error={errors.name?.message}
                        {...register('name')}
                    />

                    <Input
                        label={t('users.form.email')}
                        type="email"
                        placeholder={t('auth.placeholders.email')}
                        error={errors.email?.message}
                        {...register('email')}
                    />

                    <Input
                        label={t('auth.password')}
                        type="password"
                        placeholder={t('auth.placeholders.password')}
                        error={errors.password?.message}
                        {...register('password')}
                    />

                    <Input
                        label={t('users.form.passwordConfirmation')}
                        type="password"
                        placeholder={t('auth.placeholders.password')}
                        error={errors.password_confirmation?.message}
                        {...register('password_confirmation')}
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
                        {isLoading ? t('auth.register.creatingAccount') : t('auth.register.createAccount')}
                    </Button>
                </form>

                <div className="mt-6 text-center text-sm">
                    <Link to="/login" className="text-[#7A8394] transition-colors hover:text-[#C9A84C]">
                        {t('auth.register.alreadyHaveAccount')}{' '}
                        <span className="text-[#C9A84C]">{t('auth.register.signIn')}</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;

