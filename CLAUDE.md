# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Bobbetjes** is an 8-bit top-down simulation game where visitors play as a **klant** (client) who commissions work from a virtual AI-powered software company. The company is run by **MHard** (the directeur/NPC) and staffed by "bobbetjes" — pixel art AI agents that produce real deliverables.

**Status:** Alpha MVP — core infrastructure complete, game engine running, API functional.
**Design spec:** `BOBBETJES-Compleet-Ontwerp.md` (sections §3-§16 cover all game mechanics, agents, DB schema, APIs).

## Build & Run Commands

```bash
npm install --legacy-peer-deps  # Install deps (peer conflict requires this flag)

# Start services (Postgres in Docker, app on host)
npm run db:up            # Start the Postgres container
npm run dev              # Next.js dev server (localhost:3037)

npm run build            # Production build (standalone output)
npm run start            # Production server (localhost:3037)
npm run lint             # ESLint
npx prisma generate      # Regenerate Prisma client (after schema changes)
npx prisma migrate dev   # Create/apply migration (needs running DB)
npm run db:seed          # Seed demo data (needs SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD)
npm run db:down          # Stop the Postgres container

# Tests
npx playwright test              # All E2E tests (requires app on :3037)
npx playwright test --grep "Landing"  # Run specific test
npx playwright install chromium  # Install browser (first time)
npx vitest                       # Unit tests (Vitest)
npx vitest run path/to/test.ts   # Run a single unit test
```

## Architecture

### Browser-First (Priority 1)

Guest mode is the primary experience — the game runs entirely in the browser without registration:
- Game state persisted in `localStorage` (`lib/localGameState.ts`)
- LLM API keys stored in browser only (`lib/llmKeys.ts`), never sent to our server for storage
- Thin CORS proxy at `/api/llm/proxy` forwards LLM calls (providers block browser CORS)
- Logged-in mode adds server persistence via PostgreSQL but is optional

### Phaser ↔ React Bridge

Phaser runs client-side only (no SSR). The bridge pattern:
1. `components/game/GameCanvas.tsx` — React wrapper, dynamically imports Phaser
2. `game/GameManager.ts` — Singleton event bus between React and Phaser
3. React pushes state → Phaser via `GameManager.updateGameState()`
4. Phaser emits events → React via `GameManager.on(event, callback)`

Scenes: `BootScene` (loading/textures) → `KantoorScene` (main office). All sprites are generated programmatically — no external sprite files.

### LLM Multi-Provider

```
Browser (API key in localStorage)
  → lib/llmClient.ts (chatWithLLM)
    → POST /api/llm/proxy (forwards key, never stores it)
      → Claude API / OpenAI API / Gemini API
```

Provider config in `lib/llmProviders.ts`, request validation in `app/api/llm/proxy/route.ts`. Client-side key management in `lib/llmKeys.ts`. Supports Claude, OpenAI, Gemini, Grok and local Ollama — the last only for origins listed in `ALLOWED_LOCAL_LLM_ORIGINS`.

### AI Orchestration

Two modes: **intake** (default) and **github**.

**Intake mode** (HTML/CSS output):
- `lib/orchestrator.ts` → `analyzeProject()` — Analyzes intake conversations, generates project plans (tasks by department)
- `lib/taskExecutor.ts` — Executes individual tasks: generates one HTML/CSS section per task
- `lib/projectExecutor.ts` — Sequentially executes all tasks, assembles final preview
- Pipeline: klant chat → orchestrator → tasks → bobbetjes → HTML/CSS sections → preview

**GitHub mode** (real code changes):
- `lib/orchestrator.ts` → `analyzeGitHubRepo()` — Analyzes a cloned repo + klant conversation, generates tasks for real file modifications
- `lib/githubTaskExecutor.ts` — Executes tasks on real files: reads source, calls LLM, produces file changes
- `lib/importTracer.ts` — Parses JS/TS/Python imports to build dependency context per task
- `lib/contextSelector.ts` — LLM-assisted fallback: asks the LLM which files are relevant when import tracing finds too few
- File context pipeline: keyword match → import tracing → LLM fallback (capped at 15 files per task)
- Pipeline: klant chat + GitHub URL → clone repo → analyze → orchestrate → bobbetjes modify real files → diff review → auto-create PR

### GitHub Integration

**OAuth flow:**
- `app/api/auth/github/route.ts` — Initiates GitHub OAuth (scopes: `repo`, `read:user`)
- `app/api/auth/github/callback/route.ts` — Exchanges code for token, encrypts (AES-256-CBC), stores in `UserOAuthToken` table
- `lib/github.auth.ts` — Shared `getGitHubToken(request)` helper used by all GitHub API routes
- Guest mode: token stored in httpOnly cookie (8h). Logged-in: encrypted in DB.

**Repo operations (`lib/github.ts`):**
- `cloneRepo()` — `git clone --depth 1` to `/tmp/bobbetjes-repos/{projectId}/`
- `buildFileTree()` — Recursive file listing (skips node_modules/.git, max depth 4)
- `commitAndPush()` — Create branch, stage, commit, push with token auth
- `createPullRequest()` — GitHub REST API PR creation
- `cleanupClone()` — Remove cloned repo

**Repo analysis:**
- `lib/githubAnalyzer.ts` — Client-safe: `RepoContext` type + `repoContextToPrompt()` formatting
- `lib/githubAnalyzer.server.ts` — Server-only: `analyzeRepo()` reads files, detects tech stack, builds summary

**GitHub API endpoints:**
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/github/clone` | POST | Clone repo, return analysis |
| `/api/github/branches` | GET | List repo branches + default |
| `/api/github/read-files` | POST | Read files from clone |
| `/api/github/write-files` | POST | Write file changes to clone |
| `/api/github/revert-files` | POST | Revert files via git checkout |
| `/api/github/pr` | POST | Create PR (returns prUrl, prNumber, branchName, headSha) |
| `/api/github/pr-status` | GET | Poll PR status (open/merged/closed) |
| `/api/github/push-feedback` | POST | Push feedback commits to existing PR branch |
| `/api/github/webhook` | POST | Receive GitHub PR events (HMAC-SHA256 verified) |
| `/api/github/deploy-preview` | GET | Check GitHub Deployments API for Vercel preview URL |
| `/api/auth/github` | GET | Initiate GitHub OAuth |
| `/api/auth/github/callback` | GET | OAuth callback, store token |

**UI Components (`components/github/`):**
- `GitHubLoginButton.tsx` — "Login met GitHub" OAuth button
- `GitHubRepoLoader.tsx` — Modal: repo URL + branch dropdown (auto-fetched)
- `DiffViewer.tsx` — Single file diff display (before/after)
- `DiffReviewScreen.tsx` — Final review with per-file checkboxes before PR
- `BobbetjeTaskChat.tsx` — Post-task chat with redo capability
- `FeedbackPanel.tsx` — Post-PR feedback with per-file annotations

**Project routing:** `project.sourceType` field (`"intake"` or `"github"`) determines which pipeline `projectExecutor` uses. GitHub mode writes real files and skips HTML assembly/QA review.

### State Management

- **Zustand** (`stores/`): `gameStore` (company, departments, views, GitHub state), `projectStore` (projects, tasks), `chatStore` (messages, decisions)
- **Guest mode**: Zustand mutations auto-persist to localStorage via `persistToLocal()`
- **Logged-in mode**: API calls + localStorage as cache
- **GitHub state** in gameStore: `githubCloneStatus`, `githubRepoContext`, `hasGitHubToken`, `pendingDiffs`, `diffReviewVisible`, `taskChats`, `feedbackMode`, `prBranchName`, `deployPreviewUrl`

### Auth Flow

JWT-based via `jose` library (`lib/auth.ts`). Token stored in `localStorage.bobbetjes_token`. API routes verify via `getUserFromToken(request)`. Passwords hashed with bcryptjs. GitHub OAuth adds a separate token flow — see GitHub Integration section above.

### Database (Prisma 7)

Schema at `prisma/schema.prisma`. Key: Prisma 7 uses `prisma.config.ts` for datasource URL (not in schema). Client generated to `app/generated/prisma/client`. Uses `@prisma/adapter-pg` driver adapter — `PrismaClient` requires an `adapter` argument (see `lib/db.ts`).

Models: User → Company → Department → Bobbetje, Company → Project → Task, Message, ApiUsage, UserOAuthToken.

GitHub fields on Project: `sourceType`, `githubUrl`, `githubOwner`, `githubRepo`, `githubBranch`, `clonePath`, `prUrl`, `prNumber`, `prStatus`.

## LLM Prompts

All prompts are in Dutch. The visitor is always framed as a klant (client), never as the directeur.

| Prompt | File | Role | Temperature | Notes |
|--------|------|------|-------------|-------|
| `BOBBETTE_SYSTEM_PROMPT` | `components/chat/BobbetteChat.tsx` | Sales & intake specialist — main chat, triggers orchestrator | 0.8 | Has web search enabled, never asks about budget |
| `SALES_SYSTEM_PROMPT` | `components/chat/SalesChat.tsx` | Sophie Sales — secondary sales bobbetje | 0.8 | Never asks about budget |
| `ORCHESTRATOR_SYSTEM_PROMPT` | `lib/orchestrator.ts` | Analyzes intake → creates project plan with tasks per department | 0.3 | JSON output only, aware of MVP limitation (static HTML/CSS) |
| `TASK_EXECUTOR_PROMPT` | `lib/taskExecutor.ts` | Senior frontend dev — builds one HTML/CSS section per task | 0.4 | JSON output with html/css/section/description fields |
| Bobbetje personalities | `lib/bobbetjePersonalities.ts` | Per-bobbetje chat prompts (6 named + department defaults) | 0.8 | Shared `BASE_RULES` for language/style consistency |
| `GITHUB_ORCHESTRATOR_PROMPT` | `lib/orchestrator.ts` | Analyzes repo + conversation → tasks for real file changes | 0.3 | JSON output, no HTML/CSS limitation |
| `GITHUB_TASK_PROMPT` | `lib/githubTaskExecutor.ts` | Senior dev — modifies real files per task | 0.4 | JSON with filePath/action/content per change |
| Context selector | `lib/contextSelector.ts` | Selects relevant files from file tree for a task | 0.1 | JSON array output, max 10 files |

Key rules across all prompts:
- Never ask about budget
- Keep responses short (2-4 sentences)
- Use ★ stars for 8-bit atmosphere
- MHard is the directeur, visitor is a klant

## Visual Design Rules

- **Always light theme** (#FFFCF5 background) — never dark mode
- Flat colors only, no gradients, no shadows, no realistic images
- Primary: Bobbetjes Paars (#7C3AED), Accent: Bobbetjes Roze (#FF6B9D)
- Fonts: `Orbitron` (titles), `Chakra Petch` (game UI), `Inter` (body/chat), `JetBrains Mono` (code)
- Sprites: 32×48px, mood emoji overlay above head, LLM provider glow outline
- Star (★) decorations throughout UI
- 8px border-radius on UI elements, 2px colored borders on cards

## Tech Stack Notes

- **Tailwind CSS 4** with `@tailwindcss/postcss` — config via CSS, not `tailwind.config.js`
- **Zod** for schema validation (API routes and forms)
- **simple-git** for server-side git operations (clone, commit, push)
- **GitHub REST API** for PR creation, branch listing, deployments, webhooks

## Game Language

Game UI text is in **Dutch**. Code and variable names are in **English**.

## Infrastructure

- **Postgres in Docker** — `docker-compose.yml` runs the database only, bound to 127.0.0.1
- `npm run db:up` starts Postgres 16; the app itself runs on the host
- `npm run dev` starts Next.js on port 3037 (`BOB_PORT` overrides)
- Dockerfile kept for production/CI deployments only
- All work happens in-request: there is no background worker and nothing spawns
  processes on the host. Task execution is client-side (`lib/projectExecutor.ts`)

## Security invariants

These hold across the codebase; a change that breaks one needs a deliberate
decision, not an incidental edit. Details in `SECURITY.md`.

- No secret has a working default. `lib/env.ts` validates configuration at boot
  via `instrumentation.ts`
- Every route that writes files, runs git, or spends someone's money checks
  origin, identity and a rate limit — `requireGitHubAccess()` bundles the three
- Filesystem paths built from request or LLM output go through `safeJoin()`
  against `CLONE_DIR` or `DOCS_ROOT`
- Git operations use the caller's OAuth token, never a server-wide credential,
  and only `github.com` owner/repo URLs are accepted
- The LLM proxy stores no prompt content unless the operator opts in
  (`LLM_LOGGING`), and only ever a hash of an API key

## Testing

- **E2E (Playwright):** Tests in `tests/e2e/`, config at `playwright.config.ts` (base URL: `http://localhost:3037`). Covers: landing page, auth flows, kantoor game view, API endpoints, visual design compliance.
- **Unit (Vitest):** Tests in `tests/unit/`. Run with `npm test`.
- CI runs lint, typecheck, unit tests, build, `npm audit` and a secret scan on
  every pull request (`.github/workflows/ci.yml`).
