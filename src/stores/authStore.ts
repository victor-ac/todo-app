import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthState } from '../types/auth';
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  registerPasskey,
  authenticateWithPasskey,
  deriveKeyFromCredentialId
} from '../utils/webauthn';
import { encryptedStorage } from '../utils/storage';

interface AuthStore extends AuthState {
  // Actions
  login: (method: 'passkey' | 'password', credentialId?: string) => Promise<CryptoKey>;
  logout: (clearFile?: boolean) => Promise<void>;
  setupPasskey: () => Promise<string>;
  checkSupport: () => Promise<{ webauthn: boolean; platform: boolean }>;
  updateActivity: () => void;

  // State
  encryptionKey: CryptoKey | null;
  setEncryptionKey: (key: CryptoKey | null) => void;

  // Storage integration
  initializeStorage: () => Promise<void>;
  saveAppData: (data: any) => Promise<void>;
  loadAppData: () => Promise<any>;
  loadAppDataFromNewFile: () => Promise<any>;
  getStorageInfo: () => any;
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
            // Use consistent key derivation from credential ID instead of signature
            const encryptionKey = await deriveKeyFromCredentialId(result.credentialId);

            set({
              isAuthenticated: true,
              authMethod: 'passkey',
              credentialId: result.credentialId,
              lastActivity: Date.now(),
            });

            get().setEncryptionKey(encryptionKey);

            // Initialize encrypted storage with the passkey-derived key
            encryptedStorage.initWithPasskey(encryptionKey);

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

      logout: async (clearFile: boolean = false) => {
        set({
          isAuthenticated: false,
          // Don't clear authMethod and credentialId - keep them to remember setup state
          lastActivity: Date.now(),
        });
        get().setEncryptionKey(null);

        // Clear encrypted storage, but optionally preserve file handle
        await encryptedStorage.clear(clearFile);
      },

      setupPasskey: async () => {
        try {
          const credential = await registerPasskey();
          // Use consistent key derivation from credential ID instead of mock signature
          const encryptionKey = await deriveKeyFromCredentialId(credential.id);

          set({
            isAuthenticated: true,
            authMethod: 'passkey',
            credentialId: credential.id,
            lastActivity: Date.now(),
          });

          // Initialize encrypted storage with the passkey-derived key
          encryptedStorage.initWithPasskey(encryptionKey);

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

      // Storage integration methods
      initializeStorage: async () => {
        const state = get();
        if (!state.isAuthenticated) {
          throw new Error('Must be authenticated to initialize storage');
        }

        // Storage is already initialized in login/setupPasskey
        // This method is for future extensibility
      },

      saveAppData: async (data: any) => {
        try {
          await encryptedStorage.saveData(data);
        } catch (error) {
          console.error('Failed to save app data:', error);
          throw error;
        }
      },

      loadAppData: async () => {
        try {
          return await encryptedStorage.loadData();
        } catch (error) {
          console.error('Failed to load app data:', error);
          throw error;
        }
      },

      loadAppDataFromNewFile: async () => {
        try {
          return await encryptedStorage.loadDataFromNewFile();
        } catch (error) {
          console.error('Failed to load app data from new file:', error);
          throw error;
        }
      },

      getStorageInfo: () => {
        return encryptedStorage.getStorageInfo();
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
let lockTimer: number;

export const startAutoLock = () => {
  const checkLock = async () => {
    const state = useAuthStore.getState();
    const timeSinceActivity = Date.now() - state.lastActivity;

    if (state.isAuthenticated && timeSinceActivity > AUTO_LOCK_TIMEOUT) {
      try {
        await state.logout();
        console.log('Auto-locked due to inactivity');
      } catch (error) {
        console.error('Error during auto-lock:', error);
        // Force logout even if file handle cleanup fails
        useAuthStore.setState({
          isAuthenticated: false,
          lastActivity: Date.now(),
        });
      }
    }
  };

  clearInterval(lockTimer);
  lockTimer = window.setInterval(checkLock, 60000); // Check every minute
};

export const stopAutoLock = () => {
  clearInterval(lockTimer);
};