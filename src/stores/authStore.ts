import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthState } from '../types/auth';
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  registerPasskey,
  authenticateWithPasskey,
  deriveKeyFromPasskey
} from '../utils/webauthn';

interface AuthStore extends AuthState {
  // Actions
  login: (method: 'passkey' | 'password', credentialId?: string) => Promise<CryptoKey>;
  logout: () => void;
  setupPasskey: () => Promise<string>;
  checkSupport: () => Promise<{ webauthn: boolean; platform: boolean }>;
  updateActivity: () => void;

  // State
  encryptionKey: CryptoKey | null;
  setEncryptionKey: (key: CryptoKey | null) => void;
}

const AUTO_LOCK_TIMEOUT = 15 * 60 * 1000; // 15 minutes

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial state
      isAuthenticated: false,
      authMethod: null,
      credentialId: undefined,
      lastActivity: Date.now(),
      encryptionKey: null,

      // Actions
      login: async (method: 'passkey' | 'password', credentialId?: string) => {
        if (method === 'passkey') {
          try {
            const result = await authenticateWithPasskey(credentialId);
            const encryptionKey = await deriveKeyFromPasskey(result.signature);

            set({
              isAuthenticated: true,
              authMethod: 'passkey',
              credentialId: result.credentialId,
              lastActivity: Date.now(),
            });

            get().setEncryptionKey(encryptionKey);
            return encryptionKey;
          } catch (error) {
            console.error('Passkey authentication failed:', error);
            throw error;
          }
        } else {
          // Password method - to be implemented in Phase 2
          throw new Error('Password authentication not yet implemented');
        }
      },

      logout: () => {
        set({
          isAuthenticated: false,
          // Don't clear authMethod and credentialId - keep them to remember setup state
          lastActivity: Date.now(),
        });
        get().setEncryptionKey(null);
      },

      setupPasskey: async () => {
        try {
          const credential = await registerPasskey();

          set({
            isAuthenticated: true,
            authMethod: 'passkey',
            credentialId: credential.id,
            lastActivity: Date.now(),
          });

          return credential.id;
        } catch (error) {
          console.error('Passkey setup failed:', error);
          throw error;
        }
      },

      checkSupport: async () => {
        const webauthn = isWebAuthnSupported();
        const platform = webauthn ? await isPlatformAuthenticatorAvailable() : false;
        return { webauthn, platform };
      },

      updateActivity: () => {
        set({ lastActivity: Date.now() });
      },

      setEncryptionKey: (key: CryptoKey | null) => {
        set({ encryptionKey: key });
      },
    }),
    {
      name: 'todo-auth',
      partialize: (state) => ({
        // Only persist auth state, not the encryption key
        authMethod: state.authMethod,
        credentialId: state.credentialId,
        lastActivity: state.lastActivity,
      }),
    }
  )
);

// Auto-lock functionality
let lockTimer: NodeJS.Timeout;

export const startAutoLock = () => {
  const checkLock = () => {
    const state = useAuthStore.getState();
    const timeSinceActivity = Date.now() - state.lastActivity;

    if (state.isAuthenticated && timeSinceActivity > AUTO_LOCK_TIMEOUT) {
      state.logout();
      console.log('Auto-locked due to inactivity');
    }
  };

  clearInterval(lockTimer);
  lockTimer = setInterval(checkLock, 60000); // Check every minute
};

export const stopAutoLock = () => {
  clearInterval(lockTimer);
};