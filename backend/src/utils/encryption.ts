import crypto from 'crypto';
import { env } from '../config/env';

// ═══════════════════════════════════════════════════════
//  AES-256-GCM Encryption / Decryption
//  Used for encrypting API keys at rest in the database.
// ═══════════════════════════════════════════════════════

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const AUTH_TAG_LENGTH = 16; // 128 bits

interface EncryptedData {
  encrypted: string; // hex-encoded ciphertext
  iv: string; // hex-encoded initialization vector
  authTag: string; // hex-encoded authentication tag
}

/**
 * Derive a 32-byte Buffer key from a hex string.
 * Throws if the key is not valid 64-char hex.
 */
function deriveKey(hexKey: string): Buffer {
  if (!/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw new Error(
      'Invalid encryption key: must be exactly 64 hex characters (32 bytes)'
    );
  }
  return Buffer.from(hexKey, 'hex');
}

/**
 * Encrypt plaintext using AES-256-GCM.
 *
 * @param text  - The string to encrypt
 * @param key   - 64-char hex key (defaults to ENCRYPTION_KEY env var)
 * @returns { encrypted, iv, authTag } — all hex-encoded strings
 */
export function encrypt(text: string, key?: string): EncryptedData {
  try {
    const keyBuffer = deriveKey(key ?? env.ENCRYPTION_KEY);
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    let ciphertext = cipher.update(text, 'utf8', 'hex');
    ciphertext += cipher.final('hex');

    return {
      encrypted: ciphertext,
      iv: iv.toString('hex'),
      authTag: cipher.getAuthTag().toString('hex'),
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Encryption failed';
    throw new Error(`Encryption error: ${msg}`);
  }
}

/**
 * Decrypt AES-256-GCM ciphertext back to plaintext.
 *
 * @param encrypted - Hex-encoded ciphertext
 * @param key       - 64-char hex key (defaults to ENCRYPTION_KEY env var)
 * @param iv        - Hex-encoded initialization vector
 * @param authTag   - Hex-encoded authentication tag
 * @returns The original plaintext string
 */
export function decrypt(
  encrypted: string,
  key: string | undefined,
  iv: string,
  authTag: string
): string {
  try {
    const keyBuffer = deriveKey(key ?? env.ENCRYPTION_KEY);
    const ivBuffer = Buffer.from(iv, 'hex');
    const authTagBuffer = Buffer.from(authTag, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, ivBuffer, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(authTagBuffer);

    let plaintext = decipher.update(encrypted, 'hex', 'utf8');
    plaintext += decipher.final('utf8');

    return plaintext;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Decryption failed';
    throw new Error(`Decryption error: ${msg}`);
  }
}

/**
 * Generate a cryptographically secure random hex token.
 */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Hash a string with SHA-256 (e.g., for storing refresh token hashes).
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
