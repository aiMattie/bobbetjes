// Central environment handling.
//
// The rule for a self-hostable app: a misconfigured instance must fail loudly
// at startup rather than run with a guessable secret. Nothing in here supplies
// a fallback value for anything security-relevant.

const MIN_SECRET_LENGTH = 32;

/** Secrets that must never survive into a real deployment. */
const KNOWN_WEAK_SECRETS = new Set([
  'changeme',
  'change-me',
  'secret',
  'password',
  'bobbetjes',
  'bobbetjes_dev',
  'development',
  'test',
  'replace-me',
  'your-secret-here',
]);

export class EnvError extends Error {}

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Reads a required secret. Throws when it is missing, too short, or one of the
 * placeholder values that tend to get copy-pasted out of a README.
 */
export function requireSecret(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new EnvError(`${name} is not set. Generate one with: openssl rand -base64 48`);
  }
  if (KNOWN_WEAK_SECRETS.has(value.toLowerCase())) {
    throw new EnvError(`${name} uses a placeholder value. Generate a real secret.`);
  }
  if (value.length < MIN_SECRET_LENGTH) {
    throw new EnvError(`${name} must be at least ${MIN_SECRET_LENGTH} characters.`);
  }
  return value;
}

export function optionalSecret(name: string): string | null {
  const value = process.env[name];
  if (!value) return null;
  if (KNOWN_WEAK_SECRETS.has(value.toLowerCase()) || value.length < MIN_SECRET_LENGTH) {
    throw new EnvError(`${name} is set but too weak. Generate a real secret or unset it.`);
  }
  return value;
}

/** Registration is closed unless the operator opens it explicitly. */
export function registrationOpen(): boolean {
  return process.env.ALLOW_REGISTRATION === 'true';
}

/**
 * LLM request bookkeeping: 'off' (default), 'usage' (counters, no bodies),
 * 'content' (also stores prompts, responses and IPs — only defensible when the
 * operator is the only user, or has told users about it).
 */
export function llmLogging(): 'off' | 'usage' | 'content' {
  const mode = (process.env.LLM_LOGGING ?? 'off').toLowerCase();
  if (mode === 'usage' || mode === 'content') return mode;
  return 'off';
}

/**
 * Directory that repository clones are confined to. Defaults to a dedicated
 * scratch directory — never the operator's own source tree, because every
 * GitHub-mode file write is resolved against this root.
 */
export function cloneRoot(): string {
  return process.env.CLONE_DIR ?? '/tmp/bobbetjes-repos';
}

/**
 * Validates configuration that must be correct before serving traffic.
 * Called from instrumentation.ts so a bad config fails at boot, not on the
 * first request that happens to touch it.
 */
export function validateEnv(): void {
  const problems: string[] = [];

  const check = (fn: () => unknown) => {
    try {
      fn();
    } catch (e) {
      problems.push(e instanceof Error ? e.message : String(e));
    }
  };

  // Session signing key: required whenever accounts are in play.
  if (process.env.NEXT_PUBLIC_REQUIRE_LOGIN === 'true' || process.env.DATABASE_URL) {
    check(() => {
      if (!process.env.JWT_SECRET && !process.env.NEXTAUTH_SECRET) {
        throw new EnvError(
          'JWT_SECRET (or NEXTAUTH_SECRET) must be set. Generate one with: openssl rand -base64 48',
        );
      }
      requireSecret(process.env.JWT_SECRET ? 'JWT_SECRET' : 'NEXTAUTH_SECRET');
    });
  }

  // Optional integrations: only checked when the operator enabled them.
  check(() => optionalSecret('OAUTH_ENCRYPTION_KEY'));
  check(() => optionalSecret('ADMIN_SECRET'));
  check(() => optionalSecret('GITHUB_WEBHOOK_SECRET'));

  if (process.env.GITHUB_CLIENT_ID && !process.env.GITHUB_CLIENT_SECRET) {
    problems.push('GITHUB_CLIENT_ID is set but GITHUB_CLIENT_SECRET is missing.');
  }

  if (isProduction()) {
    if (llmLogging() === 'content' && !process.env.LLM_LOGGING_CONSENT) {
      problems.push(
        'LLM_LOGGING=content stores user prompts and IPs. Set LLM_LOGGING_CONSENT=1 to confirm ' +
          'you have told your users, or use LLM_LOGGING=usage.',
      );
    }
    if (!process.env.NEXTAUTH_URL && !process.env.NEXT_PUBLIC_BASE_URL) {
      problems.push(
        'NEXTAUTH_URL (or NEXT_PUBLIC_BASE_URL) must be set in production — it is used for ' +
          'same-origin checks and OAuth callbacks.',
      );
    }
  }

  if (problems.length > 0) {
    throw new EnvError(
      `Invalid configuration:\n  - ${problems.join('\n  - ')}\n\nSee .env.example for the full list.`,
    );
  }
}
