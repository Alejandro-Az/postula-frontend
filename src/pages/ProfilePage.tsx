import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Edit, Shield, Monitor, Loader2, Trash2, LogOut } from 'lucide-react';
import { toast } from 'sonner';
import useAuthStore from '@/lib/store/authStore';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Tooltip from '@/components/ui/Tooltip';
import { getMe, updateProfile } from '@/lib/api/authApi';
import {
    getSessions,
    revokeSession,
    revokeOtherSessions,
    type Session,
} from '@/lib/api/sessionsApi';

const profileSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const ProfilePage: React.FC = () => {
    const user = useAuthStore((s) => s.user);
    const permissions = useAuthStore((s) => s.permissions);
    const roles = useAuthStore((s) => s.roles);
    const updateUser = useAuthStore((s) => s.updateUser);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [sessions, setSessions] = useState<Session[]>([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(true);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<ProfileFormValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            name: user?.name || '',
            email: user?.email || '',
        },
    });

    const fetchSessions = async () => {
        setIsLoadingSessions(true);
        const result = await getSessions({ per_page: 50 });
        if (result.ok) {
            setSessions(result.data.data);
        }
        setIsLoadingSessions(false);
    };

    // Fetch fresh profile data
    useEffect(() => {
        getMe().then((res) => {
            if (res.ok) {
                updateUser({
                    id: res.data.id,
                    name: res.data.name,
                    email: res.data.email,
                    username: res.data.username,
                });
            }
        });

        fetchSessions();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const onSubmit = async (data: ProfileFormValues) => {
        setIsSubmitting(true);
        try {
            const result = await updateProfile(data);
            if (result.ok) {
                updateUser({
                    id: result.data.id,
                    name: result.data.name,
                    email: result.data.email,
                    username: result.data.username,
                });
                toast.success('Profile updated successfully');
                setIsModalOpen(false);
            } else {
                if (result.error.code === 'VALIDATION_ERROR' && result.error.details) {
                    const details = result.error.details;
                    if (details.name?.[0]) {
                        // show inline via react-hook-form would require setError import
                        toast.error(details.name[0]);
                    }
                    if (details.email?.[0]) {
                        toast.error(details.email[0]);
                    }
                } else {
                    toast.error(result.error.message || 'Failed to update profile');
                }
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRevokeSession = async (id: number) => {
        const result = await revokeSession(id);
        if (result.ok) {
            toast.success(result.data.was_already_revoked ? 'Session already revoked' : 'Session revoked');
            fetchSessions();
        } else {
            toast.error(result.error.message);
        }
    };

    const handleRevokeOthers = async () => {
        const result = await revokeOtherSessions();
        if (result.ok) {
            toast.success(`Revoked ${result.data.revoked_count} sessions`);
            fetchSessions();
        } else {
            toast.error(result.error.message);
        }
    };

    const parseUA = (ua: string): string => {
        if (!ua) return 'Unknown Device';
        if (ua.includes('Chrome')) return 'Chrome';
        if (ua.includes('Firefox')) return 'Firefox';
        if (ua.includes('Safari')) return 'Safari';
        if (ua.includes('Edge')) return 'Edge';
        return ua.substring(0, 40);
    };

    const formatDate = (iso: string) => {
        return new Date(iso).toLocaleString();
    };

    return (
        <div>
            <h1 className="mb-8 text-3xl font-bold text-[#F0EDE6]">Profile</h1>

            {/* Profile Card */}
            <div className="glass-card max-w-2xl border-[#C9A84C]/20 p-8 mb-8">
                <div className="mb-8 flex items-start justify-between">
                    <div className="flex items-center space-x-6">
                        <div className="relative">
                            <img
                                src={user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=C9A84C&color=080C10`}
                                alt={user?.name || 'User'}
                                className="h-24 w-24 rounded-full border-4 border-[#C9A84C] object-cover"
                            />
                            <div className="absolute inset-0 rounded-full shadow-[0_0_24px_rgba(201,168,76,0.6)]" />
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold text-[#F0EDE6]">{user?.name || 'User'}</h2>
                            <p className="mt-1 text-[#7A8394]">{user?.email || 'user@example.com'}</p>
                            <div className="mt-2 flex gap-2 flex-wrap">
                                {roles.map((role) => (
                                    <Badge key={role} variant="active">{role}</Badge>
                                ))}
                            </div>
                        </div>
                    </div>

                    <Button variant="outline-gold" onClick={() => setIsModalOpen(true)}>
                        <Edit size={18} className="mr-2" />
                        Edit Profile
                    </Button>
                </div>

                <div className="kf-divider my-8" />

                {/* Permissions */}
                <div>
                    <h3 className="mb-4 flex items-center text-lg font-semibold text-[#F0EDE6]">
                        <Shield size={20} className="mr-2 text-[#C9A84C]" />
                        Permissions
                    </h3>

                    {permissions.length > 0 ? (
                        <div className="grid gap-3 md:grid-cols-2">
                            {permissions.map((permission) => (
                                <div
                                    key={permission}
                                    className="flex items-center space-x-3 rounded-lg border border-[#1AAE7A]/30 bg-[#1AAE7A]/10 px-4 py-3"
                                >
                                    <div className="h-2 w-2 rounded-full bg-[#1AAE7A]" />
                                    <span className="text-sm text-[#F0EDE6]">
                                        {permission}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-[#7A8394]">No permissions assigned.</p>
                    )}
                </div>
            </div>

            {/* Sessions Card */}
            <div className="glass-card max-w-2xl border-[#C9A84C]/20 p-8">
                <div className="mb-6 flex items-center justify-between">
                    <h3 className="flex items-center text-lg font-semibold text-[#F0EDE6]">
                        <Monitor size={20} className="mr-2 text-[#C9A84C]" />
                        Active Sessions
                    </h3>
                    <Button variant="outline-gold" onClick={handleRevokeOthers}>
                        <LogOut size={16} className="mr-2" />
                        Revoke Others
                    </Button>
                </div>

                {isLoadingSessions ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 text-[#C9A84C] animate-spin" />
                    </div>
                ) : sessions.length === 0 ? (
                    <p className="text-sm text-[#7A8394]">No active sessions.</p>
                ) : (
                    <div className="space-y-3">
                        {sessions.map((session) => (
                            <div
                                key={session.id}
                                className={`flex items-center justify-between rounded-lg border p-4 ${session.is_current
                                    ? 'border-[#1AAE7A]/30 bg-[#1AAE7A]/5'
                                    : 'border-[#C9A84C]/20 bg-transparent'
                                    }`}
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium text-[#F0EDE6]">
                                            {parseUA(session.user_agent)}
                                        </p>
                                        {session.is_current && (
                                            <Badge variant="active">Current</Badge>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs text-[#7A8394]">
                                        IP: {session.ip_address} · Last seen: {formatDate(session.last_seen_at)}
                                    </p>
                                </div>
                                {!session.is_current && (
                                    <Tooltip content="Revoke session">
                                        <button
                                            onClick={() => handleRevokeSession(session.id)}
                                            className="ml-4 text-red-400 hover:text-red-500 cursor-pointer"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </Tooltip>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Edit Profile Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Edit Profile"
            >
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <Input label="Name" error={errors.name?.message} {...register('name')} />
                    <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />

                    <div className="flex justify-end space-x-3">
                        <Button variant="outline-gold" type="button" onClick={() => setIsModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="gold" type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default ProfilePage;
