# ★ Bobbetjes — Conventies

> Code-, design- en naamgevingsconventies voor het Bobbetjes project.

---

## Taalconventies

| Context | Taal |
|---------|------|
| Game UI tekst | **Nederlands** |
| Code & variabelen | **Engels** |
| Commit messages | **Engels** |
| Documentatie | **Nederlands** (tenzij technisch) |
| API foutmeldingen (user-facing) | **Nederlands** |
| Database enum values | **Engels** (snake_case) |

---

## Visueel Ontwerp

### Kleurenpalet

| Kleur | Hex | CSS Variabele | Gebruik |
|-------|-----|---------------|---------|
| Bobbetjes Paars | `#7C3AED` | `--color-paars` | Primaire merkkleur, headers, knoppen |
| Bobbetjes Roze | `#FF6B9D` | `--color-roze` | Accent, bobbetje-details |
| Ster Goud | `#FFD700` | `--color-geel` | Sterren, achievements |
| Succes Groen | `#00D4AA` | `--color-groen` | Voltooide taken, positieve acties |
| Oceaan Teal | `#4ECDC4` | `--color-blauw` | UI-elementen |
| Energie Oranje | `#FF8C42` | `--color-oranje` | Waarschuwingen, Design-afdeling |
| Achtergrond | `#FFFCF5` | `--color-wit` | Pagina achtergrond |

### AI Provider Kleuren

| Provider | Hex | Gloed |
|----------|-----|-------|
| Claude (Anthropic) | `#7C3AED` | Paarse gloed |
| ChatGPT (OpenAI) | `#10A37F` | Groene gloed |
| Gemini (Google) | `#4285F4` | Blauwe gloed |
| Lokale LLM | `#F39C12` | Oranje gloed |

### Mood Kleuren

| Mood | Hex | Emoji | Productiviteit |
|------|-----|-------|----------------|
| Blij | `#2ECC71` | 😊 | +20% |
| Gefocust | `#3498DB` | 🤓 | +10% |
| Neutraal | `#95A5A6` | 😐 | Basis |
| Gestrest | `#F39C12` | 😰 | -15% |
| Verward | `#E74C3C` | 😵 | Geblokkeerd |
| Feest | `#9B59B6` | 🎉 | +30% |

### Typografie

| Context | Font | Grootte |
|---------|------|---------|
| Logo & Titels | `Press Start 2P` | 24-48px |
| Game UI | `VT323` | 16-20px |
| Chat Tekst | `Inter` | 14-16px |
| Code Output | `JetBrains Mono` | 13-14px |
| Body Text | `Inter` | 16px |

### Visuele Regels

```
✓ Vlakke kleuren, NOOIT gradients
✓ Pixel art op een 8×8 of 16×16 grid
✓ Sterretjes (★) als decoratief element overal
✓ Afgeronde hoeken op UI-elementen (8px radius)
✓ Dikke, gekleurde randen (2px) op kaarten en panelen
✓ Altijd lichte, crèmekleurige achtergrond (#FFFCF5)

✗ NOOIT donkere thema's — altijd licht & vrolijk
✗ NOOIT realistische afbeeldingen
✗ NOOIT schaduwen
✗ NOOIT serieuze/corporate uitstraling
```

---

## Code Conventies

### Bestandsstructuur

```
app/                 # Next.js App Router pagina's en API routes
  (auth)/            # Auth-gerelateerde pagina's
  (game)/            # Game-gerelateerde pagina's
  api/               # Backend API endpoints
components/
  ui/                # Generieke UI componenten (PixelButton, StarBadge, etc.)
  game/              # Phaser game wrapper
  chat/              # Chat componenten
  kanban/            # Kanban bord componenten
  dashboard/         # Dashboard widgets
  layout/            # Layout componenten (TopBar, BottomBar)
  settings/          # Instellingen (API key setup)
  providers/         # React context providers
game/                # Phaser game engine code
  scenes/            # Phaser scenes (Boot, Kantoor)
  sprites/           # Phaser sprites (Bobbetje, DepartmentRoom)
stores/              # Zustand stores
lib/                 # Utilities, types, business logic
prisma/              # Database schema en migraties
tests/e2e/           # Playwright E2E tests
```

### Naamgeving

| Type | Conventie | Voorbeeld |
|------|-----------|-----------|
| React componenten | PascalCase | `PixelButton.tsx`, `SalesChat.tsx` |
| Phaser classes | PascalCase | `BobbetjeSprite.ts`, `KantoorScene.ts` |
| Zustand stores | camelCase + Store | `gameStore.ts`, `chatStore.ts` |
| API routes | kebab-case dirs | `app/api/llm/proxy/route.ts` |
| Lib utilities | camelCase | `localGameState.ts`, `llmClient.ts` |
| Types/interfaces | PascalCase | `Department`, `Bobbetje`, `MoodType` |
| Enums (DB) | snake_case | `product_owner`, `in_progress` |
| CSS variabelen | kebab-case | `--color-paars`, `--font-title` |

### Componenten

- Alle client componenten beginnen met `'use client';`
- Props interfaces worden inline of in hetzelfde bestand gedefinieerd
- Gedeelde types staan in `lib/types.ts`
- Bobbetjes UI componenten gebruiken Tailwind + CSS variabelen

### API Routes

- Gebruik `NextRequest`/`NextResponse` (App Router)
- Input validatie met Zod schemas
- Foutmeldingen in het Nederlands voor user-facing errors
- Beschermde routes verifiëren JWT via `getUserFromToken()`
- Response format: `{ data }` of `{ error: string }`

### Database

- Prisma 7 met `prisma.config.ts` voor datasource URL
- Client gegenereerd naar `app/generated/prisma/client`
- PrismaClient vereist `@prisma/adapter-pg` driver adapter
- Migraties in `prisma/migrations/`
- Seed data via `prisma/seed.ts`

---

## Docker Conventies

| Onderdeel | Conventie |
|-----------|-----------|
| Compose naam | Afgeleide van directory met underscores: `bobbetjes_nl` |
| Container namen | Domeinnaam met dots: `bobbetjes.nl` |
| Service containers | Met suffix: `bobbetjes.nl-postgres`, `bobbetjes.nl-redis` |
| Installatie | `npm ci --legacy-peer-deps` (next-auth peer conflict) |

---

## Git Conventies

- Commit messages in het **Engels**
- Geen `Co-Authored-By` regel in commit messages
- Gebruik conventioneel commit format (feat, fix, chore, etc.)

---

## Sprite Specificaties

| Eigenschap | Waarde |
|-----------|--------|
| Formaat | 32×48 pixels |
| Walk animatie | 4 frames per richting |
| Idle animatie | 2 frames (gentle bobbing) |
| Werk animatie | 3 frames |
| Mood indicator | Emoji boven het hoofd |
| AI provider gloed | 2px gekleurde outline |
| Level indicator | Sterren onder de naam |

### Afdeling Kleuren & Accessoires

| Afdeling | Kleur | Accessoire |
|----------|-------|------------|
| Sales | `#FF6B9D` Roze | Headset |
| Product Owner | `#4ECDC4` Teal | Klembord |
| Scrum Master | `#9B59B6` Paars | Stopwatch |
| Design | `#FF8C42` Oranje | Palet |
| Developer | `#7C3AED` Paars | Bril |
| QA / Tester | `#00D4AA` Groen | Vergrootglas |
| DevOps | `#2C3E50` Donker | Serverrack |
| Marketing | `#E74C3C` Rood | Megafoon |
| HR | `#F39C12` Goud | Dossiermap |
| Legal | `#34495E` Donkergrijs | Wetstekst |
| Finance | `#F39C12` Goud | Calculator |
| Support | `#3498DB` Blauw | Koptelefoon |
| Data/Analytics | `#1ABC9C` Turquoise | Grafiek |
| Projectmanager | `#8E44AD` Dieppaars | Planning |
| R&D | `#16A085` Zeegroen | Microscoop |
