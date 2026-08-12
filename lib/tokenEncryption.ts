import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getKeyBuffer(hexKey: string): Buffer {
  if (hexKey.length !== 64) {
    throw new Error('TOKEN_ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
  }
  return Buffer.from(hexKey, 'hex');
}

export function encryptToken(
  plaintext: string,
  hexKey: string,
): { encrypted: string; iv: string } {
  const key = getKeyBuffer(hexKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return {
    encrypted: encrypted + authTag,
    iv: iv.toString('hex'),
  };
}

export function decryptToken(
  encryptedWithTag: string,
  ivHex: string,
  hexKey: string,
): string {
  const key = getKeyBuffer(hexKey);
  const iv = Buffer.from(ivHex, 'hex');
  const authTagHex = encryptedWithTag.slice(-AUTH_TAG_LENGTH * 2);
  const encryptedHex = encryptedWithTag.slice(0, -AUTH_TAG_LENGTH * 2);
  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
