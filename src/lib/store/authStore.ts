// src/lib/store/authStore.ts

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface User {
    id: string;
    name: string;
    email: string;
    username?: string | null;
    status?: string | null;
    role?: string | null;
    avatar?: string | null;
    email_verified_at?: string | null;
}

interface AuthState {
    hasHydrated: boolean;
    user: User | null;
    token: string | null;
    expiresAt: number | null;
    permissions: string[];
    roles: string[];

    setHasHydrated: (value: boolean) => void;
    setAuth: (user: User, token: string, expiresIn: number) => void;
    setProfile: (user: User, roles: string[], permissions: string[]) => void;
    clearAuth: () => void;
    updateUser: (userData: Partial<User>) => void;
    updateToken: (token: string, expiresIn: number) => void;
    isAuthenticated: () => boolean;
    isTokenExpired: () => boolean;
}

const initialState = {
    hasHydrated: false,
    user: null,
    token: null,
    expiresAt: null,
    permissions: [] as string[],
    roles: [] as string[],
};

const unique = (values: string[]): string[] => Array.from(new Set(values));

const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            ...initialState,

            setHasHydrated: (value) => set({ hasHydrated: value }),

            setAuth: (user, token, expiresIn) =>
                set({
                    user,
                    token,
                    expiresAt: Date.now() + Math.max(expiresIn, 0) * 1000,
                }),

            setProfile: (user, roles, permissions) =>
                set((state) => ({
                    user: state.user ? { ...state.user, ...user } : user,
                    roles: unique(roles),
                    permissions: unique(permissions),
                })),

            clearAuth: () =>
                set({
                    hasHydrated: true,
                    user: null,
                    token: null,
                    expiresAt: null,
                    permissions: [],
                    roles: [],
                }),

            updateUser: (userData) =>
                set((state) => ({
                    user: state.user ? { ...state.user, ...userData } : null,
                })),

            updateToken: (token, expiresIn) =>
                set({
                    token,
                    expiresAt: Date.now() + Math.max(expiresIn, 0) * 1000,
                }),

            isAuthenticated: () => {
                const state = get();
                return Boolean(state.user && state.token && !state.isTokenExpired());
            },

            isTokenExpired: () => {
                const { expiresAt } = get();
                if (!expiresAt) return false;
                return Date.now() >= expiresAt;
            },
        }),
        {
            name: 'kaan-core-auth',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                user: state.user,
                token: state.token,
                expiresAt: state.expiresAt,
                permissions: state.permissions,
                roles: state.roles,
            }),
            onRehydrateStorage: () => (state) => {
                if (!state) return;

                if (state.isTokenExpired()) {
                    state.clearAuth();
                    return;
                }

                state.setHasHydrated(true);
            },
        },
    ),
);

export default useAuthStore;
