// Authentication types
export interface PasskeyCredential {
  id: string;
  publicKey: ArrayBuffer;
  counter: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  authMethod: 'passkey' | 'password' | null;
  credentialId?: string;
  lastActivity: number;
}

export interface EncryptedData {
  version: string;
  encrypted: boolean;
  authMethod: 'passkey' | 'password';
  credentialId?: string;
  salt?: string;
  data: string;
}

// WebAuthn types
export interface WebAuthnCredential {
  id: ArrayBuffer;
  rawId: ArrayBuffer;
  response: AuthenticatorAttestationResponse;
  type: 'public-key';
}

export interface WebAuthnAssertion {
  id: ArrayBuffer;
  rawId: ArrayBuffer;
  response: AuthenticatorAssertionResponse;
  type: 'public-key';
}