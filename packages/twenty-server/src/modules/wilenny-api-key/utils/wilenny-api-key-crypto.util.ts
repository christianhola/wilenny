import { createHash, randomBytes, timingSafeEqual } from 'crypto';

// Plaintext key format: wlny_ followed by 32 url-safe characters
// (256 bits of entropy). Example: wlny_Ab3dEf7hK9mN2pQ4rS6tU8vWxYz01234
export const WILENNY_API_KEY_PREFIX = 'wlny_';
export const WILENNY_API_KEY_SECRET_LENGTH = 32;

// The visible prefix stored and listed: wlny_ + first 4 secret characters.
export const WILENNY_API_KEY_VISIBLE_PREFIX_LENGTH = 4;

export const generateWilennyApiKeyPlaintext = (): string => {
  const secret = randomBytes(WILENNY_API_KEY_SECRET_LENGTH)
    .toString('base64url')
    .slice(0, WILENNY_API_KEY_SECRET_LENGTH);

  return `${WILENNY_API_KEY_PREFIX}${secret}`;
};

export const getWilennyApiKeyVisiblePrefix = (plaintextKey: string): string =>
  plaintextKey.slice(
    0,
    WILENNY_API_KEY_PREFIX.length + WILENNY_API_KEY_VISIBLE_PREFIX_LENGTH,
  );

export const hashWilennyApiKey = (plaintextKey: string): string =>
  createHash('sha256').update(plaintextKey, 'utf8').digest('hex');

export const isWilennyApiKeyFormatValid = (value: unknown): boolean =>
  typeof value === 'string' &&
  value.startsWith(WILENNY_API_KEY_PREFIX) &&
  value.length ===
    WILENNY_API_KEY_PREFIX.length + WILENNY_API_KEY_SECRET_LENGTH;

// Constant-time comparison of two hex digests.
export const hashesEqual = (a: string, b: string): boolean => {
  const bufferA = Buffer.from(a, 'utf8');
  const bufferB = Buffer.from(b, 'utf8');

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
};
