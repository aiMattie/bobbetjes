# ★ Bobbetjes

An 8-bit simulation game where you play a client commissioning work from a
virtual software company. The staff — the *bobbetjes* — are pixel-art AI agents,
and the work they produce is real: HTML/CSS pages, or actual commits and pull
requests against a GitHub repository.

You bring your own LLM key. The game runs in the browser; no account needed.

## Quick start

```bash
git clone https://github.com/<you>/bobbetjes.git
cd bobbetjes
npm install --legacy-peer-deps
npm run dev
```

Open <http://localhost:3037>, enter an API key for Claude, OpenAI or Gemini
when prompted, and talk to Bobbette at the front desk.

That is the whole setup for guest mode. The key stays in your browser's
`localStorage` and is only ever relayed through `/api/llm/proxy`, which exists
because LLM providers block direct browser calls.

## Two ways to play

**Intake mode** (default) — describe what you want. The orchestrator turns the
conversation into tasks per department, the bobbetjes build HTML/CSS sections,
and the result is assembled into a live preview.

**GitHub mode** — paste a repository URL. The repo is cloned, the agents make
real file changes, you review the diff, and a pull request is opened on a
branch. Requires a GitHub OAuth app; see [`.env.example`](.env.example).

## Persistent mode (optional)

Guest mode keeps everything in `localStorage`. For accounts, saved projects and
a task history, add Postgres:

```bash
cp .env.example .env          # set POSTGRES_PASSWORD, DATABASE_URL, JWT_SECRET
npm run db:up                 # Postgres in Docker, bound to 127.0.0.1
npx prisma migrate dev
npm run db:seed               # needs SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD
npm run dev
```

The app refuses to start with a missing, short or placeholder secret. That is
deliberate — see [SECURITY.md](SECURITY.md).

Sign-up is closed by default. Open it with `ALLOW_REGISTRATION=true` **and**
`NEXT_PUBLIC_ALLOW_REGISTRATION=true`.

## Architecture

```
Browser (game + API key)
  └─ Phaser 3 canvas ↔ React UI  (game/GameManager.ts is the bridge)
       └─ lib/orchestrator.ts     conversation → tasks per department
            └─ lib/projectExecutor.ts    runs tasks, assembles the preview
                 └─ /api/llm/proxy → Claude / OpenAI / Gemini / local
```

- **Guest-first.** Game state lives in `localStorage` (`lib/localGameState.ts`).
  Postgres is an add-on, not a requirement.
- **Phaser is client-only.** `components/game/GameCanvas.tsx` imports it
  dynamically; `game/GameManager.ts` is the event bus between React and Phaser.
  Every sprite is generated in code — there are no image assets.
- **GitHub mode** clones into `CLONE_DIR`, one directory per project, and every
  file operation resolves through `safeJoin()` against that root.

Longer notes live in [`docs/`](docs/); `CLAUDE.md` is the orientation file for
AI coding agents working on this repo.

## Deploying

**Cloudflare Pages** (what bobbetjes.nl runs on) serves the guest-only build: a
static export plus two Pages Functions.

| Setting | Value |
| --- | --- |
| Build command | `npm run pages:build` |
| Output directory | `out` |
| Environment variable | `NPM_FLAGS=--legacy-peer-deps` |

`scripts/pages-build.mjs` moves the server-only trees (`app/api`, `app/admin`,
`app/(auth)`, `middleware.ts`) aside for the export and restores them
afterwards, so the published site cannot expose routes it has no backend for.
Accounts, persistence and GitHub mode are unavailable there by design — the two
Pages Functions in `functions/` cover the LLM proxy and the shared prompts.

Optional Pages variables: `ALLOWED_LOCAL_LLM_ORIGINS` (off by default),
`BRAIN_URL` and `BRAIN_API_TOKEN` (shared prompt store).

Security headers come from `public/_headers`, which the export copies into
`out/`. **Add a Cloudflare rate limiting rule on `/api/llm/proxy`** — Pages
Functions run in short-lived isolates, so the proxy cannot rate limit itself.

Any Node host runs the full version: `npm run build && npm start`, with the
environment from `.env.example`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3037 |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Types for the app and the Pages Functions |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright, needs a running app) |
| `npm run db:up` / `db:down` | Postgres container |
| `npm run db:seed` | Seed demo data |

## Tech

Next.js 16 (App Router) · React 19 · Phaser 3 · TypeScript · Tailwind 4 ·
Zustand · Prisma 7 + Postgres · Zod · Framer Motion

## Contributing

Bug reports, ideas and pull requests are welcome — see
[CONTRIBUTING.md](CONTRIBUTING.md). Security issues go through private
disclosure instead: [SECURITY.md](SECURITY.md).

The game's interface language is Dutch; code, comments and commit messages are
in English.

## Licence

MIT — see [LICENSE](LICENSE).
