import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from 'crypto';

const SCRYPT_SALT = 'bobbetjes.oauth.v1';

function getSecret(): string {
  const raw = process.env.OAUTH_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET;
  if (!raw || raw.length < 16) {
    throw new Error(
      'OAUTH_ENCRYPTION_KEY (or NEXTAUTH_SECRET) must be set and ≥16 chars',
    );
  }
  return raw;
}

let cachedKey: Buffer | null = null;

export function deriveKey(): Buffer {
  if (cachedKey) return cachedKey;
  cachedKey = scryptSync(getSecret(), SCRYPT_SALT, 32);
  return cachedKey;
}

// Legacy zero-padded key, used only to decrypt rows encrypted by the previous
// implementation (pre-scrypt). Never use for new ciphertexts.
function legacyZeroPaddedKey(): Buffer {
  const raw = process.env.OAUTH_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || '';
  const buf = Buffer.alloc(32, 0);
  Buffer.from(raw, 'utf8').copy(buf);
  return buf;
}

export function encryptString(plaintext: string): string {
  const key = deriveKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${enc.toString('base64url')}`;
}

export function decryptString(payload: string): string {
  if (!payload.startsWith('v1.')) {
    throw new Error('Not a v1 ciphertext');
  }
  const [, ivB64, tagB64, encB64] = payload.split('.');
  if (!ivB64 || !tagB64 || !encB64) throw new Error('Invalid ciphertext');
  const key = deriveKey();
  const iv = Buffer.from(ivB64, 'base64url');
  const tag = Buffer.from(tagB64, 'base64url');
  const enc = Buffer.from(encB64, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
  return dec.toString('utf8');
}

// AES-256-CBC writer using the new scrypt-derived key. Used for DB columns
// that still ship an explicit iv (UserOAuthToken.accessTokenEnc/iv).
export function encryptLegacyFields(plaintext: string): { encrypted: string; iv: string } {
  const key = deriveKey();
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-cbc', key, iv);
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return { encrypted: enc.toString('hex'), iv: iv.toString('hex') };
}

function decryptCbc(key: Buffer, encHex: string, ivHex: string): string {
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = createDecipheriv('aes-256-cbc', key, iv);
  let dec = decipher.update(encHex, 'hex', 'utf8');
  dec += decipher.final('utf8');
  return dec;
}

export function decryptLegacyFields(encHex: string, ivHex: string): string {
  // Try the new scrypt-derived key first; if it fails, fall back to the old
  // zero-padded Buffer scheme so existing rows remain readable.
  try {
    return decryptCbc(deriveKey(), encHex, ivHex);
  } catch {
    return decryptCbc(legacyZeroPaddedKey(), encHex, ivHex);
  }
}
