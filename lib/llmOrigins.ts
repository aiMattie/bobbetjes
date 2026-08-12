// SSRF guard for the "local LLM" provider.
//
// For Ollama the caller supplies a base URL, which means the server would
// fetch an arbitrary host on the caller's behalf — including cloud metadata
// endpoints and services on the private network. Self-hosters who want to use
// a local model must name the exact origins they trust:
//
//   ALLOWED_LOCAL_LLM_ORIGINS=http://127.0.0.1:11434
//
// The list is empty by default, so an untouched deployment cannot be used as
// a request proxy.

function allowList(): string[] {
  return (process.env.ALLOWED_LOCAL_LLM_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * Throws unless `baseUrl` exactly matches an allow-listed origin.
 * Returns the normalised origin on success.
 */
export function assertLocalLlmOriginAllowed(baseUrl: string): string {
  const allowed = allowList();
  if (allowed.length === 0) {
    throw new Error(
      'Local LLM provider is disabled. Set ALLOWED_LOCAL_LLM_ORIGINS to enable it.',
    );
  }

  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error('Invalid local LLM URL');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Local LLM URL must be http(s)');
  }
  if (url.username || url.password) {
    throw new Error('Credentials in the local LLM URL are not allowed');
  }

  // Compare on origin only — a matching origin plus an attacker-chosen path
  // is still confined to a host the operator trusts.
  const origin = url.origin;
  const matches = allowed.some((entry) => {
    try {
      return new URL(entry).origin === origin;
    } catch {
      return false;
    }
  });

  if (!matches) {
    throw new Error('Local LLM origin not allow-listed');
  }

  return origin;
}

export function localLlmEnabled(): boolean {
  return allowList().length > 0;
}
