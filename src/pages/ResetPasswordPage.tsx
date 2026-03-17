// src/pages/ResetPasswordPage.tsx

import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { resetPassword } from '@/lib/api/authApi';

const schema = z
    .object({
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

const ResetPasswordPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const token = useMemo(() => searchParams.get('token')?.trim() ?? '', [searchParams]);
    const email = useMemo(() => searchParams.get('email')?.trim() ?? '', [searchParams]);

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
                    setErrorMessage('This reset link is invalid or has expired. Please request a new one.');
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

                    if (
                        result.error.details.email?.[0] ||
                        result.error.details.token?.[0]
                    ) {
                        setErrorMessage(
                            result.error.details.email?.[0] ||
                            result.error.details.token?.[0] ||
                            result.error.message,
                        );
                    }

                    return;
                }

                setErrorMessage(result.error.message || 'An unexpected error occurred.');
                return;
            }

            toast.success('Password reset successfully. Please sign in.');
            navigate('/login', { replace: true });
        } finally {
            setIsLoading(false);
        }
    };

    if (!token || !email) {
        return (
            <div className="flex min-h-screen items-center justify-center p-4">
                <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                    <h1 className="mb-4 text-2xl font-bold text-[#F0EDE6]">Invalid Reset Link</h1>
                    <p className="mb-6 text-[#7A8394]">
                        This password reset link appears to be invalid or incomplete.
                    </p>

                    <Link to="/forgot-password">
                        <Button variant="gold">Request New Reset Link</Button>
                    </Link>
                </div>
            </div>
        );
    }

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
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">Set New Password</h1>
                    <p className="mt-2 text-[#7A8394]">Enter your new password below</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <Input
                        label="New Password"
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

                    <Button
                        type="submit"
                        variant="gold"
                        className="w-full"
                        disabled={isLoading}
                    >
                        {isLoading ? 'Resetting...' : 'Reset Password'}
                    </Button>
                </form>

                <div className="mt-6 text-center text-sm">
                    <Link to="/login" className="text-[#7A8394] transition-colors hover:text-[#C9A84C]">
                        ← Back to Sign In
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ResetPasswordPage;

