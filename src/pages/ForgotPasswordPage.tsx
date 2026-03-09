// src/pages/ForgotPasswordPage.tsx

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { forgotPassword } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';

const schema = z.object({
    email: z.string().email('Please enter a valid email address'),
});

type FormValues = z.infer<typeof schema>;

const ForgotPasswordPage: React.FC = () => {
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const { cooldown, isCoolingDown, startCooldown } = useCooldown();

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
                    setErrorMessage(`Too many attempts. Please wait ${seconds}s.`);
                    return;
                }

                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    if (result.error.details.email?.[0]) {
                        setError('email', { message: result.error.details.email[0] });
                        return;
                    }
                }

                setErrorMessage(result.error.message || 'An unexpected error occurred.');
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
                        src="https://horizons-cdn.hostinger.com/ab521de9-4c5a-4367-8094-4acc715d780c/af930679df27304eddeb07c98e4793a1.png"
                        alt="Kaan Forge"
                        className="mx-auto mb-6 h-20 w-20"
                        style={{ filter: 'drop-shadow(0 0 16px rgba(201, 168, 76, 0.7))' }}
                    />
                    <h1 className="text-3xl font-bold text-[#F0EDE6]">
                        {isSubmitted ? 'Check Your Email' : 'Reset Password'}
                    </h1>
                    <p className="mt-2 text-[#7A8394]">
                        {isSubmitted
                            ? 'If an account with that email exists, you will receive a password reset link.'
                            : 'Enter your email to receive a reset link.'}
                    </p>
                </div>

                {!isSubmitted ? (
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <Input
                            label="Email"
                            type="email"
                            placeholder="you@example.com"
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
                                Please wait {cooldown}s.
                            </div>
                        )}

                        <Button
                            type="submit"
                            variant="gold"
                            className="w-full"
                            disabled={isLoading || isCoolingDown}
                        >
                            {isLoading ? 'Sending...' : 'Send Reset Link'}
                        </Button>
                    </form>
                ) : (
                    <div className="rounded-lg border border-[#1AAE7A]/30 bg-[#1AAE7A]/10 p-4 text-center text-sm text-[#1AAE7A]">
                        Check your inbox for the reset link.
                    </div>
                )}

                <div className="mt-6 text-center text-sm">
                    <Link to="/login" className="text-[#7A8394] transition-colors hover:text-[#C9A84C]">
                        ← Back to Sign In
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordPage;
