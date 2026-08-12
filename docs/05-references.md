# ★ Bobbetjes — Referenties

> Externe links, documentatie, tools en inspiratiebronnen.

---

## Design Document

| Document | Locatie |
|----------|---------|
| Compleet Game Design & Technisch Ontwerp | `BOBBETJES-Compleet-Ontwerp.md` |
| Visual Assets | `assets/` directory |

### Secties in het Ontwerp Document

| Sectie | Inhoud |
|--------|--------|
| §1 | Visie & Concept |
| §2 | Brand Guide (kleuren, fonts, visuele stijl) |
| §3 | Game Design (gameplay loop, directeursmechanisme, gamification) |
| §4 | Functioneel Ontwerp (user flows, schermen) |
| §5 | Schermontwerpen (responsive, UI componenten) |
| §6 | Afdelingen & AI Agents (16 agent types, system prompts) |
| §7 | Technische Architectuur (full stack details) |
| §8 | Database Ontwerp (alle tabellen met SQL) |
| §9 | API Specificaties (REST + WebSocket events) |
| §10 | Webhook & Integraties |
| §11 | Authenticatie & Multi-LLM |
| §12 | Teststrategie |
| §13 | Performance & Schaalbaarheid |
| §14 | Beveiliging & Privacy |
| §15 | Monetisatie |
| §16 | Roadmap & Planning |

---

## Technische Documentatie

### Frameworks & Libraries

| Technologie | Documentatie |
|------------|-------------|
| Next.js 16 | https://nextjs.org/docs |
| Phaser 3 | https://phaser.io/docs |
| Prisma 7 | https://www.prisma.io/docs |
| Zustand | https://zustand.docs.pmnd.rs/ |
| React Query | https://tanstack.com/query/latest |
| Tailwind CSS 4 | https://tailwindcss.com/docs |
| Socket.IO | https://socket.io/docs |
| Playwright | https://playwright.dev/docs |
| Zod | https://zod.dev |
| jose (JWT) | https://github.com/panva/jose |
| Framer Motion | https://motion.dev/docs |
| BullMQ | https://docs.bullmq.io |

### AI Provider API's

| Provider | API Documentatie | Console / Dashboard |
|----------|-----------------|---------------------|
| Anthropic (Claude) | https://docs.anthropic.com | https://console.anthropic.com |
| OpenAI | https://platform.openai.com/docs | https://platform.openai.com |
| Google Gemini | https://ai.google.dev/docs | https://aistudio.google.com |

### Standaard Modellen in Proxy

| Provider | Model ID |
|----------|---------|
| Claude | `claude-sonnet-4-20250514` |
| OpenAI | `gpt-4o-mini` |
| Gemini | `gemini-2.0-flash` |

---

## Game Inspiratie

| Bron | Wat we overnemen |
|------|-----------------|
| Theme Hospital | Top-down gebouw management, humor |
| Two Point Hospital | Afdelingen uitbreiden, medewerker management |
| Game Dev Tycoon | Productontwikkeling simulatie |
| Factorio | Resource management, automatisering |
| ChatGPT / Claude | AI-gedreven werkelijke output |

---

## Google Fonts

| Font | Gebruik | URL |
|------|---------|-----|
| Press Start 2P | Titels, logo | https://fonts.google.com/specimen/Press+Start+2P |
| VT323 | Game UI tekst | https://fonts.google.com/specimen/VT323 |
| Inter | Body, chat | https://fonts.google.com/specimen/Inter |
| JetBrains Mono | Code blocks | https://fonts.google.com/specimen/JetBrains+Mono |

---

## Interne Bestanden Referentie

### Kern Bestanden

| Bestand | Beschrijving |
|---------|-------------|
| `lib/types.ts` | Alle TypeScript types en display maps |
| `lib/constants.ts` | Game constanten (levels, XP, achievements, kleuren) |
| `lib/auth.ts` | JWT creatie en verificatie |
| `lib/db.ts` | Prisma client singleton |
| `lib/llmClient.ts` | Browser-side LLM client |
| `lib/llmKeys.ts` | API key management (localStorage) |
| `lib/localGameState.ts` | Gast-modus state persistence |

### Game Engine

| Bestand | Beschrijving |
|---------|-------------|
| `game/config.ts` | Phaser configuratie factory |
| `game/GameManager.ts` | React ↔ Phaser event bridge |
| `game/scenes/BootScene.ts` | Laadscherm + texture generatie |
| `game/scenes/KantoorScene.ts` | Hoofd kantoorweergave |
| `game/sprites/BobbetjeSprite.ts` | Bobbetje sprite rendering |
| `game/sprites/DepartmentRoom.ts` | Afdeling kamer rendering |

### Configuratie

| Bestand | Beschrijving |
|---------|-------------|
| `prisma/schema.prisma` | Database schema (8 modellen, 6 enums) |
| `prisma.config.ts` | Prisma datasource configuratie |
| `docker-compose.yml` | Docker services (app, postgres, redis) |
| `Dockerfile` | Multi-stage production build |
| `playwright.config.ts` | E2E test configuratie |
| `next.config.ts` | Next.js + Phaser webpack config |
| `.env` | Environment variabelen (niet in git) |
