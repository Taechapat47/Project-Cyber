// Web Crypto API Wrapper for AES-GCM encryption
// This uses a master password to derive a key, then encrypts/decrypts data.

const ITERATIONS = 100000;
const KEY_LENGTH = 256;
const DIGEST = 'SHA-256';

// Helper: Convert string to Uint8Array
const encodeStr = (str: string) => new TextEncoder().encode(str);
// Helper: Convert Uint8Array to string
const decodeStr = (buf: ArrayBuffer) => new TextDecoder().decode(buf);

// Convert ArrayBuffer to Base64 string
const bufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

// Convert Base64 string to ArrayBuffer
const base64ToBuffer = (base64: string): ArrayBuffer => {
  const binary_string = atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
};

// Derive an AES-GCM key from a master password
const deriveKey = async (password: string, salt: BufferSource): Promise<CryptoKey> => {
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encodeStr(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: ITERATIONS,
      hash: DIGEST,
    },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
};

/**
 * Encrypts a plaintext string using a password.
 * Returns a base64 encoded string containing the salt, iv, and ciphertext.
 */
export const encryptData = async (plaintext: string, password: string): Promise<string> => {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  
  const key = await deriveKey(password, salt);
  
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encodeStr(plaintext)
  );
  
  // Combine salt + iv + ciphertext into a single byte array for easy storage
  const combined = new Uint8Array(salt.length + iv.length + ciphertextBuffer.byteLength);
  combined.set(salt, 0);
  combined.set(iv, salt.length);
  combined.set(new Uint8Array(ciphertextBuffer), salt.length + iv.length);
  
  return bufferToBase64(combined.buffer);
};

/**
 * Decrypts a base64 encoded string using a password.
 */
export const decryptData = async (encryptedBase64: string, password: string): Promise<string> => {
  try {
    const combinedBuffer = base64ToBuffer(encryptedBase64);
    const combined = new Uint8Array(combinedBuffer);
    
    // Extract salt, iv, and ciphertext
    const salt = combined.slice(0, 16);
    const iv = combined.slice(16, 16 + 12);
    const ciphertext: BufferSource = combined.slice(16 + 12);
    
    const key = await deriveKey(password, salt);
    
    const plaintextBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      ciphertext
    );
    
    return decodeStr(plaintextBuffer);
  } catch (error) {
    throw new Error('Decryption failed. Incorrect password or corrupted data.', { cause: error });
  }
};

/**
 * Hashes a password using SHA-256 and returns a hex string.
 * Used for storing and comparing passwords securely instead of plaintext.
 */
export const hashPassword = async (password: string): Promise<string> => {
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encodeStr(password));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};
