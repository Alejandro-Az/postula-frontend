// src/lib/store/uiStore.ts

import { create } from 'zustand';

interface UiState {
    isSidebarCollapsed: boolean;
    setSidebarCollapsed: (value: boolean) => void;
    toggleSidebar: () => void;
}

const useUiStore = create<UiState>((set) => ({
    isSidebarCollapsed: false,

    setSidebarCollapsed: (value) =>
        set({
            isSidebarCollapsed: value,
        }),

    toggleSidebar: () =>
        set((state) => ({
            isSidebarCollapsed: !state.isSidebarCollapsed,
        })),
}));

export default useUiStore;
