// Encryption utilities using Web Crypto API
export class EncryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EncryptionError';
  }
}

// Convert string to ArrayBuffer
function stringToBuffer(str: string): ArrayBuffer {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

// Convert ArrayBuffer to string
function bufferToString(buffer: ArrayBuffer): string {
  const decoder = new TextDecoder();
  return decoder.decode(buffer);
}

// Convert ArrayBuffer to base64 string
export function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}

// Convert base64 string to ArrayBuffer
export function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return buffer;
}

// Generate a random salt for password-based encryption
export function generateSalt(): ArrayBuffer {
  return crypto.getRandomValues(new Uint8Array(32));
}

// Generate a random initialization vector
function generateIV(): ArrayBuffer {
  return crypto.getRandomValues(new Uint8Array(12)); // 12 bytes for AES-GCM
}

// Derive encryption key from password using PBKDF2
export async function deriveKeyFromPassword(password: string, salt: ArrayBuffer): Promise<CryptoKey> {
  const passwordBuffer = stringToBuffer(password);

  // Import password as key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Derive the actual encryption key
  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// Encrypt data using AES-GCM
export async function encryptData(data: string, key: CryptoKey): Promise<{ encrypted: ArrayBuffer; iv: ArrayBuffer }> {
  try {
    const iv = generateIV();
    const dataBuffer = stringToBuffer(data);

    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      key,
      dataBuffer
    );

    return { encrypted, iv };
  } catch (error) {
    throw new EncryptionError(`Failed to encrypt data: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Decrypt data using AES-GCM
export async function decryptData(encryptedData: ArrayBuffer, key: CryptoKey, iv: ArrayBuffer): Promise<string> {
  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      key,
      encryptedData
    );

    return bufferToString(decrypted);
  } catch (error) {
    throw new EncryptionError(`Failed to decrypt data: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Encrypt JSON data for storage
export async function encryptJsonData(jsonData: any, key: CryptoKey): Promise<string> {
  const jsonString = JSON.stringify(jsonData);
  const { encrypted, iv } = await encryptData(jsonString, key);

  // Combine IV and encrypted data for storage
  const combined = new Uint8Array(iv.byteLength + encrypted.byteLength);
  combined.set(new Uint8Array(iv), 0);
  combined.set(new Uint8Array(encrypted), iv.byteLength);

  return bufferToBase64(combined.buffer);
}

// Decrypt JSON data from storage
export async function decryptJsonData(encryptedBase64: string, key: CryptoKey): Promise<any> {
  const combined = base64ToBuffer(encryptedBase64);

  // Extract IV and encrypted data
  const iv = combined.slice(0, 12); // First 12 bytes are IV
  const encrypted = combined.slice(12); // Rest is encrypted data

  const jsonString = await decryptData(encrypted, key, iv);
  return JSON.parse(jsonString);
}