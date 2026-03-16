import useAuthStore from '@/lib/store/authStore';
import useCapabilitiesStore from '@/lib/store/capabilitiesStore';

export function clearAllAuthState(): void {
    useAuthStore.getState().clearAuth();
    useCapabilitiesStore.getState().resetCapabilities();
}
