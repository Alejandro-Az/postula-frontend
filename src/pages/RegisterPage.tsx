// src/pages/RegisterPage.tsx

import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { getMe, register as registerApi } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';
import useAuthStore from '@/lib/store/authStore';

const schema = z
    .object({
        name: z.string().min(2, 'Name must be at least 2 characters'),
        email: z.string().email('Please enter a valid email address'),
        password: z
            .string()
            .min(12, 'Password must be at least 12 characters')
            .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
            .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
            .regex(/[0-9]/, 'Password must contain at least one number'),
        password_confirmation: z.string().min(12, 'Please confirm your password'),
    })
    .refine((data) => data.password === data.password_confirmation, {
        message: 'Passwords do not match',
        path: ['password_confirmation'],
    });

type FormValues = z.infer<typeof schema>;

const RegisterPage: React.FC = () => {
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
                    setErrorMessage('Registration is currently disabled.');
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
                    setErrorMessage(`Too many attempts. Please wait ${seconds}s.`);
                    return;
                }

                setErrorMessage(result.error.message || 'An unexpected error occurred.');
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

                toast.success('Account created successfully.');
                navigate(redirectTo, { replace: true });
                return;
            }

            toast.success('Account created. Please verify your email before signing in.');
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
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Create Account</h1>
                    <p className="mt-2 text-[#7A8394]">Sign up for a new account</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <Input
                        label="Full Name"
                        type="text"
                        placeholder="John Doe"
                        error={errors.name?.message}
                        {...register('name')}
                    />

                    <Input
                        label="Email"
                        type="email"
                        placeholder="you@example.com"
                        error={errors.email?.message}
                        {...register('email')}
                    />

                    <Input
                        label="Password"
                        type="password"
                        placeholder="••••••••"
                        error={errors.password?.message}
                        {...register('password')}
                    />

                    <Input
                        label="Confirm Password"
                        type="password"
                        placeholder="••••••••"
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
                            Please wait {cooldown}s.
                        </div>
                    )}

                    <Button
                        type="submit"
                        variant="gold"
                        className="w-full"
                        disabled={isLoading || isCoolingDown}
                    >
                        {isLoading ? 'Creating Account...' : 'Create Account'}
                    </Button>
                </form>

                <div className="mt-6 text-center text-sm">
                    <Link to="/login" className="text-[#7A8394] transition-colors hover:text-[#C9A84C]">
                        Already have an account? <span className="text-[#C9A84C]">Sign In</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default RegisterPage;

