import type { EncryptedData } from '../types/auth';

// Add File System Access API type declarations
declare global {
  interface Window {
    showSaveFilePicker: (options?: {
      suggestedName?: string;
      types?: Array<{
        description: string;
        accept: Record<string, string[]>;
      }>;
    }) => Promise<FileSystemFileHandle>;
    showOpenFilePicker: (options?: {
      types?: Array<{
        description: string;
        accept: Record<string, string[]>;
      }>;
      multiple?: boolean;
    }) => Promise<FileSystemFileHandle[]>;
  }

  interface FileSystemFileHandle {
    createWritable: (options?: FileSystemCreateWritableOptions) => Promise<FileSystemWritableFileStream>;
    getFile: () => Promise<File>;
  }

  interface FileSystemWritableFileStream extends WritableStream {
    write: (data: FileSystemWriteChunkType) => Promise<void>;
    close: () => Promise<void>;
  }

  interface FileSystemCreateWritableOptions {
    keepExistingData?: boolean;
  }

  type FileSystemWriteChunkType = BufferSource | Blob | string;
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
let currentFileHandle: FileSystemFileHandle | null = null;

// Save encrypted data to file using File System Access API
export async function saveToFileSystem(data: EncryptedData): Promise<void> {
  if (!isFileSystemAccessSupported()) {
    throw new FileSystemError('File System Access API not supported');
  }

  try {
    // If we don't have a file handle, ask user to pick save location
    if (!currentFileHandle) {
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
    const file = await fileHandle.getFile();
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
export function getCurrentFileInfo(): { hasFile: boolean; isFileSystemAPI: boolean } {
  return {
    hasFile: currentFileHandle !== null,
    isFileSystemAPI: isFileSystemAccessSupported(),
  };
}

// Clear current file handle (for new file scenarios)
export function clearCurrentFile(): void {
  currentFileHandle = null;
}