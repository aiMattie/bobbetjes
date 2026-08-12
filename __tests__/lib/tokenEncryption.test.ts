import { describe, it, expect } from 'vitest';
import { encryptToken, decryptToken } from '@/lib/tokenEncryption';

describe('tokenEncryption', () => {
  const testKey = 'a'.repeat(64); // 32 bytes hex

  it('encrypts and decrypts a token round-trip', () => {
    const plaintext = 'sk-ant-oat01-test-token-12345';
    const { encrypted, iv } = encryptToken(plaintext, testKey);
    expect(encrypted).not.toBe(plaintext);
    expect(iv).toHaveLength(24); // 12 bytes = 24 hex chars
    const decrypted = decryptToken(encrypted, iv, testKey);
    expect(decrypted).toBe(plaintext);
  });

  it('produces different ciphertext for same plaintext (unique IV)', () => {
    const plaintext = 'test-token';
    const a = encryptToken(plaintext, testKey);
    const b = encryptToken(plaintext, testKey);
    expect(a.encrypted).not.toBe(b.encrypted);
    expect(a.iv).not.toBe(b.iv);
  });

  it('throws on tampered ciphertext', () => {
    const { encrypted, iv } = encryptToken('secret', testKey);
    const tampered = 'ff' + encrypted.slice(2);
    expect(() => decryptToken(tampered, iv, testKey)).toThrow();
  });

  it('throws on wrong key', () => {
    const { encrypted, iv } = encryptToken('secret', testKey);
    const wrongKey = 'b'.repeat(64);
    expect(() => decryptToken(encrypted, iv, wrongKey)).toThrow();
  });
});
