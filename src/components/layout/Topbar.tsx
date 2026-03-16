// src/components/layout/Topbar.tsx

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, LogOut, User as UserIcon } from 'lucide-react';

import { logout } from '@/lib/api/authApi';
import { clearAllAuthState } from '@/lib/auth/clearAllAuthState';
import useAuthStore from '@/lib/store/authStore';

const Topbar: React.FC = () => {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();

    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const user = useAuthStore((state) => state.user);
    const roles = useAuthStore((state) => state.roles);

    const dropdownRef = useRef<HTMLDivElement>(null);

    const breadcrumbs = useMemo(() => {
        const pathSegments = location.pathname.split('/').filter(Boolean);

        return pathSegments.map((segment, index) => ({
            label: segment.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
            path: `/${pathSegments.slice(0, index + 1).join('/')}`,
        }));
    }, [location.pathname]);

    const primaryRoleLabel = roles[0] || user?.role || 'User';

    const handleLogout = async () => {
        try {
            await logout();
        } finally {
            clearAllAuthState();
            navigate('/login', { replace: true });
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };

        if (isDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isDropdownOpen]);

    return (
        <div className="sticky top-0 z-30 h-20 border-b border-[#C9A84C]/20 bg-[#080C10]/96">
            <div className="flex h-full items-center justify-between px-6 md:px-8">
                <div className="flex min-w-0 items-center space-x-2 overflow-hidden text-sm">
                    {breadcrumbs.map((crumb, index) => (
                        <React.Fragment key={crumb.path}>
                            {index > 0 && (
                                <ChevronRight size={16} className="shrink-0 text-[#C9A84C]" />
                            )}
                            <span
                                className={`truncate ${index === breadcrumbs.length - 1
                                        ? 'text-[#F0EDE6]'
                                        : 'text-[#7A8394]'
                                    }`}
                            >
                                {crumb.label}
                            </span>
                        </React.Fragment>
                    ))}
                </div>

                <div className="relative ml-6 shrink-0" ref={dropdownRef}>
                    <button
                        onClick={() => setIsDropdownOpen((prev) => !prev)}
                        className="flex cursor-pointer items-center space-x-3"
                        type="button"
                    >
                        <div className="relative">
                            {user?.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt={user?.name || 'User'}
                                    className="h-10 w-10 rounded-full border-2 border-[#C9A84C] object-cover"
                                />
                            ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#C9A84C] bg-[#C9A84C]/10 text-lg font-bold text-[#C9A84C]">
                                    {(user?.name || 'U').charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div className="absolute inset-0 rounded-full shadow-[0_0_16px_rgba(201,168,76,0.5)]" />
                        </div>

                        <div className="hidden text-left sm:block">
                            <p className="text-sm font-medium text-[#F0EDE6]">
                                {user?.name || 'User'}
                            </p>
                            <p className="text-xs text-[#7A8394]">
                                {primaryRoleLabel}
                            </p>
                        </div>
                    </button>

                    {isDropdownOpen && (
                        <div className="absolute right-0 mt-2 w-48 rounded-lg border border-[#C9A84C]/30 bg-[#080C10] shadow-lg">
                            <button
                                onClick={() => {
                                    setIsDropdownOpen(false);
                                    navigate('/dashboard/profile');
                                }}
                                className="flex w-full cursor-pointer items-center space-x-2 px-4 py-3 text-left text-sm text-[#F0EDE6] transition-colors hover:bg-[#C9A84C]/10"
                                type="button"
                            >
                                <UserIcon size={16} />
                                <span>{t('topbar.profile')}</span>
                            </button>

                            <button
                                onClick={handleLogout}
                                className="flex w-full cursor-pointer items-center space-x-2 border-t border-[#C9A84C]/20 px-4 py-3 text-left text-sm text-red-400 transition-colors hover:bg-red-500/10"
                                type="button"
                            >
                                <LogOut size={16} />
                                <span>{t('topbar.logout')}</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Topbar;
