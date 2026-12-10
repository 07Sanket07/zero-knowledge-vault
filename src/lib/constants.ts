export const PBKDF2_ITERATIONS = 250_000;
export const SALT_LENGTH = 16;
export const IV_LENGTH = 12;
export const KEY_LENGTH = 32;
export const ENCRYPTION_ALGORITHM = 'AES-256-GCM';
export const FORMAT_VERSION = 1;
export const MAX_FILE_SIZE = 100 * 1024 * 1024;
export const PBKDF2_HASH = 'SHA-256';

export const UI = {
  maxFilenameLength: 255,
  toastTimeoutMs: 5000,
} as const;
