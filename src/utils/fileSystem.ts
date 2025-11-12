import type { EncryptedData } from '../types/auth';

// Add File System Access API type declarations
declare global {
  interface Window {
    showSaveFilePicker?: (options?: any) => Promise<any>;
    showOpenFilePicker?: (options?: any) => Promise<any[]>;
  }
}

// File System Access API utilities with fallback to download/upload
export class FileSystemError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FileSystemError';
  }
}

// Check if File System Access API is supported
export function isFileSystemAccessSupported(): boolean {
  return 'showOpenFilePicker' in window && 'showSaveFilePicker' in window;
}

// File handle store for File System Access API
let currentFileHandle: any = null;

// File handle persistence using IndexedDB
const DB_NAME = 'TodoAppFileHandles';
const DB_VERSION = 1;
const STORE_NAME = 'fileHandles';

// Open IndexedDB for file handle storage
async function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

// Save file handle to IndexedDB
async function saveFileHandle(handle: any): Promise<void> {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    await new Promise<void>((resolve, reject) => {
      const request = store.put(handle, 'currentFile');
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn('Failed to save file handle:', error);
  }
}

// Load file handle from IndexedDB
async function loadFileHandle(): Promise<any> {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);

    return new Promise((resolve) => {
      const request = store.get('currentFile');
      request.onsuccess = () => {
        const handle = request.result;
        // Verify the handle is still valid
        if (handle && typeof handle.getFile === 'function') {
          resolve(handle);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null); // Don't reject, just return null
    });
  } catch (error) {
    console.warn('Failed to load file handle:', error);
    return null;
  }
}

// Clear saved file handle
async function clearSavedFileHandle(): Promise<void> {
  try {
    const db = await openDB();
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    await new Promise<void>((resolve, reject) => {
      const request = store.delete('currentFile');
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.warn('Failed to clear file handle:', error);
  }
}

// Save encrypted data to file using File System Access API
export async function saveToFileSystem(data: EncryptedData): Promise<void> {
  if (!isFileSystemAccessSupported()) {
    throw new FileSystemError('File System Access API not supported');
  }

  try {
    // If we don't have a file handle, ask user to pick save location
    if (!currentFileHandle) {
      if (!window.showSaveFilePicker) {
        throw new FileSystemError('File System Access API not available');
      }

      currentFileHandle = await window.showSaveFilePicker({
        suggestedName: 'my-tasks.todo',
        types: [
          {
            description: 'Todo files',
            accept: {
              'application/json': ['.todo'],
            },
          },
        ],
      });
    }

    // Create writable stream and save data
    const writable = await currentFileHandle.createWritable();
    await writable.write(JSON.stringify(data, null, 2));
    await writable.close();

    // Save file handle to IndexedDB
    await saveFileHandle(currentFileHandle);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new FileSystemError('File save was cancelled by user');
    }
    throw new FileSystemError(`Failed to save file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Load encrypted data from file using File System Access API
export async function loadFromFileSystem(): Promise<EncryptedData> {
  if (!isFileSystemAccessSupported()) {
    throw new FileSystemError('File System Access API not supported');
  }

  try {
    currentFileHandle = await loadFileHandle();

    if (!currentFileHandle) {
      if (!window.showOpenFilePicker) {
        throw new FileSystemError('File System Access API not available');
      }

      const [fileHandle] = await window.showOpenFilePicker({
        types: [
          {
            description: 'Todo files',
            accept: {
              'application/json': ['.todo'],
            },
          },
        ],
      });

      currentFileHandle = fileHandle;
      await saveFileHandle(currentFileHandle);
    }

    const file = await currentFileHandle.getFile();
    const content = await file.text();

    return JSON.parse(content) as EncryptedData;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new FileSystemError('File selection was cancelled by user');
    }
    throw new FileSystemError(`Failed to load file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Fallback: Download encrypted data as file
export function downloadEncryptedFile(data: EncryptedData, filename: string = 'my-tasks.todo'): void {
  try {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  } catch (error) {
    throw new FileSystemError(`Failed to download file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Fallback: Upload file input handler
export function createFileUploadHandler(onFileLoaded: (data: EncryptedData) => void): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.todo,application/json';
  input.style.display = 'none';

  input.addEventListener('change', async (event) => {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    try {
      const content = await file.text();
      const data = JSON.parse(content) as EncryptedData;
      onFileLoaded(data);
    } catch (error) {
      throw new FileSystemError(`Failed to read uploaded file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });

  return input;
}

// Auto-save functionality
let autoSaveTimer: number;
const AUTO_SAVE_INTERVAL = 30000; // 30 seconds

export function startAutoSave(getData: () => Promise<EncryptedData>): void {
  stopAutoSave();

  autoSaveTimer = window.setInterval(async () => {
    try {
      if (currentFileHandle) {
        const data = await getData();
        await saveToFileSystem(data);
        console.log('Auto-saved successfully');
      }
    } catch (error) {
      console.warn('Auto-save failed:', error);
    }
  }, AUTO_SAVE_INTERVAL);
}

export function stopAutoSave(): void {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer);
  }
}

// Get current file info
export async function getCurrentFileInfo(): Promise<{
  hasFile: boolean;
  isFileSystemAPI: boolean;
  fileName: string | null;
}> {
  let fileName: string | null = null;

  if (currentFileHandle) {
    try {
      const file = await currentFileHandle.getFile();
      fileName = file.name;
    } catch (error) {
      console.warn('Failed to get file name:', error);
    }
  }

  return {
    hasFile: currentFileHandle !== null,
    isFileSystemAPI: isFileSystemAccessSupported(),
    fileName,
  };
}

// Clear current file handle (for new file scenarios)
export async function clearCurrentFile(): Promise<void> {
  currentFileHandle = null;
  await clearSavedFileHandle();
}

// Force open file picker and load from a new file (for "Open File" action)
export async function loadFromNewFile(): Promise<EncryptedData> {
  if (!isFileSystemAccessSupported()) {
    throw new FileSystemError('File System Access API not supported');
  }

  try {
    if (!window.showOpenFilePicker) {
      throw new FileSystemError('File System Access API not available');
    }

    const [fileHandle] = await window.showOpenFilePicker({
      types: [
        {
          description: 'Todo files',
          accept: {
            'application/json': ['.todo'],
          }
        }
      ]
    });

    // Only update the current file handle after successful selection
    currentFileHandle = fileHandle;
    await saveFileHandle(currentFileHandle);

    const file = await currentFileHandle.getFile();
    const content = await file.text();

    return JSON.parse(content) as EncryptedData;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new FileSystemError('File selection was cancelled by user');
    }
    throw new FileSystemError(`Failed to load file: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Initialize file handle on app startup
export async function initializeFileHandle(): Promise<void> {
  if (isFileSystemAccessSupported()) {
    try {
      const savedHandle = await loadFileHandle();
      if (savedHandle) {
        // Verify the handle is still accessible
        await savedHandle.getFile();
        currentFileHandle = savedHandle;
        console.log('Restored file handle from previous session');
      }
    } catch (error) {
      console.warn('Saved file handle is no longer accessible:', error);
      // Clear invalid handle
      await clearSavedFileHandle();
      currentFileHandle = null;
    }
  }
}