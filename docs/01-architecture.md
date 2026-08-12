# ★ Bobbetjes — Architectuur

> Technische architectuur van het Bobbetjes platform.

---

## Overzicht

Bobbetjes is een full-stack Next.js applicatie met een Phaser 3 game engine die draait in de browser. De architectuur is **browser-first**: het spel werkt volledig zonder backend voor gastgebruikers.

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER (Client)                      │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
│  │ Next.js  │  │  Phaser  │  │  Zustand Stores      │  │
│  │ React UI │◄─┤  Game    │  │  (gameStore,         │  │
│  │          │  │  Engine   │  │   projectStore,      │  │
│  │          │  │          │  │   chatStore)          │  │
│  └────┬─────┘  └────┬─────┘  └──────────┬───────────┘  │
│       │              │                    │              │
│       │     GameManager (Event Bus)       │              │
│       │         React ↔ Phaser            │              │
│       │                                   │              │
│  ┌────▼───────────────────────────────────▼───────────┐  │
│  │              localStorage                          │  │
│  │  - Game state (gast-modus)                        │  │
│  │  - API keys (altijd browser-side)                 │  │
│  │  - Auth token (ingelogde modus)                   │  │
│  └────────────────────┬──────────────────────────────┘  │
└───────────────────────┼──────────────────────────────────┘
                        │
                        │ Alleen nodig voor:
                        │ - LLM proxy (CORS)
                        │ - Ingelogde persistentie
                        ▼
┌─────────────────────────────────────────────────────────┐
│                    SERVER (Optional)                     │
│                                                          │
│  ┌──────────────┐  ┌────────────┐  ┌────────────────┐  │
│  │  Next.js API │  │ PostgreSQL │  │     Redis      │  │
│  │  Routes      │  │  (Prisma)  │  │  (Cache/Queue) │  │
│  │              │  │            │  │                │  │
│  │ /api/llm/*   │  │ Users      │  │ Sessions       │  │
│  │ /api/auth/*  │  │ Companies  │  │ Game state     │  │
│  │ /api/game/*  │  │ Depts      │  │ Rate limits    │  │
│  │ /api/chat/*  │  │ Bobbetjes  │  │                │  │
│  │ /api/finance │  │ Projects   │  │                │  │
│  └──────────────┘  └────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Laag | Technologie | Versie |
|------|-------------|--------|
| Framework | Next.js (App Router) | 16.x |
| Game Engine | Phaser | 3.80.1 |
| Taal | TypeScript | 5.x |
| State Management | Zustand | 5.x |
| Server State | React Query | 5.x |
| Styling | Tailwind CSS | 4.x |
| Database | PostgreSQL (Prisma ORM) | 16 / 7.5 |
| Cache/Queue | Redis (ioredis, BullMQ) | 7.x |
| Auth | JWT (jose) + bcryptjs | — |
| Real-time | Socket.IO | 4.8 |
| Testing | Playwright (E2E), Vitest (unit) | — |
| Containerisatie | Docker Compose | — |

---

## Browser-First Architectuur

### Gast-modus (Prioriteit 1)

Het spel is volledig speelbaar zonder registratie:

```
Gebruiker opent bobbetjes.nl
        ↓
"Speel als Gast" → localStorage wordt geïnitialiseerd
        ↓
Game state in localStorage:
  - bobbetjes_game_state  → bedrijf, afdelingen, projecten
  - bobbetjes_api_keys    → LLM API keys
  - bobbetjes_auth_mode   → 'guest'
        ↓
LLM calls via /api/llm/proxy (CORS proxy)
  → API key vanuit browser, NOOIT opgeslagen op server
```

### Ingelogde modus

Optioneel voor server-side persistentie:

```
Gebruiker logt in → JWT token in localStorage
        ↓
bobbetjes_auth_mode → 'logged_in'
bobbetjes_token     → JWT (7 dagen geldig)
        ↓
Gast-state wordt gesynchroniseerd naar server (syncToServer)
        ↓
Mutaties → API calls + localStorage als cache
```

---

## Phaser ↔ React Brug

Phaser draait client-side only (geen SSR). De communicatie verloopt via een event-driven bridge:

```
React (Zustand)                    Phaser (Game Engine)
     │                                   │
     │  ① State update                   │
     ├──────────────────────────────────►│
     │  GameManager.updateGameState()    │
     │  → game.registry.set()            │
     │  → scene.events.emit()            │
     │                                   │
     │  ② User interactie               │
     │◄──────────────────────────────────┤
     │  GameManager.on('dept:clicked')   │
     │  → Zustand dispatch               │
     │                                   │
```

### Componenten

| Bestand | Rol |
|---------|-----|
| `components/game/GameCanvas.tsx` | React wrapper, dynamische Phaser import (no SSR) |
| `game/GameManager.ts` | Singleton event bus (React ↔ Phaser) |
| `game/config.ts` | Phaser configuratie factory |
| `game/scenes/BootScene.ts` | Laadscherm, texture generatie |
| `game/scenes/KantoorScene.ts` | Hoofd kantoorweergave (1280×720) |
| `game/sprites/BobbetjeSprite.ts` | Bobbetje pixel art (32×48px, programmatisch) |
| `game/sprites/DepartmentRoom.ts` | Afdeling kamer rendering |

### Phaser Configuratie

```typescript
{
  pixelArt: true,        // Verplicht voor 8-bit look
  antialias: false,      // Geen smoothing
  roundPixels: true,     // Pixel-perfecte rendering
  resolution: 1280×720,
  scale: Phaser.Scale.FIT,
  physics: arcade (geen zwaartekracht, top-down)
}
```

---

## LLM Multi-Provider Systeem

### Flow

```
Browser                     Server                      AI Provider
  │                           │                            │
  │ API key uit localStorage  │                            │
  │ ─────────────────────────►│                            │
  │ POST /api/llm/proxy       │                            │
  │ { provider, apiKey,       │ Forward request            │
  │   messages, ... }         │ ───────────────────────────►│
  │                           │                            │
  │                           │◄─────────────── Response   │
  │◄────────── { content }    │                            │
  │                           │                            │
```

### Providers

| Provider | API Endpoint | Standaard Model |
|----------|-------------|-----------------|
| Claude | `api.anthropic.com/v1/messages` | claude-sonnet-4-20250514 |
| OpenAI | `api.openai.com/v1/chat/completions` | gpt-4o-mini |
| Gemini | `generativelanguage.googleapis.com/v1beta` | gemini-2.0-flash |

### Key Opslag

API keys worden **uitsluitend** in de browser opgeslagen (`localStorage`). De proxy route stuurt de key door naar de provider maar slaat deze nooit op.

---

## Database Schema

```
User (1) ──── (N) Company (1) ──── (N) Department (1) ──── (N) Bobbetje
                      │                     │                      │
                      │                     │                      │
                   (N) Project (1) ──── (N) Task ◄────────── (0..1) │
                      │                                            │
                   (N) Message ◄───────────────────────────── (0..1)
                      │
                   (N) ApiUsage
```

### Enums

| Enum | Waarden |
|------|---------|
| DepartmentType | sales, product_owner, scrum_master, design, developer, qa, devops, marketing, hr, legal, finance, support, data_analytics, project_management, rd |
| DepartmentStatus | inactive, activating, active, busy, blocked, celebrating |
| MoodType | happy, focused, neutral, stressed, confused, celebrating |
| ProjectStatus | intake → planning → in_progress → review → deploying → delivered → support → completed / cancelled |
| TaskStatus | backlog → todo → in_progress → review → done |

---

## State Management

### Zustand Stores

| Store | Verantwoordelijkheid |
|-------|---------------------|
| `gameStore` | Bedrijf, afdelingen, bobbetjes, actieve view, auth mode |
| `projectStore` | Projecten, taken, sprints, CRUD operaties |
| `chatStore` | Chatberichten, directeursbeslissingen, actieve chats |

### Persistentie Strategie

```
Gast:       Zustand ←→ localStorage (automatisch bij mutaties)
Ingelogd:   Zustand ←→ API → PostgreSQL (+ localStorage cache)
```

---

## API Routes

### Publiek
| Route | Methode | Beschrijving |
|-------|---------|-------------|
| `/api/llm/proxy` | POST | LLM CORS proxy |
| `/api/auth/register` | POST | Registratie |
| `/api/auth/login` | POST | Inloggen (JWT) |

### Beschermd (JWT vereist)
| Route | Methode | Beschrijving |
|-------|---------|-------------|
| `/api/game/state` | GET | Volledige game state |
| `/api/company` | GET | Bedrijfsgegevens |
| `/api/departments` | GET | Alle afdelingen |
| `/api/departments/[id]/activate` | POST | Afdeling activeren |
| `/api/projects` | GET/POST | Projecten CRUD |
| `/api/projects/[id]` | GET | Project details |
| `/api/projects/[id]/tasks` | GET/POST | Taken CRUD |
| `/api/tasks/[id]` | PATCH | Taak bijwerken |
| `/api/chat/[projectId]/messages` | GET/POST | Chat geschiedenis |
| `/api/finance/overview` | GET | Financieel overzicht |

---

## Beveiliging

| Maatregel | Implementatie |
|-----------|--------------|
| API Keys | Alleen in browser localStorage, nooit op server opgeslagen |
| Auth | JWT (jose, HS256) met 7 dagen geldigheid |
| Wachtwoorden | bcryptjs hash (10 rounds) |
| Input Validatie | Zod schema's op alle API endpoints |
| SQL Injection | Prisma ORM (parameterized queries) |
| CORS | Proxy route voor LLM calls |
| Secrets | Environment variables, nooit in code |
