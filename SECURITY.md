# Security

## Reporting a vulnerability

Please report security issues privately through
[GitHub's private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
on this repository, rather than in a public issue.

Include what you did, what happened, and what you expected. A proof of concept
helps. You will get an acknowledgement within a few days.

## What this application does

Bobbetjes is not an ordinary CRUD app. Two capabilities deserve attention
before you deploy it anywhere other than your own machine:

1. **It forwards LLM requests.** `/api/llm/proxy` exists because browsers
   cannot call LLM providers directly (CORS). It relays the caller's own API
   key and never persists it in plaintext.
2. **It writes to real repositories.** In GitHub mode the agents clone a
   repository, modify files and open a pull request, using the caller's own
   OAuth token.

Both are gated, but they are exactly the features an attacker would want.

## Threat model

The instance operator is trusted. Visitors are not. The design assumes a
visitor may be hostile, and that a self-hoster may deploy without reading the
documentation — so the insecure configuration is the one that refuses to start.

| Risk | Control |
| --- | --- |
| Open LLM relay | Same-origin check, per-user/per-IP rate limits, request size and message caps, schema validation |
| SSRF via the local-model base URL | `ALLOWED_LOCAL_LLM_ORIGINS` allow-list, empty by default — local models are off until an operator names an origin |
| Prompt/PII retention | `LLM_LOGGING=off` by default; `content` mode additionally requires `LLM_LOGGING_CONSENT` in production |
| API key theft | Keys live in the browser; the server stores only a SHA-256 hash and a mask |
| Path traversal in GitHub mode | Every path resolves through `safeJoin()` against `CLONE_DIR`; writes to `.git/` are refused |
| Arbitrary git transports (`file://`, `ext::`) | Only `github.com` owner/repo URLs are accepted; anything else is rejected before reaching git |
| Cross-user repository access | Clones and pushes use the caller's OAuth token over HTTPS — the host's SSH identity is never used on a visitor's behalf |
| OAuth CSRF | `state` is stored in an httpOnly cookie and compared constant-time on callback |
| Token leakage via git remotes | Tokens are set on the remote only for the duration of a push and stripped from errors before logging |
| Guessable secrets | `lib/env.ts` rejects missing, short and placeholder secrets at boot (`instrumentation.ts`) |
| Open sign-up | Registration is closed unless `ALLOW_REGISTRATION=true` |
| Brute force on admin endpoints | Constant-time comparison, per-IP rate limit, 404 when `ADMIN_SECRET` is unset |
| Webhook spoofing | HMAC-SHA256 over the raw body, constant-time compare |
| XSS | CSP without `unsafe-eval` in production, `nosniff`, `frame-ancestors 'none'`, generated previews rendered in a sandboxed iframe |

## Known limitations

Be aware of these before exposing an instance to the internet:

- **The session token is readable by JavaScript.** The login route sets an
  httpOnly cookie, but the client also keeps the JWT in `localStorage` so that
  guest and logged-in modes share one code path. A successful XSS therefore
  yields a session token. The CSP is the primary mitigation.
- **Rate limiting is per process and in-memory.** Run more than one instance
  and each keeps its own counters. Put a shared limiter in front of a
  multi-instance deployment.
- **GitHub mode grants `repo` scope.** That is broader than most projects need;
  it is what the current clone-and-push flow requires. Use a machine account if
  that scope is uncomfortable.
- **Agents write whatever the model produces.** Changes are shown for review
  before a pull request is opened, and they land on a branch, never on the
  default branch — but review them.
- **Static exports cannot send headers.** `next.config.ts` sets the security
  headers for the server build; the Cloudflare Pages export relies on
  `public/_headers`. Any other static host must apply the same headers itself.
- **The LLM proxy exists twice.** `app/api/llm/proxy/route.ts` serves the server
  build and `functions/api/llm/proxy.ts` the Cloudflare Pages build. They carry
  the same guards; a change to one must be mirrored, or the static deployment
  quietly becomes the weaker of the two. Both are type-checked by
  `npm run typecheck`.
- **The Pages Function cannot rate limit itself.** Its isolates are short-lived,
  so an in-memory counter means nothing. A Cloudflare rate limiting rule on
  `/api/llm/proxy` is part of that deployment, not an optional extra.

## Deployment checklist

- [ ] `JWT_SECRET` set, 32+ characters, unique to this instance
- [ ] `ALLOW_REGISTRATION` deliberately chosen
- [ ] `CLONE_DIR` points at scratch space, not at your source tree
- [ ] `ADMIN_SECRET` set (or admin endpoints intentionally left at 404)
- [ ] `LLM_LOGGING` deliberately chosen; `content` only with users informed
- [ ] `ALLOWED_LOCAL_LLM_ORIGINS` empty unless you run a local model
- [ ] TLS terminated in front of the app; `NEXTAUTH_URL` uses `https://`
- [ ] Postgres not reachable from the public internet
