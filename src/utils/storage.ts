import { encryptJsonData, decryptJsonData, generateSalt, deriveKeyFromPassword, bufferToBase64 } from './encryption';
import { saveToFileSystem, loadFromFileSystem, loadFromNewFile, downloadEncryptedFile, createFileUploadHandler, isFileSystemAccessSupported, startAutoSave, stopAutoSave, getCurrentFileInfo, clearCurrentFile } from './fileSystem';
import type { EncryptedData } from '../types/auth';

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StorageError';
  }
}

// Storage interface for managing encrypted data
export class EncryptedStorage {
  private encryptionKey: CryptoKey | null = null;
  private authMethod: 'passkey' | 'password' | null = null;
  private salt: ArrayBuffer | null = null;

  // Initialize storage with passkey-derived encryption key
  initWithPasskey(key: CryptoKey): void {
    this.encryptionKey = key;
    this.authMethod = 'passkey';
    this.salt = null;
  }

  // Initialize storage with password-derived encryption key
  async initWithPassword(password: string, existingSalt?: ArrayBuffer): Promise<ArrayBuffer> {
    const salt = existingSalt || generateSalt();
    this.salt = salt;
    this.encryptionKey = await deriveKeyFromPassword(password, salt);
    this.authMethod = 'password';
    return salt;
  }

  // Check if storage is initialized
  isInitialized(): boolean {
    return this.encryptionKey !== null && this.authMethod !== null;
  }

  // Save data to encrypted file
  async saveData(data: any): Promise<void> {
    if (!this.isInitialized()) {
      throw new StorageError('Storage not initialized with encryption key');
    }

    try {
      const encryptedData = await encryptJsonData(data, this.encryptionKey!);

      const fileData: EncryptedData = {
        version: '1.0',
        encrypted: true,
        authMethod: this.authMethod!,
        credentialId: undefined, // Will be set by auth store if using passkey
        salt: this.salt ? bufferToBase64(this.salt) : undefined,
        data: encryptedData
      };

      if (isFileSystemAccessSupported()) {
        await saveToFileSystem(fileData);
      } else {
        downloadEncryptedFile(fileData);
      }
    } catch (error) {
      throw new StorageError(`Failed to save data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Load data from encrypted file
  async loadData(): Promise<any> {
    if (!this.isInitialized()) {
      throw new StorageError('Storage not initialized with encryption key');
    }

    try {
      let fileData: EncryptedData;

      if (isFileSystemAccessSupported()) {
        fileData = await loadFromFileSystem();
      } else {
        throw new StorageError('File System Access API not supported. Use upload fallback.');
      }

      // Verify auth method matches
      if (fileData.authMethod !== this.authMethod) {
        throw new StorageError(`Authentication method mismatch. File uses ${fileData.authMethod}, but current session uses ${this.authMethod}`);
      }

      // Decrypt the data
      const decryptedData = await decryptJsonData(fileData.data, this.encryptionKey!);
      return decryptedData;
    } catch (error) {
      throw new StorageError(`Failed to load data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Load data from a new file (forces file picker)
  async loadDataFromNewFile(): Promise<any> {
    if (!this.isInitialized()) {
      throw new StorageError('Storage not initialized with encryption key');
    }

    try {
      let fileData: EncryptedData;

      if (isFileSystemAccessSupported()) {
        fileData = await loadFromNewFile();
      } else {
        throw new StorageError('File System Access API not supported. Use upload fallback.');
      }

      // Verify auth method matches
      if (fileData.authMethod !== this.authMethod) {
        throw new StorageError(`Authentication method mismatch. File uses ${fileData.authMethod}, but current session uses ${this.authMethod}`);
      }

      // Decrypt the data
      const decryptedData = await decryptJsonData(fileData.data, this.encryptionKey!);
      return decryptedData;
    } catch (error) {
      throw new StorageError(`Failed to load data from new file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Upload file handler for fallback browsers
  createUploadHandler(onDataLoaded: (data: any) => void): HTMLInputElement {
    return createFileUploadHandler(async (fileData: EncryptedData) => {
      if (!this.isInitialized()) {
        throw new StorageError('Storage not initialized with encryption key');
      }

      try {
        // Verify auth method matches
        if (fileData.authMethod !== this.authMethod) {
          throw new StorageError(`Authentication method mismatch. File uses ${fileData.authMethod}, but current session uses ${this.authMethod}`);
        }

        // For password-based auth, verify we can decrypt with current key
        if (this.authMethod === 'password' && fileData.salt) {
          // Note: In a real app, you'd want to re-derive the key with the file's salt
          // For now, we'll assume the user used the same password
        }

        const decryptedData = await decryptJsonData(fileData.data, this.encryptionKey!);
        onDataLoaded(decryptedData);
      } catch (error) {
        throw new StorageError(`Failed to process uploaded file: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    });
  }

  // Start auto-save functionality
  startAutoSave(getData: () => any): void {
    if (!this.isInitialized()) {
      throw new StorageError('Storage not initialized with encryption key');
    }

    startAutoSave(async () => {
      const data = getData();
      const encryptedData = await encryptJsonData(data, this.encryptionKey!);

      return {
        version: '1.0',
        encrypted: true,
        authMethod: this.authMethod!,
        credentialId: undefined,
        salt: this.salt ? bufferToBase64(this.salt) : undefined,
        data: encryptedData
      };
    });
  }

  // Stop auto-save functionality
  stopAutoSave(): void {
    stopAutoSave();
  }

  // Get storage info
  async getStorageInfo(): Promise<{
    isInitialized: boolean;
    authMethod: string | null;
    hasFile: boolean;
    supportsFileSystemAPI: boolean;
    fileName: string | null;
  }> {
    const fileInfo = await getCurrentFileInfo();
    return {
      isInitialized: this.isInitialized(),
      authMethod: this.authMethod,
      hasFile: fileInfo.hasFile,
      supportsFileSystemAPI: fileInfo.isFileSystemAPI,
      fileName: fileInfo.fileName,
    };
  }

  // Clear storage state
  async clear(clearFile: boolean = true): Promise<void> {
    this.encryptionKey = null;
    this.authMethod = null;
    this.salt = null;
    this.stopAutoSave();

    // Only clear file handle if explicitly requested (e.g., intentional logout)
    if (clearFile) {
      await clearCurrentFile();
    }
  }
}

// Export singleton instance
export const encryptedStorage = new EncryptedStorage();