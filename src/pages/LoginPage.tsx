// src/pages/LoginPage.tsx

import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { getMe, login } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';
import useAuthStore from '@/lib/store/authStore';

const loginSchema = z.object({
    login: z.string().min(1, 'Login is required'),
    password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const LoginPage: React.FC = () => {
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
    } = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginFormValues) => {
        if (isCoolingDown) {
            return;
        }

        setIsLoading(true);
        setErrorMessage('');

        try {
            const result = await login(data.login, data.password);

            if (!result.ok) {
                switch (result.error.code) {
                    case 'AUTH_INVALID':
                        setErrorMessage('Invalid credentials. Please try again.');
                        break;

                    case 'AUTH_USER_INACTIVE':
                        setErrorMessage('Your account is inactive. Please contact support.');
                        break;

                    case 'AUTH_EMAIL_NOT_VERIFIED':
                        setErrorMessage('Your email is not verified yet. Please check your inbox before signing in.');
                        break;

                    case 'AUTH_TOO_MANY_ATTEMPTS': {
                        const seconds = result.retryAfter ?? 60;
                        startCooldown(seconds);
                        setErrorMessage(`Too many login attempts. Please wait ${seconds}s.`);
                        break;
                    }

                    case 'AUTH_ACCOUNT_LOCKED':
                        setErrorMessage('Your account is temporarily locked due to failed attempts. Please try again later.');
                        break;

                    case 'VALIDATION_ERROR':
                        setErrorMessage(result.error.message);
                        break;

                    default:
                        setErrorMessage(result.error.message || 'An unexpected error occurred.');
                        break;
                }

                return;
            }

            const { access_token, expires_in, user } = result.data;

            setAuth(
                {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    username: user.username,
                },
                access_token,
                expires_in,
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

            toast.success('Login successful. Welcome back.');
            navigate(redirectTo, { replace: true });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center p-4">
            <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8">
                <div className="mb-8 text-center">
                    <img
                        src="https://horizons-cdn.hostinger.com/ab521de9-4c5a-4367-8094-4acc715d780c/af930679df27304eddeb07c98e4793a1.png"
                        alt="Kaan Forge"
                        className="mx-auto mb-6 h-20 w-20"
                        style={{ filter: 'drop-shadow(0 0 16px rgba(201, 168, 76, 0.7))' }}
                    />
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Welcome Back</h1>
                    <p className="mt-2 text-[#7A8394]">Sign in to your account</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <Input
                        label="Email or Username"
                        type="text"
                        placeholder="you@example.com"
                        error={errors.login?.message}
                        {...register('login')}
                    />

                    <Input
                        label="Password"
                        type="password"
                        placeholder="••••••••"
                        error={errors.password?.message}
                        {...register('password')}
                    />

                    {errorMessage && (
                        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-center text-sm text-red-300">
                            {errorMessage}
                        </div>
                    )}

                    {isCoolingDown && (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-center text-sm text-amber-300">
                            Too many attempts. Please wait {cooldown}s.
                        </div>
                    )}

                    <Button
                        type="submit"
                        variant="gold"
                        className="w-full"
                        disabled={isLoading || isCoolingDown}
                    >
                        {isLoading ? 'Signing in...' : 'Sign In'}
                    </Button>
                </form>

                <div className="mt-6 flex flex-col items-center gap-2 text-sm text-[#7A8394]">
                    <Link to="/forgot-password" className="transition-colors hover:text-[#C9A84C]">
                        Forgot your password?
                    </Link>

                    <Link to="/register" className="transition-colors hover:text-[#C9A84C]">
                        Don&apos;t have an account? <span className="text-[#C9A84C]">Sign Up</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
