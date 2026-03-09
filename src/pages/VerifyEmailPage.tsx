// src/pages/VerifyEmailPage.tsx

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';

import Button from '@/components/ui/Button';
import { getVerificationStatus, resendVerification } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';
import useAuthStore from '@/lib/store/authStore';

type VerifyViewState = 'loading' | 'verified' | 'pending' | 'error' | 'guest';

const VerifyEmailPage: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const user = useAuthStore((state) => state.user);

    const [viewState, setViewState] = useState<VerifyViewState>('loading');
    const [message, setMessage] = useState('');

    const [isSending, setIsSending] = useState(false);

    const { cooldown, isCoolingDown, startCooldown } = useCooldown();

    const verifiedParam = useMemo(() => searchParams.get('verified'), [searchParams]);
    const messageParam = useMemo(() => searchParams.get('message'), [searchParams]);
    const reasonParam = useMemo(() => searchParams.get('reason'), [searchParams]);

    useEffect(() => {
        const bootstrap = async () => {
            if (verifiedParam === '1') {
                setViewState('verified');
                setMessage(messageParam || 'Your email has been verified successfully.');
                return;
            }

            if (verifiedParam === '0') {
                setViewState('error');
                setMessage(
                    messageParam ||
                    'We could not verify your email. The link may be invalid or expired.',
                );
                return;
            }

            if (!user) {
                setViewState('guest');
                setMessage(
                    reasonParam === 'auth_required'
                        ? 'Sign in to check your verification status or request another verification email.'
                        : 'Sign in to manage email verification, or use the verification link sent to your inbox.',
                );
                return;
            }

            const result = await getVerificationStatus();

            if (!result.ok) {
                setViewState('error');
                setMessage(result.error.message || 'Unable to check your verification status.');
                return;
            }

            if (result.data.verified) {
                setViewState('verified');
                setMessage(result.data.message || 'Your email is already verified.');
                return;
            }

            setViewState('pending');
            setMessage(result.data.message || 'Check your inbox and click the verification link we sent you.');
        };

        bootstrap();
    }, [messageParam, reasonParam, user, verifiedParam]);

    const handleResend = async () => {
        if (!user || isCoolingDown) {
            return;
        }

        setIsSending(true);

        try {
            const result = await resendVerification();

            if (!result.ok) {
                if (result.error.code === 'AUTH_TOO_MANY_REQUESTS') {
                    const seconds = result.retryAfter ?? 60;
                    startCooldown(seconds);
                    toast.error(`Too many attempts. Please wait ${seconds}s.`);
                    return;
                }

                toast.error(result.error.message || 'Unable to resend verification email.');
                return;
            }

            toast.success('Verification email sent.');
            startCooldown(60);
        } finally {
            setIsSending(false);
        }
    };

    if (viewState === 'loading') {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#C9A84C]" />
            </div>
        );
    }

    if (viewState === 'verified') {
        return (
            <div className="flex min-h-screen items-center justify-center p-4">
                <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                    <CheckCircle className="mx-auto mb-6 h-16 w-16 text-[#1AAE7A]" />
                    <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">Email Verified</h1>
                    <p className="mb-6 text-[#7A8394]">{message}</p>

                    <div className="flex flex-col gap-3">
                        <Button
                            variant="gold"
                            className="w-full"
                            onClick={() => navigate(user ? '/dashboard' : '/login', { replace: true })}
                        >
                            {user ? 'Go to Dashboard' : 'Go to Sign In'}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    if (viewState === 'guest') {
        return (
            <div className="flex min-h-screen items-center justify-center p-4">
                <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                    <Mail className="mx-auto mb-6 h-16 w-16 text-[#C9A84C]" />
                    <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">Verify Your Email</h1>
                    <p className="mb-6 text-[#7A8394]">{message}</p>

                    <div className="flex flex-col gap-3">
                        <Link to="/login">
                            <Button variant="gold" className="w-full">
                                Sign In
                            </Button>
                        </Link>

                        <Link to="/register">
                            <Button variant="outline-gold" className="w-full">
                                Create Account
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    if (viewState === 'error') {
        return (
            <div className="flex min-h-screen items-center justify-center p-4">
                <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                    <AlertTriangle className="mx-auto mb-6 h-16 w-16 text-amber-400" />
                    <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">Verification Problem</h1>
                    <p className="mb-6 text-[#7A8394]">{message}</p>

                    <div className="flex flex-col gap-3">
                        <Button
                            variant="gold"
                            className="w-full"
                            onClick={() => navigate(user ? '/dashboard/profile' : '/login', { replace: true })}
                        >
                            {user ? 'Go to Profile' : 'Go to Sign In'}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center p-4">
            <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                <Mail className="mx-auto mb-6 h-16 w-16 text-[#C9A84C]" />
                <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">Verify Your Email</h1>

                <p className="mb-3 text-[#7A8394]">
                    We sent a verification link to{' '}
                    <span className="text-[#F0EDE6]">{user?.email}</span>.
                </p>

                <p className="mb-6 text-sm text-[#7A8394]">{message}</p>

                {isCoolingDown && (
                    <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
                        You can resend in {cooldown}s.
                    </div>
                )}

                <Button
                    variant="outline-gold"
                    className="w-full"
                    onClick={handleResend}
                    disabled={isSending || isCoolingDown}
                >
                    {isSending ? 'Sending...' : 'Resend Verification Email'}
                </Button>
            </div>
        </div>
    );
};

export default VerifyEmailPage;
