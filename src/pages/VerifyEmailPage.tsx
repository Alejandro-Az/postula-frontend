// src/pages/VerifyEmailPage.tsx

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';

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
        if (!user || isCoolingDown) return;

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

    // ── Shared layout wrapper ─────────────────────────────────────────────────

    const card = (children: React.ReactNode) => (
        <div
            className="flex min-h-screen items-center justify-center p-4"
            style={{ backgroundColor: 'var(--postula-bg)' }}
        >
            <div className="w-full max-w-md space-y-6">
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
                <div
                    className="rounded-2xl p-8 text-center space-y-5"
                    style={{ backgroundColor: 'var(--postula-bg-card)', border: '1px solid var(--postula-border)' }}
                >
                    {children}
                </div>
            </div>
        </div>
    );

    // ── States ────────────────────────────────────────────────────────────────

    if (viewState === 'loading') {
        return (
            <div
                className="flex min-h-screen flex-col items-center justify-center gap-3"
                style={{ backgroundColor: 'var(--postula-bg)' }}
            >
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: '#0E9F6E' }} />
                <p className="text-sm" style={{ color: 'var(--postula-muted)' }}>
                    {t('auth.verifyEmail.loadingTitle')}
                </p>
            </div>
        );
    }

    if (viewState === 'verified') {
        return card(
            <>
                <CheckCircle className="mx-auto h-14 w-14" style={{ color: '#0E9F6E' }} />
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                        {t('auth.verifyEmail.verifiedTitle')}
                    </h1>
                    <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>{message}</p>
                </div>
                <button
                    type="button"
                    className="public-btn-primary w-full"
                    onClick={() => navigate(user ? '/inicio' : '/login', { replace: true })}
                >
                    {user ? t('auth.verifyEmail.goDashboard') : t('auth.verifyEmail.goSignIn')}
                </button>
            </>
        );
    }

    if (viewState === 'guest') {
        return card(
            <>
                <Mail className="mx-auto h-14 w-14" style={{ color: '#0E9F6E' }} />
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                        {t('auth.verifyEmail.guestTitle')}
                    </h1>
                    <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>{message}</p>
                </div>
                <div className="flex flex-col gap-3">
                    <Link to="/login" className="public-btn-primary block text-center">
                        {t('auth.verifyEmail.signIn')}
                    </Link>
                    <Link
                        to="/register"
                        className="block rounded-xl px-4 py-2.5 text-sm font-semibold text-center transition-opacity hover:opacity-80"
                        style={{
                            border: '1px solid var(--postula-border)',
                            color: 'var(--postula-text)',
                            backgroundColor: 'var(--postula-bg)',
                        }}
                    >
                        {t('auth.verifyEmail.createAccount')}
                    </Link>
                </div>
            </>
        );
    }

    if (viewState === 'error') {
        return card(
            <>
                <AlertTriangle className="mx-auto h-14 w-14" style={{ color: 'var(--postula-warn-text, #b45309)' }} />
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                        {t('auth.verifyEmail.errorTitle')}
                    </h1>
                    <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>{message}</p>
                </div>
                <button
                    type="button"
                    className="public-btn-primary w-full"
                    onClick={() => navigate(user ? '/inicio' : '/login', { replace: true })}
                >
                    {user ? t('auth.verifyEmail.goProfile') : t('auth.verifyEmail.goSignIn')}
                </button>
            </>
        );
    }

    // viewState === 'pending'
    return card(
        <>
            <Mail className="mx-auto h-14 w-14" style={{ color: '#0E9F6E' }} />
            <div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--postula-text)' }}>
                    {t('auth.verifyEmail.pendingTitle')}
                </h1>
                <p className="mt-2 text-sm" style={{ color: 'var(--postula-muted)' }}>
                    {t('auth.verifyEmail.pendingEmail')}{' '}
                    <span style={{ color: 'var(--postula-text)' }}>{user?.email}</span>.
                </p>
                <p className="mt-1 text-sm" style={{ color: 'var(--postula-muted)' }}>{message}</p>
            </div>

            {isCoolingDown && (
                <div
                    className="rounded-lg px-4 py-3 text-sm"
                    style={{
                        backgroundColor: 'var(--postula-warn-bg)',
                        border: '1px solid var(--postula-warn-border)',
                        color: 'var(--postula-warn-text)',
                    }}
                >
                    {t('auth.verifyEmail.cooldownMessage', { seconds: cooldown })}
                </div>
            )}

            <button
                type="button"
                className="public-btn-primary w-full disabled:opacity-50 flex items-center justify-center gap-2"
                onClick={() => void handleResend()}
                disabled={isSending || isCoolingDown}
            >
                {isSending && <Loader2 size={16} className="animate-spin" />}
                {isSending ? t('auth.verifyEmail.sending') : t('auth.verifyEmail.resendButton')}
            </button>
        </>
    );
};

export default VerifyEmailPage;
