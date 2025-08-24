import type { WebAuthnCredential, WebAuthnAssertion, PasskeyCredential } from '../types/auth';

// Generate a random challenge for WebAuthn
function generateChallenge(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32));
}

// Convert ArrayBuffer to base64 string
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}

// Convert base64 string to ArrayBuffer
function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return buffer;
}

// Check if WebAuthn is supported
export function isWebAuthnSupported(): boolean {
  return !!(navigator.credentials && window.PublicKeyCredential);
}

// Check if platform authenticator (Touch ID, Face ID, Windows Hello) is available
export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false;

  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

// Register a new passkey
export async function registerPasskey(username: string = 'user'): Promise<PasskeyCredential> {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn is not supported in this browser');
  }

  const challenge = generateChallenge();
  const userId = crypto.getRandomValues(new Uint8Array(32));

  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: 'Todo App',
        id: window.location.hostname
      },
      user: {
        id: userId,
        name: username,
        displayName: 'User'
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' } // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        requireResidentKey: true
      },
      timeout: 60000
    }
  }) as WebAuthnCredential;

  if (!credential) {
    throw new Error('Failed to create passkey');
  }

  return {
    id: bufferToBase64(credential.rawId),
    publicKey: credential.response.getPublicKey()!,
    counter: credential.response.getPublicKey ? 0 : 0
  };
}

// Authenticate with an existing passkey
export async function authenticateWithPasskey(credentialId?: string): Promise<{ credentialId: string; signature: ArrayBuffer }> {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn is not supported in this browser');
  }

  const challenge = generateChallenge();
  const allowCredentials = credentialId ? [{
    id: base64ToBuffer(credentialId),
    type: 'public-key' as const
  }] : [];

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials,
      userVerification: 'required',
      timeout: 60000
    }
  }) as WebAuthnAssertion;

  if (!assertion) {
    throw new Error('Authentication failed');
  }

  return {
    credentialId: bufferToBase64(assertion.rawId),
    signature: assertion.response.signature
  };
}

// Derive encryption key from passkey signature
export async function deriveKeyFromPasskey(signature: ArrayBuffer): Promise<CryptoKey> {
  // Use the first 32 bytes of the signature as key material
  const keyMaterial = signature.slice(0, 32);

  return await crypto.subtle.importKey(
    'raw',
    keyMaterial,
    'AES-GCM',
    false,
    ['encrypt', 'decrypt']
  );
}

// Derive a consistent encryption key from passkey credential ID
export async function deriveKeyFromCredentialId(credentialId: string): Promise<CryptoKey> {
  // Create a consistent key from the credential ID
  const encoder = new TextEncoder();
  const credentialBuffer = encoder.encode(credentialId);

  // Use PBKDF2 to derive a proper encryption key from the credential ID
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    credentialBuffer,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Use a fixed salt for consistency (in production, you might want to store this)
  const salt = encoder.encode('todo-app-passkey-salt-v1');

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