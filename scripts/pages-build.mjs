// scripts/pages-build.mjs — static-export build for Cloudflare Pages.
//
// The public bobbetjes.nl build is the browser-only guest version: a static
// export of the pages, plus two Cloudflare Pages Functions (/functions/api/...).
// Next's `output: export` (enabled via CF_PAGES) cannot build the server-only
// API routes, middleware, or server-rendered pages, so we move those OUT of the
// app/ tree (into .cf-stash/) for the duration of the export, then restore them.
//
// Usage:  CF_PAGES=1 node scripts/pages-build.mjs        (Cloudflare sets CF_PAGES)
// Output: ./out

import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';

const root = process.cwd();
const STASH = join(root, '.cf-stash');

// Paths that must not be part of the static export. They belong to the private
// host/CLI version; the public site replaces the two needed endpoints with
// Pages Functions in /functions. Must be moved OUTSIDE app/ so Next's route
// collector doesn't see them.
const MOVE = [
  'middleware.ts',
  'app/api',
  'app/admin', // operator UI; it only talks to server routes that do not exist here
  'app/(auth)', // login/register; no auth backend in the static build
  'app/(game)/kantoor/[...slug]', // deep-link handler; needs server projects (logged-in feature)
];

const moved = [];
function stash() {
  for (const rel of MOVE) {
    const src = join(root, rel);
    if (existsSync(src)) {
      const dst = join(STASH, rel);
      mkdirSync(dirname(dst), { recursive: true });
      renameSync(src, dst);
      moved.push([src, dst]);
    }
  }
}
function restore() {
  for (const [src, dst] of moved.reverse()) {
    if (existsSync(dst)) {
      mkdirSync(dirname(src), { recursive: true });
      renameSync(dst, src);
    }
  }
}

// The Prisma client (app/generated/prisma) is gitignored, so a fresh CI checkout
// (Cloudflare Pages) won't have it — generate it before the type-checked build,
// otherwise server-only files that use it type-check as `any` and the build fails.
const gen = spawnSync('npx', ['prisma', 'generate'], { stdio: 'inherit', env: process.env });
if (gen.status !== 0) process.exit(gen.status ?? 1);

stash();
try {
  const res = spawnSync('npx', ['next', 'build'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      CF_PAGES: process.env.CF_PAGES || '1',
      // This build has no server: guest mode is the only mode it can offer.
      NEXT_PUBLIC_GUEST_ONLY: 'true',
      NEXT_PUBLIC_REQUIRE_LOGIN: 'false',
      NEXT_PUBLIC_ALLOW_REGISTRATION: 'false',
    },
  });
  process.exitCode = res.status ?? 1;
} finally {
  restore();
  if (existsSync(STASH)) rmSync(STASH, { recursive: true, force: true });
}
