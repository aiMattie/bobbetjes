import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const getEncryptionKey = () =>
  Buffer.from(
    (process.env.OAUTH_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || '')
      .padEnd(32, '0')
      .slice(0, 32),
  );

interface EncryptedValue {
  encrypted: string;
  iv: string;
}

export function encryptValue(plaintext: string): EncryptedValue {
  const key = getEncryptionKey();
  const iv = randomBytes(16);
  const cipher = createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return { encrypted, iv: iv.toString('hex') };
}

export function decryptValue(encrypted: string, iv: string): string {
  const key = getEncryptionKey();
  const ivBuf = Buffer.from(iv, 'hex');
  const decipher = createDecipheriv('aes-256-cbc', key, ivBuf);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

export interface ProjectCredentialInput {
  label: string;
  loginUrl: string;
  username: string;
  password: string;
}

export interface DecryptedCredential {
  id: string;
  label: string;
  loginUrl: string;
  username: string;
  password: string;
}

export async function saveProjectCredential(
  projectId: string,
  input: ProjectCredentialInput,
): Promise<string> {
  const { default: db } = await import('@/lib/db');
  const { encrypted: usernameEnc, iv } = encryptValue(input.username);
  const { encrypted: passwordEnc } = encryptValue(input.password);
  const credential = await db.projectCredential.create({
    data: {
      projectId,
      label: input.label,
      loginUrl: input.loginUrl,
      usernameEnc,
      passwordEnc,
      iv,
    },
  });
  return credential.id;
}

export async function getProjectCredentials(
  projectId: string,
): Promise<DecryptedCredential[]> {
  const { default: db } = await import('@/lib/db');
  const credentials = await db.projectCredential.findMany({
    where: { projectId },
  });
  return credentials.map((c) => ({
    id: c.id,
    label: c.label,
    loginUrl: c.loginUrl,
    username: decryptValue(c.usernameEnc, c.iv),
    password: decryptValue(c.passwordEnc, c.iv),
  }));
}

export function getInternalCredentials(): DecryptedCredential | null {
  const url = process.env.DOCS_INTERNAL_URL;
  const username = process.env.DOCS_INTERNAL_USER;
  const password = process.env.DOCS_INTERNAL_PASS;
  if (!url || !username || !password) return null;
  return {
    id: 'internal',
    label: 'Bobbetjes Intern',
    loginUrl: url,
    username,
    password,
  };
}
