import { PBKDF2_ITERATIONS, SALT_LENGTH, IV_LENGTH, KEY_LENGTH, PBKDF2_HASH } from './constants';

export interface EncryptionResult {
  ciphertext: ArrayBuffer;
  salt: Uint8Array;
  iv: Uint8Array;
  originalSha256: string;
  encryptedSha256: string;
}

export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const buf = data instanceof Uint8Array ? data.slice().buffer : data;
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  usages: KeyUsage[]
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: PBKDF2_HASH },
    baseKey,
    { name: 'AES-GCM', length: KEY_LENGTH * 8 },
    false,
    usages
  );
}

export async function encryptFile(file: File, passphrase: string): Promise<EncryptionResult> {
  const plaintext = await file.arrayBuffer();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const key = await deriveKey(passphrase, salt, ['encrypt']);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, plaintext);
  const originalSha256 = await sha256Hex(plaintext);
  const encryptedSha256 = await sha256Hex(ciphertext);
  return { ciphertext, salt, iv, originalSha256, encryptedSha256 };
}

export interface DecryptionResult {
  plaintext: ArrayBuffer;
}

export async function decryptFile(
  ciphertext: ArrayBuffer,
  passphrase: string,
  salt: Uint8Array,
  iv: Uint8Array
): Promise<DecryptionResult> {
  const key = await deriveKey(passphrase, salt, ['decrypt']);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, ciphertext);
  return { plaintext };
}
