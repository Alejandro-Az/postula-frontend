// src/pages/VerifyEmailPage.tsx

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';

import Button from '@/components/ui/Button';
import { getVerificationStatus, resendVerification } from '@/lib/api/authApi';
import { useCooldown } from '@/lib/hooks/useCooldown';
import useAuthStore from '@/lib/store/authStore';

type VerifyViewState = 'loading' | 'verified' | 'pending' | 'error' | 'guest';

const VerifyEmailPage: React.FC = () => {
    const { t } = useTranslation();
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
                setMessage(messageParam || t('auth.verifyEmail.verifiedMessage'));
                return;
            }

            if (verifiedParam === '0') {
                setViewState('error');
                setMessage(messageParam || t('auth.verifyEmail.errorMessageDefault'));
                return;
            }

            if (!user) {
                setViewState('guest');
                setMessage(
                    reasonParam === 'auth_required'
                        ? t('auth.verifyEmail.guestMessageAuthRequired')
                        : t('auth.verifyEmail.guestMessageDefault'),
                );
                return;
            }

            const result = await getVerificationStatus();

            if (!result.ok) {
                setViewState('error');
                setMessage(result.error.message || t('auth.verifyEmail.statusError'));
                return;
            }

            if (result.data.verified) {
                setViewState('verified');
                setMessage(result.data.message || t('auth.verifyEmail.alreadyVerifiedMessage'));
                return;
            }

            setViewState('pending');
            setMessage(result.data.message || t('auth.verifyEmail.pendingMessageDefault'));
        };

        void bootstrap();
    }, [messageParam, reasonParam, user, verifiedParam, t]);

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
                    toast.error(t('auth.verifyEmail.tooManyAttempts', { seconds }));
                    return;
                }

                toast.error(result.error.message || t('auth.verifyEmail.resendError'));
                return;
            }

            toast.success(t('auth.verifyEmail.resendSuccess'));
            startCooldown(60);
        } finally {
            setIsSending(false);
        }
    };

    if (viewState === 'loading') {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-[#C9A84C]" />
                <p className="text-sm text-[#7A8394]">{t('auth.verifyEmail.loadingTitle')}</p>
            </div>
        );
    }

    if (viewState === 'verified') {
        return (
            <div className="flex min-h-screen items-center justify-center p-4">
                <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                    <CheckCircle className="mx-auto mb-6 h-16 w-16 text-[#1AAE7A]" />
                    <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">
                        {t('auth.verifyEmail.verifiedTitle')}
                    </h1>
                    <p className="mb-6 text-[#7A8394]">{message}</p>

                    <div className="flex flex-col gap-3">
                        <Button
                            variant="gold"
                            className="w-full"
                            onClick={() => navigate(user ? '/dashboard' : '/login', { replace: true })}
                        >
                            {user ? t('auth.verifyEmail.goDashboard') : t('auth.verifyEmail.goSignIn')}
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
                    <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">
                        {t('auth.verifyEmail.guestTitle')}
                    </h1>
                    <p className="mb-6 text-[#7A8394]">{message}</p>

                    <div className="flex flex-col gap-3">
                        <Link to="/login">
                            <Button variant="gold" className="w-full">
                                {t('auth.verifyEmail.signIn')}
                            </Button>
                        </Link>

                        <Link to="/register">
                            <Button variant="outline-gold" className="w-full">
                                {t('auth.verifyEmail.createAccount')}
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
                    <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">
                        {t('auth.verifyEmail.errorTitle')}
                    </h1>
                    <p className="mb-6 text-[#7A8394]">{message}</p>

                    <div className="flex flex-col gap-3">
                        <Button
                            variant="gold"
                            className="w-full"
                            onClick={() => navigate(user ? '/dashboard/profile' : '/login', { replace: true })}
                        >
                            {user ? t('auth.verifyEmail.goProfile') : t('auth.verifyEmail.goSignIn')}
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    // viewState === 'pending'
    return (
        <div className="flex min-h-screen items-center justify-center p-4">
            <div className="glass-card w-full max-w-md border-[#C9A84C]/30 p-8 text-center">
                <Mail className="mx-auto mb-6 h-16 w-16 text-[#C9A84C]" />
                <h1 className="mb-2 text-3xl font-bold text-[#F0EDE6]">
                    {t('auth.verifyEmail.pendingTitle')}
                </h1>

                <p className="mb-3 text-[#7A8394]">
                    {t('auth.verifyEmail.pendingEmail')}{' '}
                    <span className="text-[#F0EDE6]">{user?.email}</span>.
                </p>

                <p className="mb-6 text-sm text-[#7A8394]">{message}</p>

                {isCoolingDown && (
                    <div className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
                        {t('auth.verifyEmail.cooldownMessage', { seconds: cooldown })}
                    </div>
                )}

                <Button
                    variant="outline-gold"
                    className="w-full"
                    onClick={() => void handleResend()}
                    disabled={isSending || isCoolingDown}
                >
                    {isSending
                        ? t('auth.verifyEmail.sending')
                        : t('auth.verifyEmail.resendButton')}
                </Button>
            </div>
        </div>
    );
};

export default VerifyEmailPage;
