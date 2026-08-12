![Bobbetjes Logo](assets/logo.svg)

---

# ★ BOBBETJES ★ Compleet Game Design & Technisch Ontwerp

> **Versie:** 2.0 — Uitgebreid Ontwerp
> **Datum:** 13 maart 2026
> **Auteur:** Marciano & Claude AI
> **Website:** bobbetjes.nl
> **Status:** `CONCEPT`

---

## ★ Inhoudsopgave

1. [Visie & Concept](#1--visie--concept)
2. [Brand Guide](#2--brand-guide)
3. [Game Design](#3--game-design)
4. [Functioneel Ontwerp](#4--functioneel-ontwerp)
5. [Schermontwerpen](#5--schermontwerpen)
6. [Afdelingen & AI Agents](#6--afdelingen--ai-agents)
7. [Technische Architectuur](#7--technische-architectuur)
8. [Database Ontwerp](#8--database-ontwerp)
9. [API Specificaties](#9--api-specificaties)
10. [Webhook & Integraties](#10--webhook--integraties)
11. [Authenticatie & Multi-LLM](#11--authenticatie--multi-llm)
12. [Teststrategie](#12--teststrategie)
13. [Performance & Schaalbaarheid](#13--performance--schaalbaarheid)
14. [Beveiliging & Privacy](#14--beveiliging--privacy)
15. [Monetisatie](#15--monetisatie)
16. [Roadmap & Planning](#16--roadmap--planning)
17. [Bijlagen](#17--bijlagen)

---

## 1. ★ Visie & Concept

### 1.1 Wat is Bobbetjes?

**Bobbetjes** is een 8-bit top-down director simulation game waarin jij de directeur bent van een virtueel AI-bedrijf. Je kantoor wordt bevolkt door **bobbetjes** — vrolijke vrouwelijke 8-bit pixel art characters die elk een AI-agent zijn.

Het bijzondere: dit is geen gewoon spel. De bobbetjes produceren **echt werk**. Code, designs, documenten, marketingmateriaal — alles wat een echt softwarebedrijf zou opleveren.

### 1.2 De Kernervaring

```
★ De bezoeker is de DIRECTEUR
★ Bobbetjes zijn AI-gestuurde MEDEWERKERS
★ Het kantoor GROEIT dynamisch met elk project
★ De output is ECHT — downloadbare code, designs, documenten
★ Het voelt als een GAME maar produceert echte WAARDE
```

### 1.3 Unique Selling Points

| USP | Beschrijving |
|-----|-------------|
| ★ AI-as-Gameplay | Elke bobbetje is een echte AI-agent die taken uitvoert |
| ★ Dynamisch Kantoor | Afdelingen verschijnen alleen wanneer ze nodig zijn |
| ★ Directeursrol | De speler neemt echte beslissingen die het resultaat beïnvloeden |
| ★ Multi-LLM | Kies je favoriete AI-provider: Claude, ChatGPT, Gemini of lokaal |
| ★ Open Platform | Verbind met externe tools via API's en webhooks |
| ★ Echte Output | Download code, designs en documenten als echte bestanden |
| ★ 8-Bit Charme | Retro visuele stijl maakt complex AI-werk toegankelijk en leuk |

### 1.4 Doelgroep

| Segment | Beschrijving | Primaire Behoefte |
|---------|-------------|-------------------|
| Ondernemers | Willen snel een MVP bouwen | Snelheid & lage kosten |
| Freelancers | Hebben een "virtueel team" nodig | Schaalbare werkkracht |
| Tech-enthousiasten | Willen experimenteren met AI-agents | Nieuwsgierigheid & innovatie |
| Developers | Willen AI-augmented development | Productiviteit |
| Gamers | Willen een unieke sim-ervaring | Entertainment |

---

## 2. ★ Brand Guide

### 2.1 Logo

![Bobbetjes Logo](assets/logo.svg)

**Logo-regels:**
- Altijd in monospace font (bijv. `Press Start 2P` of `VT323`)
- Sterretjes (★) als decoratieve elementen rondom het logo
- Pixel art bobbetje-icoon links van de tekst
- Nooit gradients gebruiken — alleen vlakke kleuren
- Minimale ruimte rondom het logo: 16px aan alle kanten

### 2.2 Kleurenpalet

![Kleurenpalet](assets/kleurenpalet.svg)

#### Primaire Kleuren

| Kleur | Hex | Gebruik |
|-------|-----|---------|
| ★ Bobbetjes Paars | `#7C3AED` | Primaire merkkleur, headers, knoppen |
| ★ Bobbetjes Roze | `#FF6B9D` | Secundair, accenten, bobbetje-details |
| ★ Ster Goud | `#FFD700` | Sterretjes, achievements, highlights |
| ★ Succes Groen | `#00D4AA` | Positieve acties, voltooide taken |
| ★ Oceaan Teal | `#4ECDC4` | UI-elementen, secundaire knoppen |
| ★ Energie Oranje | `#FF8C42` | Waarschuwingen, Design-afdeling |

#### AI Provider Kleuren

| Provider | Hex | Gebruik |
|----------|-----|---------|
| Claude (Anthropic) | `#7C3AED` | Paarse gloed rond bobbetjes |
| ChatGPT (OpenAI) | `#10A37F` | Groene gloed rond bobbetjes |
| Gemini (Google) | `#4285F4` | Blauwe gloed rond bobbetjes |
| Lokale LLM | `#F39C12` | Oranje gloed rond bobbetjes |

#### Mood Kleuren

| Mood | Hex | Emoji | Effect |
|------|-----|-------|--------|
| Blij | `#2ECC71` | 😊 | +20% productiviteit |
| Gefocust | `#3498DB` | 🤓 | +10% kwaliteit |
| Neutraal | `#95A5A6` | 😐 | Basis stats |
| Gestrest | `#F39C12` | 😰 | -15% snelheid |
| Verward | `#E74C3C` | 😵 | Geblokkeerd — directeur moet ingrijpen |
| Feest | `#9B59B6` | 🎉 | Na voltooiing van een taak |

### 2.3 Typografie

| Context | Font | Fallback | Grootte |
|---------|------|----------|---------|
| Logo & Titels | `Press Start 2P` | `VT323`, monospace | 24-48px |
| Game UI | `VT323` | monospace | 16-20px |
| Chat Tekst | `Inter` | sans-serif | 14-16px |
| Code Output | `JetBrains Mono` | `Fira Code`, monospace | 13-14px |
| Body Text (web) | `Inter` | system-ui, sans-serif | 16px |

### 2.4 Visuele Stijl

```
★ REGELS VOOR VISUEEL ONTWERP:
─────────────────────────────────────
✓ Vlakke kleuren, NOOIT gradients
✓ Pixel art op een 8x8 of 16x16 grid
✓ Sterretjes (★) als decoratief element overal
✓ Afgeronde hoeken op UI-elementen (8px radius)
✓ Vrolijke, warme kleuren
✓ Geen schaduwen — plat ontwerp
✓ Altijd een lichte, crèmekleurige achtergrond (#FFFCF5)
✓ Dikke, gekleurde randen (2px) op kaarten en panelen
✗ NOOIT donkere thema's (altijd licht & vrolijk)
✗ NOOIT realistische afbeeldingen
✗ NOOIT serieuze/corporate uitstraling
```

### 2.5 Bobbetje Sprite Design

![Bobbetje Sprites](assets/bobbetje-sprites.svg)

**Sprite Specificaties:**
- Formaat: 32x48 pixels (basis sprite)
- Animatieframes: 4 per richting (lopen), 2 (idle), 3 (werken)
- Elke bobbetje heeft unieke attributen: haarkleur, kledingkleur, accessoire
- AI-provider gloed: subtiele 2px gekleurde outline
- Mood-indicator: emoji boven het hoofd (altijd zichtbaar)

**Sprite Variaties per Afdeling:**

| Afdeling | Kledingkleur | Accessoire | Werkanimatie |
|----------|-------------|------------|-------------|
| Sales | `#FF6B9D` Roze | Headset | Praten/gebaren |
| Product Owner | `#4ECDC4` Teal | Klembord | Schrijven |
| Scrum Master | `#9B59B6` Paars | Stopwatch | Wijzen naar bord |
| Design | `#FF8C42` Oranje | Palet | Tekenen |
| Developer | `#7C3AED` Paars | Bril | Typen op laptop |
| QA / Tester | `#00D4AA` Groen | Vergrootglas | Zoeken/turen |
| DevOps | `#2C3E50` Donker | Serverrack | Kabels aansluiten |
| Marketing | `#E74C3C` Rood | Megafoon | Presenteren |
| HR | `#F39C12` Goud | Dossiermap | Gesprek voeren |
| Legal | `#34495E` Donkergrijs | Wetstekst | Lezen |
| Finance | `#F39C12` Goud | Calculator | Rekenen |
| Support | `#3498DB` Blauw | Koptelefoon | Luisteren |
| Data/Analytics | `#1ABC9C` Turquoise | Grafiek | Analyseren |
| Projectmanager | `#8E44AD` Dieppaars | Planning | Coördineren |
| R&D | `#16A085` Zeegroen | Microscoop | Experimenteren |

---

## 3. ★ Game Design

### 3.1 Core Gameplay Loop

```
   ★ ─────────────────────────────────────────── ★
   │                                               │
   │  KLANT KOMT BINNEN                            │
   │       ↓                                       │
   │  SALES INTAKE (chatbot)                       │
   │       ↓                                       │
   │  AI ANALYSEERT → welke afdelingen nodig?      │
   │       ↓                                       │
   │  AFDELINGEN VERSCHIJNEN op de kaart           │
   │       ↓                                       │
   │  BOBBETJES GAAN AAN HET WERK                 │
   │       ↓                                       │
   │  DIRECTEUR NEEMT BESLISSINGEN (bij blokkades) │
   │       ↓                                       │
   │  PROJECT WORDT OPGELEVERD                     │
   │       ↓                                       │
   │  KLANT GEEFT REVIEW → reputatie stijgt        │
   │       ↓                                       │
   │  KANTOOR GROEIT → meer mogelijkheden          │
   │       ↓                                       │
   │  ★ HERHAAL ★                                  │
   │                                               │
   ★ ─────────────────────────────────────────── ★
```

### 3.2 Project Flow

![Project Flow](assets/gameflow.svg)

### 3.3 Directeursmechanisme

De directeur (speler) is altijd passief aanwezig maar wordt actief betrokken wanneer:

**Trigger → Actie:**

| Trigger | Popup Type | Voorbeeld | Keuzes |
|---------|-----------|-----------|--------|
| Afdeling geblokkeerd | Beslissings Chat | "Developers weten niet welk framework te gebruiken" | React / Vue / Svelte / Laat ze kiezen |
| Budget bijna op | Finance Alert | "Budget is 80% verbruikt, nog 3 taken open" | Meer budget / Bezuinigen / Prioriteren |
| Kwaliteitsprobleem | QA Rapport | "12 bugs gevonden in de checkout module" | Fixen / Accepteren / Extra tester |
| Scope change | PO Melding | "Klant wil extra feature: dark mode" | Toevoegen / Afwijzen / Volgende sprint |
| Team conflict | HR Melding | "Designer en Developer zijn het oneens over UI" | Vergadering / Designer beslist / Developer beslist |
| Server probleem | DevOps Alert | "Deployment mislukt: database timeout" | Rollback / Retry / Onderzoeken |
| Nieuw talent nodig | HR Voorstel | "Project heeft een extra developer nodig" | Aannemen / Outsourcen / Nee |
| Mijlpaal bereikt | Viering! | "Sprint 3 succesvol afgerond! ★" | Bonus / Doorgaan / Teamuitje |

### 3.4 Gamification Systemen

#### ★ Experience & Leveling

```
BOBBETJE LEVEL SYSTEEM:
═══════════════════════
Level 1: Junior    (0-100 XP)     → Basis sprite
Level 2: Medior    (100-500 XP)   → Betere kleding
Level 3: Senior    (500-2000 XP)  → Accessoire upgrade
Level 4: Lead      (2000-5000 XP) → Gloed effect
Level 5: Expert    (5000+ XP)     → Kroon + sparkles ★

XP wordt verdiend door:
  ★ Taak afronden: 10-50 XP (afhankelijk van complexiteit)
  ★ Bug-vrije oplevering: +25 XP bonus
  ★ Klant 5 sterren: +100 XP voor hele team
  ★ Helpen van andere afdeling: +15 XP
```

#### ★ Achievements

| Achievement | Voorwaarde | Beloning |
|-------------|-----------|----------|
| ★ Eerste Stappen | Eerste project starten | Gouden ster badge |
| ★ Klantenfluitser | 5 klanten 5 sterren | Wachtkamer upgrade |
| ★ Bug Hunter | 100 bugs gevonden door QA | QA bobbetje level up |
| ★ Zero Defects | Sprint zonder bugs | Team happiness +20% |
| ★ Snelle Levering | Project voor deadline af | Speed bonus |
| ★ Groot Bedrijf | 10 afdelingen actief | Nieuw gebouwvleugel |
| ★ Miljoenenbedrijf | €1M omzet bereikt | Gouden kantoor thema |
| ★ 24/7 Support | 50 support tickets opgelost | Support upgrade |
| ★ Automatiseerder | 10 webhook integraties | API marketplace korting |
| ★ Multi-talent | Alle afdelingen ontgrendeld | Regenboog ster ★ |
| ★ Director of the Year | Alle achievements behaald | Speciale animatie |

#### ★ Kantoorupgrades

```
KANTOOR LEVEL 1: Startershut
├── 1 verdieping
├── Max 2 afdelingen
├── Basic meubels (pixel stoelen & tafels)
└── 1 koffieautomaat

KANTOOR LEVEL 2: Klein Kantoor
├── 2 verdiepingen
├── Max 5 afdelingen
├── Betere meubels + planten
├── Vergaderruimte
└── 2 koffieautomaten ★

KANTOOR LEVEL 3: Bedrijfspand
├── 3 verdiepingen
├── Max 10 afdelingen
├── Luxe meubels + kunst aan muur
├── Kantine met bobbetjes die lunchen
├── Dakterras
└── Espressomachine ★★

KANTOOR LEVEL 4: Hoofdkantoor
├── 5 verdiepingen + kelder (serverruimte)
├── Alle afdelingen
├── Lobby met receptie
├── Gym voor bobbetjes
├── Innovatielab
└── Barista bobbetje ★★★

KANTOOR LEVEL 5: Campus ★
├── Meerdere gebouwen
├── Tuin met fontein
├── Parkeerplaats met fietsenstalling
├── Alles in goud thema
└── Vuurwerk animatie bij oplevering ★★★★★
```

### 3.5 Random Events

Het spel houdt dynamiek door onverwachte gebeurtenissen:

| Event | Kans | Impact | Directeursactie |
|-------|------|--------|-----------------|
| ★ Serveruitval | 5%/dag | DevOps geblokkeerd | Prioriteit instellen |
| ★ Zieke bobbetje | 8%/dag | -1 medewerker tijdelijk | Vervanger regelen via HR |
| ★ Klant wijzigt scope | 15%/project | Extra taken | Accepteren of afwijzen |
| ★ Beveiligingslek | 3%/project | Legal + DevOps nodig | Incident response starten |
| ★ Investeerder bezoek | 2%/week | Alles moet netjes | Kantoor opschonen event |
| ★ Teamuitje | Na 5 projecten | +30% happiness | Locatie kiezen |
| ★ Nieuwe technologie | 10%/week | R&D voorstel | Adopteren of negeren |
| ★ Klant review | Na oplevering | Reputatie effect | Feedback verwerken |
| ★ Energiecrisis | 1%/dag | Alle kosten +10% | Verduurzamen investering |
| ★ Talent scout | 5%/week | Top bobbetje gevonden | Aannemen of laten gaan |

---

## 4. ★ Functioneel Ontwerp

### 4.1 User Flows

#### Flow 1: Nieuwe Gebruiker (Onboarding)

```
[Landing Page bobbetjes.nl]
        ↓
[Registratie]──→ Email / Google / GitHub
        ↓
[API Key Setup]──→ Claude / OpenAI / Gemini / Lokaal / Later
        ↓
[Tutorial Start]
  ├── "Welkom, directeur! ★"
  ├── Camera pant naar klein kantoorgebouw
  ├── Sales afdeling met 2 bobbetjes zichtbaar
  ├── Chatbot popup: "Je eerste klant staat te wachten!"
  └── Guided intake voor eerste project
        ↓
[Eerste Project Loop]
  ├── Sales chatbot stelt vragen
  ├── Afdelingen verschijnen met animatie
  ├── Bobbetjes gaan aan het werk
  ├── Directeur krijgt eerste beslissingsmoment
  └── Project wordt opgeleverd → Achievement! ★
        ↓
[Vrij Spelen]
```

#### Flow 2: Project Intake (Sales)

```
[Klant verschijnt in wachtkamer]
        ↓
[Sales bobbetje loopt naar klant]──→ chatbubbel animatie
        ↓
[Chatbot Popup verschijnt]
  │
  ├── Vraag 1: "Hallo! ★ Wat wil je laten bouwen?"
  │   └── [Vrije tekst input]
  │
  ├── Vraag 2: "Kun je wat meer vertellen over [aspect]?"
  │   └── AI stelt gerichte vervolgvragen
  │
  ├── Vraag 3-N: Doorvragen tot requirements helder zijn
  │   ├── "Wie is de doelgroep?"
  │   ├── "Welke functionaliteiten zijn essentieel?"
  │   ├── "Heb je een voorkeur voor technologie?"
  │   ├── "Wat is je budget/tijdlijn?"
  │   └── "Heb je voorbeelden van wat je zoekt?"
  │
  └── Samenvatting: "Dit ga ik voor je bouwen: [overzicht]"
      ├── [Akkoord] → Project start
      └── [Aanpassen] → Terug naar vragen
        ↓
[Orchestrator Agent analyseert]
  ├── Bepaalt benodigde afdelingen
  ├── Schat complexiteit en kosten
  └── Maakt projectplan
        ↓
[Afdelingen verschijnen op kaart]──→ bouwanimatie ★
```

#### Flow 3: Directeursbeslissing

```
[Afdeling loopt vast]
        ↓
[Urgentie indicator verschijnt]──→ rood uitroepteken + geluid
        ↓
[Directeur klikt op afdeling]
        ↓
[Beslissings Chat Popup]
  │
  ├── Context: "De developers kunnen niet verder omdat..."
  ├── Opties:
  │   ├── Optie A: [beschrijving + impact]
  │   ├── Optie B: [beschrijving + impact]
  │   ├── Optie C: [beschrijving + impact]
  │   └── Vrije input: "Ik wil iets anders..."
  │
  └── [Directeur kiest]
        ↓
[AI verwerkt beslissing]
  ├── Bobbetjes reageren visueel (blij/teleurgesteld)
  ├── Werk gaat verder
  └── Impact wordt berekend (kosten/tijd/kwaliteit)
```

#### Flow 4: Project Oplevering

```
[Alle taken op "Klaar" in Kanban]
        ↓
[QA geeft goedkeuring]──→ groene vinkjes animatie ★
        ↓
[DevOps start deployment]
  ├── Server animatie (lampjes knipperen)
  ├── Progress bar verschijnt
  └── "Live!" melding met confetti ★★★
        ↓
[Opleverings Popup]
  ├── Samenvatting van het project
  ├── Download links voor deliverables
  ├── Kosten overzicht (Finance)
  └── Review verzoek aan klant
        ↓
[Klant Review]
  ├── 1-5 sterren rating
  ├── Feedback tekst
  └── Impact op bedrijfsreputatie
        ↓
[Support afdeling activeert]──→ nazorg fase
        ↓
[Achievement check]──→ eventueel unlock ★
```

### 4.2 Schermbeschrijvingen

#### Scherm 1: Hoofdscherm (Kantoor Overzicht)

```
┌─────────────────────────────────────────────────────────────────┐
│ ★ BOBBETJES          €12.450 budget    ⭐ Rep: 4.2    🏢 Lvl 3 │
│─────────────────────────────────────────────────────────────────│
│                                                                 │
│                    ┌──────────────────┐                         │
│                    │   SALES    ★     │  ← afdeling met         │
│                    │ 😊👩 😊👩 💬    │    bobbetjes erin        │
│                    └──────────────────┘                         │
│        ┌──────────────────┐    ┌──────────────────┐             │
│        │   DEVELOPERS     │    │   DESIGN / UX    │             │
│        │ 🤓👩 🤓👩 💻   │    │ 😊👩 🎨         │             │
│        └──────────────────┘    └──────────────────┘             │
│        ┌──────────────────┐    ┌──────────────────┐             │
│        │   QA / TESTERS   │    │   DEVOPS         │             │
│        │ 😊👩 🔍         │    │ 😰👩 🖥️        │ ← gestrest! │
│        └──────────────────┘    └──────────────────┘             │
│                                                    ❗ HELP!      │
│ ┌─ WACHTKAMER ──┐                                              │
│ │ 👤 👤 👤      │  ← 3 klanten wachten                        │
│ └───────────────┘                                              │
│                                                                 │
│─────────────────────────────────────────────────────────────────│
│ [📋 Kanban] [💰 Finance] [📊 Dashboard] [⚙️ Settings] [💬 Chat]│
└─────────────────────────────────────────────────────────────────┘
```

#### Scherm 2: Kanban Bord

```
┌─────────────────────────────────────────────────────────────────┐
│ ★ Project: Webshop Redesign              Sprint 3 van 5        │
│─────────────────────────────────────────────────────────────────│
│                                                                 │
│  BACKLOG         TE DOEN         BEZIG          REVIEW    KLAAR │
│  ─────────      ─────────      ─────────      ────────  ─────  │
│  ┌────────┐    ┌────────┐    ┌────────┐    ┌────────┐  ┌────┐  │
│  │Homepage│    │Product │    │Shopping│    │Checkout│  │Login│  │
│  │redesign│    │pagina  │    │cart    │    │flow   │  │  ✓  │  │
│  │        │    │ 👩 Dev │    │ 👩 Dev │    │ 👩 QA │  │ ★★ │  │
│  │ 3 pts  │    │ 5 pts  │    │ 8 pts  │    │ 5 pts │  │3pts│  │
│  └────────┘    └────────┘    └────────┘    └────────┘  └────┘  │
│  ┌────────┐    ┌────────┐    ┌────────┐               ┌────┐  │
│  │Zoek-   │    │SEO     │    │API     │               │Auth │  │
│  │functie │    │meta    │    │integ.  │               │  ✓  │  │
│  │        │    │ 👩 Mkt │    │ 👩 Dev │               │ ★★ │  │
│  │ 5 pts  │    │ 2 pts  │    │ 8 pts  │               │5pts│  │
│  └────────┘    └────────┘    └────────┘               └────┘  │
│                                                                 │
│─────────────────────────────────────────────────────────────────│
│  Voortgang: ████████████░░░░░  68%     Deadline: 5 dagen       │
└─────────────────────────────────────────────────────────────────┘
```

#### Scherm 3: Finance Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│ ★ FINANCE DASHBOARD                              💰 Periode: Q1 │
│─────────────────────────────────────────────────────────────────│
│                                                                 │
│  BUDGET OVERZICHT              KOSTEN PER AFDELING              │
│  ────────────────              ────────────────────              │
│  Totaal budget:  €25.000       Sales      ████░░  €1.200        │
│  Besteed:        €12.450       Dev        ████████  €5.800      │
│  Resterend:      €12.550       Design     ███░░░  €1.100        │
│  Burn rate:      €890/dag      QA         ██░░░░  €800          │
│                                DevOps     ██░░░░  €750          │
│  ★ Status: GEZOND              Marketing  █░░░░░  €400          │
│                                Overig     ██░░░░  €2.400        │
│                                                                 │
│  API KOSTEN (real-time)        PROJECTEN                        │
│  ──────────────────            ──────────                       │
│  Claude API:   €8.200          Webshop:    €8.500 / €15.000     │
│  OpenAI API:   €2.100          Dashboard:  €3.950 / €10.000     │
│  Gemini API:   €950                                             │
│  Totaal calls: 45.230          Winstmarge: 42% ★                │
│                                                                 │
│  [📊 Gedetailleerd rapport]  [📄 Factuur maken]  [⚙️ Budget]   │
└─────────────────────────────────────────────────────────────────┘
```

#### Scherm 4: Chat Interface

```
┌─────────────────────────────────────────────────────────────────┐
│ ★ Sales Chat — Nieuw Project            [─] [□] [✕]            │
│─────────────────────────────────────────────────────────────────│
│                                                                 │
│  👩 Sales Bobbetje (Lisa)                          14:32        │
│  ┌────────────────────────────────────────────┐                 │
│  │ Hallo! ★ Welkom bij Bobbetjes!             │                 │
│  │ Ik ben Lisa van de Sales-afdeling.         │                 │
│  │ Wat wil je vandaag laten bouwen?           │                 │
│  └────────────────────────────────────────────┘                 │
│                                                                 │
│                              ┌──────────────────────────────┐   │
│                              │ Ik wil een webshop voor      │   │
│                              │ ambachtelijke kazen.         │   │
│                              └──────────────────────────────┘   │
│                                           👤 Directeur  14:33   │
│                                                                 │
│  👩 Lisa                                               14:33    │
│  ┌────────────────────────────────────────────┐                 │
│  │ Wat leuk! Een kazen-webshop! 🧀 ★         │                 │
│  │                                            │                 │
│  │ Laat me een paar vragen stellen:           │                 │
│  │ 1. Hoeveel producten wil je aanbieden?     │                 │
│  │ 2. Moet er online betaald kunnen worden?   │                 │
│  │ 3. Heb je al een huisstijl of logo?        │                 │
│  └────────────────────────────────────────────┘                 │
│                                                                 │
│ ┌───────────────────────────────────────────────────┐  [Stuur]  │
│ │ Type je antwoord hier...                          │           │
│ └───────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 Kantoor Layout

![Kantoor Overzicht](assets/kantoor.svg)

---

## 5. ★ Schermontwerpen

### 5.1 Responsive Breakpoints

| Breakpoint | Breedte | Layout |
|-----------|---------|--------|
| Desktop XL | ≥1440px | Volledig kantoor + zijpanelen |
| Desktop | ≥1024px | Kantoor + opvouwbare panelen |
| Tablet | ≥768px | Kantoor met overlay-panelen |
| Mobiel | <768px | Gesimplificeerd overzicht + tab navigatie |

### 5.2 UI Componenten

#### Chat Popup Component

```
Props:
  - type: 'sales' | 'decision' | 'finance' | 'department' | 'director'
  - bobbetje: BobbetjeProfile  (naam, avatar, afdeling)
  - messages: Message[]
  - options?: DecisionOption[]  (voor beslissingsmomenten)
  - minimizable: boolean
  - position: 'bottom-right' | 'center' | 'attached-to-dept'

Gedrag:
  - Verschijnt met bounce-animatie
  - Maximaal 3 chatpopups tegelijk zichtbaar
  - Oudste popup verplaatst naar notificatiebalk
  - Sterretjes sparkle-effect bij positieve berichten
```

#### Afdeling Card Component

```
Props:
  - department: Department
  - bobbetjes: Bobbetje[]
  - status: 'idle' | 'working' | 'blocked' | 'celebrating'
  - activeProject?: Project
  - urgency: 0-3 (0=normaal, 3=kritiek)

Visueel:
  - 8-bit kantoorruimte met bureaus en bobbetjes
  - Gekleurde rand op basis van afdelingskleur
  - Pulserende rode gloed bij urgency > 1
  - Sterretjes bij celebrating status
  - Chatbubbels bij werkende bobbetjes
```

#### Kanban Bord Component

```
Props:
  - project: Project
  - tasks: Task[]
  - sprint: SprintInfo
  - view: 'board' | 'list' | 'timeline'

Kolommen:
  - Backlog (grijs)
  - Te Doen (blauw)
  - Bezig (oranje)
  - Review (paars)
  - Klaar (groen) ★

Drag & Drop:
  - Directeur kan taken handmatig verplaatsen
  - Bobbetje toewijzing per task card
  - Story points zichtbaar
  - Priority labels (P1-P4)
```

---

## 6. ★ Afdelingen & AI Agents

### 6.1 Agent Architectuur per Afdeling

Elke afdeling heeft een AI-agent met een specifieke configuratie:

```
AGENT STRUCTUUR:
═══════════════════════════════════════
┌─────────────────────────────────────┐
│           ORCHESTRATOR              │
│  ★ Bepaalt welke agents nodig zijn  │
│  ★ Routeert berichten              │
│  ★ Bewaakt het totaalplaatje       │
│  ★ Rapporteert aan de directeur    │
└──────────────┬──────────────────────┘
               │
    ┌──────────┼──────────┐
    │          │          │
┌───▼──┐  ┌───▼──┐  ┌───▼──┐
│Sales │  │ Dev  │  │ QA   │  ... etc.
│Agent │  │Agent │  │Agent │
└──────┘  └──────┘  └──────┘
```

### 6.2 Agent Specificaties

#### ★ Sales Agent

```yaml
naam: Sales Agent
system_prompt: |
  Je bent een vriendelijke sales medewerker van Bobbetjes.
  Je spreekt Nederlands. Je gebruikt ★ sterretjes voor enthousiasme.
  Je taak is om de klantwens helder te krijgen door gerichte vragen te stellen.

  REGELS:
  - Stel maximaal 3 vragen per bericht
  - Vat regelmatig samen wat je al weet
  - Vraag door op vage antwoorden
  - Sluit af met een duidelijke samenvatting
  - Geef een schatting van complexiteit (S/M/L/XL)

tools:
  - generate_project_brief
  - estimate_complexity
  - check_similar_projects

output_format:
  project_brief:
    naam: string
    beschrijving: string
    requirements: string[]
    doelgroep: string
    technologie_voorkeur: string | null
    budget_indicatie: S | M | L | XL
    geschatte_afdelingen: string[]
```

#### ★ Product Owner Agent

```yaml
naam: Product Owner Agent
system_prompt: |
  Je bent een ervaren Product Owner.
  Je vertaalt de project brief naar concrete user stories.

  FORMAT per user story:
  - Als [gebruiker] wil ik [actie] zodat [waarde]
  - Acceptatiecriteria (minimaal 3 per story)
  - Story points schatting (Fibonacci: 1,2,3,5,8,13)
  - Prioriteit (Must/Should/Could/Won't)

tools:
  - create_user_stories
  - create_product_backlog
  - estimate_story_points
  - prioritize_backlog (MoSCoW)

output_format:
  backlog:
    epics: Epic[]
    user_stories: UserStory[]
    total_story_points: number
    estimated_sprints: number
```

#### ★ Developer Agent

```yaml
naam: Developer Agent
system_prompt: |
  Je bent een senior full-stack developer.
  Je schrijft schone, goed gedocumenteerde code.

  REGELS:
  - Volg de gekozen technologie stack
  - Schrijf unit tests voor elke functie
  - Gebruik TypeScript waar mogelijk
  - Documenteer met JSDoc/docstrings
  - Commit messages in conventioneel formaat

  BIJ BLOKKADE:
  - Formuleer het probleem duidelijk
  - Geef 2-3 mogelijke oplossingen
  - Vraag de directeur om een beslissing

tools:
  - write_code
  - run_tests
  - create_pull_request
  - review_code
  - search_documentation
  - install_dependencies

output_format:
  code_output:
    files: File[]
    tests: TestFile[]
    readme: string
    dependencies: string[]
```

#### ★ QA/Test Agent

```yaml
naam: QA Agent
system_prompt: |
  Je bent een gedegen QA engineer.
  Je test alles grondig en rapporteert bugs helder.

  TEST TYPES:
  - Unit tests (per functie)
  - Integratie tests (API endpoints)
  - E2E tests (gebruikersflows)
  - Performance tests (laadtijden)
  - Security tests (OWASP top 10)

  BUG RAPPORT FORMAT:
  - Titel
  - Ernst (Critical/High/Medium/Low)
  - Stappen om te reproduceren
  - Verwacht vs. werkelijk resultaat
  - Screenshot/bewijs

tools:
  - run_test_suite
  - generate_bug_report
  - check_code_coverage
  - performance_audit
  - security_scan
```

#### ★ Finance Agent

```yaml
naam: Finance Agent
system_prompt: |
  Je bent de financieel adviseur van het bedrijf.
  Je rapporteert helder en beknopt over kosten.

  RAPPORTAGE:
  - Real-time API kosten per provider
  - Kosten per afdeling
  - Kosten per project
  - Burn rate (kosten per dag)
  - ROI berekening
  - Budget waarschuwingen bij 50%, 75%, 90%

tools:
  - calculate_costs
  - generate_invoice
  - budget_forecast
  - roi_analysis
  - cost_comparison (AI vs marktprijs)

output_format:
  finance_report:
    total_spent: number
    budget_remaining: number
    cost_breakdown: CostItem[]
    burn_rate: number
    estimated_completion_cost: number
    warnings: string[]
```

### 6.3 Inter-Agent Communicatie

```
MESSAGE BUS PROTOCOL:
═════════════════════
{
  from: "sales_agent",
  to: "orchestrator",
  type: "project_brief_ready",
  priority: "high",
  payload: {
    project_id: "proj_abc123",
    brief: { ... }
  },
  timestamp: "2026-03-13T14:30:00Z"
}

COMMUNICATIE REGELS:
★ Agents communiceren via de Orchestrator (hub-spoke model)
★ Directe communicatie alleen binnen dezelfde afdeling
★ Alle berichten worden gelogd en zichtbaar als chatbubbels
★ Prioriteiten: critical > high > medium > low
★ Bij conflict: directeur wordt gevraagd
```

---

## 7. ★ Technische Architectuur

### 7.1 Architectuur Overzicht

![Technische Architectuur](assets/architectuur.svg)

### 7.2 Frontend Stack

```
FRONTEND TECHNOLOGIE:
═════════════════════
★ Framework:     Next.js 15 (App Router)
★ Game Engine:   Phaser 3.80+ (8-bit rendering)
★ State:         Zustand (game state) + React Query (server state)
★ Styling:       Tailwind CSS 4 + pixel art CSS
★ Real-time:     Socket.IO Client
★ Animatie:      Phaser tweens + Framer Motion (UI)
★ Taal:          TypeScript 5.x (strict mode)
★ Build:         Turbopack
★ Testing:       Vitest + Playwright
```

**Frontend Mapstructuur:**

```
bobbetjes-frontend/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth routes
│   │   ├── login/
│   │   └── register/
│   ├── (game)/                   # Game routes
│   │   ├── kantoor/              # Hoofdscherm
│   │   ├── project/[id]/         # Project details
│   │   └── dashboard/            # Directeurs dashboard
│   ├── api/                      # API routes (BFF)
│   └── layout.tsx
├── components/
│   ├── game/                     # Phaser game componenten
│   │   ├── KantoorScene.ts
│   │   ├── BobbetjeSprite.ts
│   │   ├── AfdelingTile.ts
│   │   └── AnimationManager.ts
│   ├── chat/                     # Chat componenten
│   │   ├── ChatPopup.tsx
│   │   ├── SalesChat.tsx
│   │   ├── DecisionChat.tsx
│   │   └── FinanceChat.tsx
│   ├── kanban/                   # Kanban componenten
│   │   ├── KanbanBoard.tsx
│   │   ├── TaskCard.tsx
│   │   └── SprintHeader.tsx
│   ├── dashboard/                # Dashboard componenten
│   │   ├── BudgetWidget.tsx
│   │   ├── ProjectProgress.tsx
│   │   └── TeamHappiness.tsx
│   └── ui/                       # Generieke UI
│       ├── PixelButton.tsx
│       ├── StarBadge.tsx
│       └── MoodIndicator.tsx
├── game/                         # Phaser game logica
│   ├── scenes/
│   │   ├── BootScene.ts
│   │   ├── KantoorScene.ts
│   │   ├── AfdelingScene.ts
│   │   └── StandupScene.ts
│   ├── sprites/
│   │   ├── bobbetje/
│   │   └── furniture/
│   ├── config.ts
│   └── GameManager.ts
├── stores/                       # Zustand stores
│   ├── gameStore.ts
│   ├── projectStore.ts
│   ├── chatStore.ts
│   └── userStore.ts
├── hooks/                        # Custom React hooks
│   ├── useWebSocket.ts
│   ├── useBobbetje.ts
│   └── useProject.ts
├── lib/                          # Utilities
│   ├── api.ts
│   ├── socket.ts
│   └── constants.ts
├── public/
│   └── sprites/                  # Pixel art assets
│       ├── bobbetjes/
│       ├── kantoor/
│       ├── furniture/
│       └── effects/
├── tailwind.config.ts
├── next.config.ts
└── package.json
```

### 7.3 Backend Stack

```
BACKEND TECHNOLOGIE:
════════════════════
★ Runtime:       Node.js 22 LTS (of Python 3.12 + FastAPI)
★ Framework:     Express.js / Fastify (of FastAPI)
★ AI Orchestr.:  Custom Agent Framework (of LangGraph)
★ Database:      PostgreSQL 16 (via Prisma ORM)
★ Cache:         Redis 7 (session + game state)
★ Vector DB:     Chroma / Pinecone (agent memory)
★ Queue:         BullMQ (background agent tasks)
★ Real-time:     Socket.IO Server
★ Auth:          NextAuth.js v5 + jose (JWT)
★ Validation:    Zod
★ Logging:       Pino
★ Testing:       Vitest + Supertest
```

**Backend Mapstructuur:**

```
bobbetjes-backend/
├── src/
│   ├── agents/                   # AI Agent systeem
│   │   ├── orchestrator.ts       # Hoofd-orchestrator
│   │   ├── base-agent.ts         # Basis agent class
│   │   ├── sales-agent.ts
│   │   ├── developer-agent.ts
│   │   ├── qa-agent.ts
│   │   ├── finance-agent.ts
│   │   ├── po-agent.ts
│   │   ├── scrum-agent.ts
│   │   ├── design-agent.ts
│   │   ├── devops-agent.ts
│   │   ├── marketing-agent.ts
│   │   ├── hr-agent.ts
│   │   ├── legal-agent.ts
│   │   ├── support-agent.ts
│   │   ├── data-agent.ts
│   │   ├── pm-agent.ts
│   │   └── rd-agent.ts
│   ├── llm/                      # LLM Provider abstractie
│   │   ├── llm-router.ts         # Router naar juiste provider
│   │   ├── providers/
│   │   │   ├── claude.ts
│   │   │   ├── openai.ts
│   │   │   ├── gemini.ts
│   │   │   └── local.ts
│   │   ├── prompt-templates/
│   │   └── token-counter.ts
│   ├── game/                     # Game logica
│   │   ├── state-machine.ts
│   │   ├── event-system.ts
│   │   ├── mood-calculator.ts
│   │   ├── xp-calculator.ts
│   │   ├── achievement-engine.ts
│   │   └── random-events.ts
│   ├── api/                      # REST API routes
│   │   ├── auth.ts
│   │   ├── projects.ts
│   │   ├── departments.ts
│   │   ├── bobbetjes.ts
│   │   ├── tasks.ts
│   │   ├── chat.ts
│   │   ├── finance.ts
│   │   └── webhooks.ts
│   ├── ws/                       # WebSocket handlers
│   │   ├── game-events.ts
│   │   ├── chat-stream.ts
│   │   └── agent-updates.ts
│   ├── integrations/             # Externe integraties
│   │   ├── webhook-manager.ts
│   │   ├── github.ts
│   │   ├── stripe.ts
│   │   └── n8n.ts
│   ├── db/                       # Database
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── rate-limit.ts
│   │   └── cost-tracker.ts
│   └── utils/
│       ├── logger.ts
│       └── errors.ts
├── tests/
├── prisma/
└── package.json
```

### 7.4 Phaser Game Engine Details

```typescript
// ★ Phaser Game Configuratie
const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  pixelArt: true,                    // ★ Belangrijk voor 8-bit look!
  roundPixels: true,
  antialias: false,                  // ★ Geen antialiasing voor pixel art
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },            // Top-down, geen zwaartekracht
      debug: false
    }
  },
  scene: [BootScene, KantoorScene, AfdelingScene, StandupScene]
};

// ★ Bobbetje Sprite Class
class BobbetjeSprite extends Phaser.GameObjects.Sprite {
  mood: MoodType;
  department: DepartmentType;
  llmProvider: LLMProvider;
  experience: number;
  name: string;
  isWorking: boolean;

  // AI provider gloed
  glowColor: number;
  glowSprite: Phaser.GameObjects.Graphics;

  // Mood emoji boven hoofd
  moodEmoji: Phaser.GameObjects.Text;

  // Chatbubbel
  chatBubble: Phaser.GameObjects.Container;
}
```

---

## 8. ★ Database Ontwerp

### 8.1 Entity Relationship Diagram

![Database Schema](assets/database-schema.svg)

### 8.2 Tabel Specificaties

#### Tabel: `users`

```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           VARCHAR(255) UNIQUE NOT NULL,
  password_hash   VARCHAR(255),          -- NULL bij OAuth
  display_name    VARCHAR(100) NOT NULL,
  avatar_url      TEXT,

  -- API Keys (versleuteld opgeslagen)
  api_keys        JSONB DEFAULT '{}',
  -- Format: { "claude": "encrypted_key", "openai": "encrypted_key" }

  preferred_llm   VARCHAR(20) DEFAULT 'claude',
  subscription    VARCHAR(20) DEFAULT 'free',

  -- Game stats
  total_projects  INTEGER DEFAULT 0,
  total_revenue   DECIMAL(12,2) DEFAULT 0,
  achievements    JSONB DEFAULT '[]',

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  last_login      TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_subscription ON users(subscription);
```

#### Tabel: `companies`

```sql
CREATE TABLE companies (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            VARCHAR(200) NOT NULL,

  -- Game state
  level           INTEGER DEFAULT 1,
  experience      INTEGER DEFAULT 0,
  budget          DECIMAL(12,2) DEFAULT 10000.00,
  reputation      FLOAT DEFAULT 3.0,

  -- Kantoor layout (pixel posities van afdelingen)
  building_layout JSONB DEFAULT '{}',
  -- Format: { "sales": {x: 100, y: 200, floor: 1}, ... }

  building_level  INTEGER DEFAULT 1,
  upgrades        JSONB DEFAULT '[]',

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_companies_owner ON companies(owner_id);
```

#### Tabel: `departments`

```sql
CREATE TYPE department_type AS ENUM (
  'sales', 'product_owner', 'scrum_master', 'design',
  'developer', 'qa', 'devops', 'marketing', 'hr',
  'legal', 'finance', 'support', 'data_analytics',
  'project_management', 'rd'
);

CREATE TYPE department_status AS ENUM (
  'inactive', 'activating', 'active', 'busy', 'blocked', 'celebrating'
);

CREATE TABLE departments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  type            department_type NOT NULL,
  status          department_status DEFAULT 'inactive',

  -- Positie op de kaart
  position_x      INTEGER DEFAULT 0,
  position_y      INTEGER DEFAULT 0,
  floor           INTEGER DEFAULT 1,

  -- Agent configuratie
  agent_config    JSONB DEFAULT '{}',
  -- Format: { system_prompt: "...", tools: [...], temperature: 0.7 }

  activated_at    TIMESTAMPTZ,

  UNIQUE(company_id, type)
);

CREATE INDEX idx_departments_company ON departments(company_id);
CREATE INDEX idx_departments_status ON departments(status);
```

#### Tabel: `bobbetjes`

```sql
CREATE TYPE mood_type AS ENUM (
  'happy', 'focused', 'neutral', 'stressed', 'confused', 'celebrating'
);

CREATE TABLE bobbetjes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id   UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,

  name            VARCHAR(100) NOT NULL,

  -- Visueel
  sprite_config   JSONB NOT NULL,
  -- Format: { hair_color: "#FF6B9D", clothing_color: "#7C3AED",
  --           accessory: "glasses", hair_style: "long" }

  -- Stats
  mood            mood_type DEFAULT 'neutral',
  experience      INTEGER DEFAULT 0,
  level           INTEGER DEFAULT 1,
  productivity    FLOAT DEFAULT 1.0,    -- Multiplier
  specialization  VARCHAR(100),

  -- AI
  llm_provider    VARCHAR(20) DEFAULT 'claude',
  personality     JSONB DEFAULT '{}',
  -- Format: { traits: ["vrolijk", "precies"], communication_style: "direct" }

  -- History
  tasks_completed INTEGER DEFAULT 0,
  bugs_found      INTEGER DEFAULT 0,    -- Specifiek voor QA

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bobbetjes_department ON bobbetjes(department_id);
CREATE INDEX idx_bobbetjes_mood ON bobbetjes(mood);
```

#### Tabel: `projects`

```sql
CREATE TYPE project_status AS ENUM (
  'intake', 'planning', 'in_progress', 'review',
  'deploying', 'delivered', 'support', 'completed', 'cancelled'
);

CREATE TABLE projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,

  name            VARCHAR(200) NOT NULL,
  description     TEXT,

  -- Requirements (output van Sales)
  requirements    JSONB DEFAULT '{}',
  -- Format: { brief: "...", features: [...], tech_stack: "...", scope: "M" }

  -- Status
  status          project_status DEFAULT 'intake',
  current_sprint  INTEGER DEFAULT 0,
  total_sprints   INTEGER,

  -- Budget
  budget_allocated DECIMAL(12,2),
  budget_spent     DECIMAL(12,2) DEFAULT 0,

  -- Kwaliteit
  client_rating   FLOAT,                -- 1-5 sterren
  bugs_total      INTEGER DEFAULT 0,
  bugs_resolved   INTEGER DEFAULT 0,

  -- Output
  deliverables    JSONB DEFAULT '[]',
  -- Format: [{ type: "code", url: "...", name: "..." }, ...]

  -- Tijdlijn
  started_at      TIMESTAMPTZ,
  deadline        TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,

  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_projects_company ON projects(company_id);
CREATE INDEX idx_projects_status ON projects(status);
```

#### Tabel: `tasks`

```sql
CREATE TYPE task_status AS ENUM (
  'backlog', 'todo', 'in_progress', 'review', 'done'
);

CREATE TABLE tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  bobbetje_id     UUID REFERENCES bobbetjes(id),

  title           VARCHAR(300) NOT NULL,
  description     TEXT,

  -- Kanban
  status          task_status DEFAULT 'backlog',
  sprint          INTEGER,
  story_points    INTEGER,
  priority        INTEGER DEFAULT 2,    -- 1=highest, 4=lowest

  -- User Story format
  user_story      TEXT,
  acceptance_criteria JSONB DEFAULT '[]',

  -- Output van de agent
  output          JSONB DEFAULT '{}',
  -- Format: { files: [...], tests: [...], notes: "..." }

  -- Tracking
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_bobbetje ON tasks(bobbetje_id);
CREATE INDEX idx_tasks_status ON tasks(status);
```

#### Tabel: `messages` (Chat History)

```sql
CREATE TYPE message_role AS ENUM (
  'user', 'assistant', 'system', 'agent'
);

CREATE TABLE messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      UUID REFERENCES projects(id),
  department_id   UUID REFERENCES departments(id),
  bobbetje_id     UUID REFERENCES bobbetjes(id),

  role            message_role NOT NULL,
  content         TEXT NOT NULL,

  -- Metadata
  message_type    VARCHAR(50),          -- 'sales_intake', 'decision', 'report'
  llm_provider    VARCHAR(20),
  tokens_used     INTEGER,
  cost            DECIMAL(10,6),        -- Kosten van deze call

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_messages_project ON messages(project_id);
CREATE INDEX idx_messages_created ON messages(created_at);
```

#### Tabel: `api_usage` (Kosten Tracking)

```sql
CREATE TABLE api_usage (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id),
  project_id      UUID REFERENCES projects(id),
  department_id   UUID REFERENCES departments(id),

  llm_provider    VARCHAR(20) NOT NULL,
  model           VARCHAR(100) NOT NULL,

  tokens_input    INTEGER NOT NULL,
  tokens_output   INTEGER NOT NULL,
  cost            DECIMAL(10,6) NOT NULL,

  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_api_usage_company ON api_usage(company_id);
CREATE INDEX idx_api_usage_project ON api_usage(project_id);
CREATE INDEX idx_api_usage_created ON api_usage(created_at);
```

---

## 9. ★ API Specificaties

### 9.1 REST API Endpoints

**Base URL:** `https://api.bobbetjes.nl/v1`

#### Authenticatie

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| POST | `/auth/register` | Nieuwe gebruiker registreren |
| POST | `/auth/login` | Inloggen (email/password) |
| POST | `/auth/oauth/{provider}` | OAuth login (google/github) |
| POST | `/auth/api-key` | API key configureren |
| POST | `/auth/refresh` | Token vernieuwen |
| DELETE | `/auth/logout` | Uitloggen |

#### Bedrijf

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/company` | Bedrijf ophalen |
| PATCH | `/company` | Bedrijf bijwerken |
| GET | `/company/stats` | Statistieken ophalen |
| POST | `/company/upgrade` | Kantoor upgraden |

#### Afdelingen

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/departments` | Alle afdelingen |
| GET | `/departments/:id` | Specifieke afdeling |
| POST | `/departments/:id/activate` | Afdeling activeren |
| PATCH | `/departments/:id/position` | Positie verplaatsen |

#### Bobbetjes

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/bobbetjes` | Alle bobbetjes |
| GET | `/bobbetjes/:id` | Specifiek bobbetje |
| POST | `/bobbetjes` | Nieuw bobbetje aannemen (HR) |
| PATCH | `/bobbetjes/:id/assign` | Toewijzen aan taak |
| GET | `/bobbetjes/:id/profile` | Profiel met stats |

#### Projecten

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/projects` | Alle projecten |
| POST | `/projects` | Nieuw project starten |
| GET | `/projects/:id` | Project details |
| PATCH | `/projects/:id` | Project bijwerken |
| GET | `/projects/:id/kanban` | Kanban bord data |
| GET | `/projects/:id/deliverables` | Downloadbare output |
| POST | `/projects/:id/deliver` | Project opleveren |

#### Taken

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/projects/:id/tasks` | Taken van project |
| POST | `/projects/:id/tasks` | Taak aanmaken |
| PATCH | `/tasks/:id` | Taak bijwerken |
| PATCH | `/tasks/:id/status` | Status veranderen (Kanban) |
| PATCH | `/tasks/:id/assign` | Bobbetje toewijzen |

#### Chat

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/chat/:projectId/messages` | Chat geschiedenis |
| POST | `/chat/:projectId/message` | Bericht sturen |
| POST | `/chat/:projectId/decision` | Beslissing nemen |
| GET | `/chat/active` | Alle actieve chats |

#### Finance

| Methode | Endpoint | Beschrijving |
|---------|----------|-------------|
| GET | `/finance/overview` | Financieel overzicht |
| GET | `/finance/costs/:projectId` | Kosten per project |
| GET | `/finance/api-usage` | API gebruik details |
| POST | `/finance/invoice/:projectId` | Factuur genereren |
| GET | `/finance/budget-forecast` | Budget voorspelling |

### 9.2 WebSocket Events

```typescript
// ★ Client → Server Events
interface ClientEvents {
  'game:join':           { companyId: string };
  'chat:message':        { projectId: string, content: string };
  'chat:decision':       { decisionId: string, choice: string };
  'kanban:move_task':    { taskId: string, newStatus: TaskStatus };
  'department:click':    { departmentId: string };
  'bobbetje:interact':   { bobbetjeId: string };
}

// ★ Server → Client Events
interface ServerEvents {
  'game:state_update':   GameState;
  'department:activated': { department: Department, animation: string };
  'department:blocked':   { departmentId: string, reason: string };
  'bobbetje:mood_change': { bobbetjeId: string, mood: MoodType };
  'bobbetje:working':     { bobbetjeId: string, taskId: string };
  'bobbetje:celebrating': { bobbetjeId: string };
  'chat:response':        { projectId: string, message: Message };
  'chat:decision_needed': { decision: DecisionRequest };
  'task:updated':         { task: Task };
  'project:delivered':    { projectId: string, deliverables: any[] };
  'finance:cost_update':  { cost: CostUpdate };
  'finance:budget_alert': { level: 'warning' | 'critical', remaining: number };
  'event:random':         { event: RandomEvent };
  'achievement:unlocked': { achievement: Achievement };
  'building:upgrade':     { newLevel: number, animation: string };
}
```

### 9.3 API Response Formaten

```typescript
// ★ Standaard API Response
interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    page?: number;
    total?: number;
    cost?: number;          // API kosten voor deze call
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

// ★ Voorbeeld: GET /projects/:id
{
  "success": true,
  "data": {
    "id": "proj_abc123",
    "name": "Kazen Webshop",
    "status": "in_progress",
    "current_sprint": 3,
    "total_sprints": 5,
    "budget_allocated": 15000.00,
    "budget_spent": 8500.00,
    "tasks_total": 24,
    "tasks_completed": 16,
    "departments_active": ["sales", "developer", "design", "qa"],
    "team": [
      { "id": "bob_1", "name": "Lisa", "department": "sales", "mood": "happy" },
      { "id": "bob_2", "name": "Emma", "department": "developer", "mood": "focused" }
    ]
  },
  "meta": {
    "cost": 0.002
  }
}
```

---

## 10. ★ Webhook & Integraties

### 10.1 Outbound Webhooks

Bobbetjes kan bij elk belangrijk event een webhook sturen naar externe systemen.

**Configuratie:**

```json
{
  "webhook_url": "https://jouw-app.nl/webhook/bobbetjes",
  "secret": "whsec_xxxxxxx",
  "events": [
    "project.created",
    "project.delivered",
    "task.completed",
    "department.activated",
    "finance.budget_alert",
    "decision.needed"
  ],
  "headers": {
    "X-Custom-Header": "waarde"
  }
}
```

**Webhook Payload:**

```json
{
  "event": "project.delivered",
  "timestamp": "2026-03-13T15:30:00Z",
  "data": {
    "project_id": "proj_abc123",
    "project_name": "Kazen Webshop",
    "deliverables": [
      { "type": "code", "url": "https://api.bobbetjes.nl/dl/..." },
      { "type": "design", "url": "https://api.bobbetjes.nl/dl/..." }
    ],
    "total_cost": 8500.00,
    "client_rating": 4.5
  },
  "signature": "sha256=xxxxxx"
}
```

### 10.2 Inbound Webhooks

Externe systemen kunnen events naar Bobbetjes sturen:

| Bron | Event | Actie in Bobbetjes |
|------|-------|--------------------|
| GitHub | Push/PR | DevOps bobbetje start deploy-animatie |
| Stripe | Betaling ontvangen | Finance bobbetje doet happy dance ★ |
| Jira | Ticket aangemaakt | PM bobbetje voegt taak toe aan Kanban |
| Slack | Bericht ontvangen | Support bobbetje opent chat |
| n8n/Make | Custom trigger | Orchestrator verwerkt het event |

**Inbound Webhook URL:**
`POST https://api.bobbetjes.nl/v1/webhooks/inbound/:integrationId`

### 10.3 n8n/Make/Zapier Integratie

```
★ VOORBEELD: n8n Workflow
═══════════════════════════
[Bobbetjes Webhook Trigger]
        ↓
[Filter: event = "project.delivered"]
        ↓
[Slack: Stuur bericht naar #projecten]
  "★ Nieuw project opgeleverd: {{project_name}}"
        ↓
[Google Sheets: Voeg rij toe]
  Project | Kosten | Rating | Datum
        ↓
[Email: Stuur factuur naar klant]
```

---

## 11. ★ Authenticatie & Multi-LLM

### 11.1 Authenticatie Flow

```
AUTHENTICATIE OPTIES:
═════════════════════
1. Email + Wachtwoord (basis)
2. Google OAuth 2.0
3. GitHub OAuth
4. AI Provider Login:
   ├── Claude → Anthropic OAuth (indien beschikbaar)
   ├── ChatGPT → OpenAI OAuth (indien beschikbaar)
   └── Gemini → Google OAuth (hergebruik)
```

### 11.2 API Key Management

```typescript
// ★ API Key opslag (versleuteld in database)
interface UserApiKeys {
  claude?: {
    key: string;           // AES-256 versleuteld
    model: string;         // "claude-sonnet-4-6"
    lastUsed: Date;
    totalCost: number;
  };
  openai?: {
    key: string;
    model: string;         // "gpt-4o"
    lastUsed: Date;
    totalCost: number;
  };
  gemini?: {
    key: string;
    model: string;         // "gemini-2.0-flash"
    lastUsed: Date;
    totalCost: number;
  };
  local?: {
    endpoint: string;      // "http://localhost:11434"
    model: string;         // "llama3"
    lastUsed: Date;
  };
}
```

### 11.3 LLM Router

```typescript
// ★ De LLM Router kiest automatisch de juiste provider
class LLMRouter {
  async route(request: AgentRequest): Promise<AgentResponse> {
    // 1. Bepaal welke provider te gebruiken
    const provider = this.selectProvider(request);

    // 2. Controleer rate limits en budget
    await this.checkLimits(provider, request.userId);

    // 3. Stuur naar de juiste provider
    const response = await this.providers[provider].complete({
      messages: request.messages,
      tools: request.tools,
      temperature: request.temperature ?? 0.7,
      maxTokens: request.maxTokens ?? 4096
    });

    // 4. Track kosten
    await this.trackCost(provider, response.usage, request);

    // 5. Return response
    return response;
  }

  private selectProvider(request: AgentRequest): LLMProvider {
    // Gebruikersvoorkeur
    if (request.preferredProvider) return request.preferredProvider;

    // Fallback volgorde: Claude → OpenAI → Gemini → Local
    const available = this.getAvailableProviders(request.userId);
    return available[0];
  }
}
```

### 11.4 Kosten per Provider

| Provider | Model | Input (per 1M tokens) | Output (per 1M tokens) |
|----------|-------|----------------------|----------------------|
| Claude | claude-sonnet-4-6 | $3.00 | $15.00 |
| Claude | claude-haiku-4-5 | $0.80 | $4.00 |
| OpenAI | gpt-4o | $2.50 | $10.00 |
| OpenAI | gpt-4o-mini | $0.15 | $0.60 |
| Gemini | gemini-2.0-flash | $0.075 | $0.30 |
| Lokaal | Ollama/LM Studio | Gratis | Gratis |

> **★ Tip:** De Finance Agent rapporteert real-time hoeveel elke call kost en welke provider het goedkoopst is voor een specifieke taak.

---

## 12. ★ Teststrategie

### 12.1 Test Piramide

```
              ★
             /|\
            / | \
           /  |  \     E2E Tests (Playwright)
          / 10|%  \    - Volledige gebruikersflows
         /    |    \   - Game interacties
        /─────|─────\
       /      |      \   Integratie Tests
      /   20% |       \  - API endpoint tests
     /        |        \ - WebSocket event tests
    /─────────|─────────\- Database queries
   /          |          \
  /    70%    |           \  Unit Tests (Vitest)
 /            |            \ - Agent logica
/─────────────|─────────────\- Game mechanics
                              - Utility functions
                              - Component tests
```

### 12.2 Unit Tests

```typescript
// ★ Voorbeeld: Mood Calculator Tests
describe('MoodCalculator', () => {
  it('★ bobbetje wordt blij na voltooide taak', () => {
    const bobbetje = createBobbetje({ mood: 'neutral' });
    const result = MoodCalculator.onTaskCompleted(bobbetje);
    expect(result.mood).toBe('happy');
    expect(result.productivity).toBeGreaterThan(1.0);
  });

  it('★ bobbetje wordt gestrest bij te veel taken', () => {
    const bobbetje = createBobbetje({ mood: 'neutral' });
    const tasks = Array(5).fill(createTask({ status: 'in_progress' }));
    const result = MoodCalculator.evaluateWorkload(bobbetje, tasks);
    expect(result.mood).toBe('stressed');
    expect(result.productivity).toBeLessThan(1.0);
  });

  it('★ bobbetje wordt verward zonder duidelijke requirements', () => {
    const bobbetje = createBobbetje({ mood: 'neutral', department: 'developer' });
    const task = createTask({ description: '', acceptance_criteria: [] });
    const result = MoodCalculator.evaluateTaskClarity(bobbetje, task);
    expect(result.mood).toBe('confused');
    expect(result.needsDirectorInput).toBe(true);
  });

  it('★ productiviteit stijgt met experience level', () => {
    const junior = createBobbetje({ level: 1, experience: 50 });
    const senior = createBobbetje({ level: 4, experience: 3000 });
    expect(MoodCalculator.getBaseProductivity(senior))
      .toBeGreaterThan(MoodCalculator.getBaseProductivity(junior));
  });
});

// ★ Voorbeeld: XP Calculator Tests
describe('XPCalculator', () => {
  it('★ berekent XP correct voor taak voltooiing', () => {
    const task = createTask({ story_points: 8 });
    const xp = XPCalculator.forTaskCompletion(task);
    expect(xp).toBe(40); // 8 points × 5 XP per point
  });

  it('★ bonus XP voor bug-vrije oplevering', () => {
    const task = createTask({ story_points: 5 });
    const xp = XPCalculator.forTaskCompletion(task, { bugFree: true });
    expect(xp).toBe(50); // (5 × 5) + 25 bonus
  });

  it('★ level up bij voldoende XP', () => {
    const bobbetje = createBobbetje({ level: 1, experience: 95 });
    const result = XPCalculator.addXP(bobbetje, 10);
    expect(result.level).toBe(2);
    expect(result.experience).toBe(105);
    expect(result.leveledUp).toBe(true);
  });
});

// ★ Voorbeeld: Finance Calculator Tests
describe('FinanceCalculator', () => {
  it('★ berekent API kosten correct', () => {
    const usage = {
      provider: 'claude',
      model: 'claude-sonnet-4-6',
      tokens_input: 1000,
      tokens_output: 500
    };
    const cost = FinanceCalculator.calculateCost(usage);
    expect(cost).toBeCloseTo(0.0105, 4); // (1000×3/1M) + (500×15/1M)
  });

  it('★ stuurt budget alert bij 80%', () => {
    const company = createCompany({ budget: 10000, spent: 8100 });
    const alert = FinanceCalculator.checkBudget(company);
    expect(alert).toEqual({
      level: 'warning',
      percentage: 81,
      remaining: 1900
    });
  });
});
```

### 12.3 Integratie Tests

```typescript
// ★ API Endpoint Tests
describe('Projects API', () => {
  it('★ POST /projects - maakt nieuw project aan', async () => {
    const response = await request(app)
      .post('/v1/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Test Webshop',
        description: 'Een test project'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('intake');
    expect(response.body.data.name).toBe('Test Webshop');
  });

  it('★ GET /projects/:id/kanban - retourneert kanban data', async () => {
    const response = await request(app)
      .get(`/v1/projects/${projectId}/kanban`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.columns).toHaveLength(5);
    expect(response.body.data.columns.map(c => c.name))
      .toEqual(['backlog', 'todo', 'in_progress', 'review', 'done']);
  });
});

// ★ WebSocket Tests
describe('WebSocket Events', () => {
  it('★ ontvangt department:activated na project start', (done) => {
    socket.on('department:activated', (data) => {
      expect(data.department.type).toBe('sales');
      expect(data.animation).toBe('build_in');
      done();
    });

    socket.emit('game:start_project', { brief: 'Test project' });
  });

  it('★ ontvangt bobbetje:mood_change bij overbelasting', (done) => {
    socket.on('bobbetje:mood_change', (data) => {
      expect(data.mood).toBe('stressed');
      done();
    });

    // Wijs 5 taken toe aan één bobbetje
    for (let i = 0; i < 5; i++) {
      socket.emit('kanban:assign_task', {
        taskId: tasks[i].id,
        bobbetjeId: bobbetje.id
      });
    }
  });
});
```

### 12.4 E2E Tests

```typescript
// ★ Playwright E2E Tests
describe('Bobbetjes E2E', () => {
  it('★ complete onboarding flow', async ({ page }) => {
    await page.goto('https://bobbetjes.nl');

    // Registratie
    await page.click('text=Registreren');
    await page.fill('#email', 'test@example.nl');
    await page.fill('#password', 'wachtwoord123');
    await page.click('text=Account aanmaken');

    // API Key setup
    await page.fill('#api-key', 'sk-test-key');
    await page.click('text=Opslaan');

    // Kantoor zichtbaar
    await expect(page.locator('.kantoor-scene')).toBeVisible();
    await expect(page.locator('.department-sales')).toBeVisible();

    // Chatbot verschijnt
    await expect(page.locator('.chat-popup')).toBeVisible();
    await expect(page.locator('.chat-popup')).toContainText('Welkom');
  });

  it('★ volledige project lifecycle', async ({ page }) => {
    await login(page);

    // Start project via Sales chat
    await page.fill('.chat-input', 'Ik wil een landingspagina');
    await page.click('.chat-send');

    // Wacht op Sales response
    await expect(page.locator('.chat-message-assistant')).toBeVisible();

    // Beantwoord vragen tot project start
    // ... (vervolgstappen)

    // Controleer dat nieuwe afdelingen verschijnen
    await expect(page.locator('.department-developer')).toBeVisible();
    await expect(page.locator('.department-design')).toBeVisible();

    // Controleer Kanban bord
    await page.click('text=Kanban');
    await expect(page.locator('.kanban-column')).toHaveCount(5);

    // Controleer Finance
    await page.click('text=Finance');
    await expect(page.locator('.budget-widget')).toBeVisible();
  });
});
```

### 12.5 Agent Tests

```typescript
// ★ AI Agent Tests (met gemockte LLM responses)
describe('Sales Agent', () => {
  it('★ stelt minimaal 3 verduidelijkende vragen', async () => {
    const agent = new SalesAgent({ llm: mockLLM });
    const conversation = await agent.conductIntake(
      'Ik wil een website'
    );

    const questionMessages = conversation.messages
      .filter(m => m.role === 'assistant' && m.content.includes('?'));

    expect(questionMessages.length).toBeGreaterThanOrEqual(3);
  });

  it('★ genereert een volledige project brief', async () => {
    const agent = new SalesAgent({ llm: mockLLM });
    const brief = await agent.generateBrief(completedConversation);

    expect(brief).toHaveProperty('naam');
    expect(brief).toHaveProperty('beschrijving');
    expect(brief).toHaveProperty('requirements');
    expect(brief.requirements.length).toBeGreaterThan(0);
    expect(brief).toHaveProperty('geschatte_afdelingen');
  });
});

describe('Orchestrator', () => {
  it('★ activeert juiste afdelingen voor een webshop', async () => {
    const orchestrator = new Orchestrator({ llm: mockLLM });
    const departments = await orchestrator.determineDepartments({
      type: 'webshop',
      scope: 'M',
      features: ['producten', 'betaling', 'zoekfunctie']
    });

    expect(departments).toContain('developer');
    expect(departments).toContain('design');
    expect(departments).toContain('qa');
    expect(departments).toContain('devops');
    expect(departments).not.toContain('legal'); // Niet nodig voor simpele webshop
  });
});
```

### 12.6 Performance Tests

```
PERFORMANCE TARGETS:
═══════════════════════════════
★ Eerste kantoor laden:     < 3 seconden
★ Sprite animaties:         60 FPS constant
★ Chat response (eerste):   < 2 seconden
★ Chat response (stream):   < 500ms tot eerste token
★ Kanban drag & drop:       < 100ms feedback
★ WebSocket latency:        < 200ms
★ API response (simpel):    < 500ms
★ API response (met AI):    < 5 seconden
★ Concurrent users:         1000+ per server
★ Database queries:         < 50ms (95th percentile)
```

---

## 13. ★ Performance & Schaalbaarheid

### 13.1 Caching Strategie

```
CACHE LAGEN:
════════════
Layer 1: Browser Cache
  ├── Sprite sheets (1 jaar, immutable)
  ├── Game assets (1 jaar, immutable)
  └── API responses (5 min, stale-while-revalidate)

Layer 2: CDN (Cloudflare)
  ├── Statische bestanden
  ├── Sprite sheets
  └── Thumbnail previews

Layer 3: Redis Cache
  ├── Game state per sessie (TTL: 1 uur)
  ├── Bobbetje posities en moods (TTL: 30 sec)
  ├── Chat context (TTL: 24 uur)
  ├── Finance totalen (TTL: 5 min)
  └── Rate limit counters

Layer 4: Database Query Cache
  ├── Prepared statements
  ├── Materialized views voor dashboards
  └── Connection pooling (PgBouncer)
```

### 13.2 Schaalstrategie

```
HORIZONTAAL SCHALEN:
════════════════════
                    ┌──────────┐
                    │ Cloudflare│
                    │   CDN    │
                    └────┬─────┘
                         │
                    ┌────▼─────┐
                    │  Load    │
                    │ Balancer │
                    └────┬─────┘
              ┌──────────┼──────────┐
              │          │          │
         ┌────▼───┐ ┌───▼────┐ ┌───▼────┐
         │ Web 1  │ │ Web 2  │ │ Web 3  │  ← Auto-scaling
         └────┬───┘ └───┬────┘ └───┬────┘
              │         │          │
         ┌────▼─────────▼──────────▼────┐
         │        Redis Cluster          │  ← Session & state
         └────────────┬─────────────────┘
                      │
         ┌────────────▼─────────────────┐
         │      PostgreSQL Primary       │
         │         ↓ Replication         │
         │      PostgreSQL Replica       │  ← Read replicas
         └──────────────────────────────┘

AGENT WORKERS (apart geschaald):
         ┌─────────┐ ┌─────────┐ ┌─────────┐
         │ Agent   │ │ Agent   │ │ Agent   │
         │ Worker 1│ │ Worker 2│ │ Worker 3│
         └────┬────┘ └────┬────┘ └────┬────┘
              │           │           │
         ┌────▼───────────▼───────────▼────┐
         │          BullMQ Queue            │
         └─────────────────────────────────┘
```

---

## 14. ★ Beveiliging & Privacy

### 14.1 Beveiligingsmaatregelen

| Maatregel | Implementatie |
|-----------|--------------|
| ★ API Keys | AES-256-GCM versleuteld in database, nooit in logs |
| ★ Auth Tokens | JWT met korte levensduur (15 min) + refresh tokens |
| ★ HTTPS | Overal verplicht, HSTS headers |
| ★ Rate Limiting | 100 req/min (gratis), 1000 req/min (pro) |
| ★ Input Validatie | Zod schema's op alle endpoints |
| ★ SQL Injection | Prisma ORM (parameterized queries) |
| ★ XSS | Content Security Policy + sanitization |
| ★ CORS | Strict origin whitelist |
| ★ Secrets | Alle secrets in environment variables, nooit in code |
| ★ Audit Log | Alle gevoelige acties gelogd |

### 14.2 AVG / Privacy

```
AVG COMPLIANCE CHECKLIST:
═════════════════════════
★ [✓] Privacyverklaring op bobbetjes.nl
★ [✓] Cookie consent banner
★ [✓] Data minimalisatie — alleen noodzakelijke data opslaan
★ [✓] Recht op verwijdering — account + alle data verwijderbaar
★ [✓] Data export — gebruiker kan alle data downloaden (JSON)
★ [✓] EU Hosting — servers in Amsterdam (EU)
★ [✓] Verwerkersovereenkomsten met AI providers
★ [✓] API keys worden versleuteld opgeslagen
★ [✓] Chat data wordt na 90 dagen verwijderd (configureerbaar)
★ [✓] Geen tracking van derde partijen
★ [✓] DPO contactgegevens beschikbaar
```

---

## 15. ★ Monetisatie

### 15.1 Prijsmodel

| | ★ Gratis (BYOK) | ★ Starter | ★ Pro | ★ Enterprise |
|---|---|---|---|---|
| **Prijs** | €0/maand | €29/maand | €79/maand | Op aanvraag |
| **API** | Eigen key | Incl. credits | Incl. credits | Onbeperkt |
| **Projecten** | 1 tegelijk | 3 tegelijk | Onbeperkt | Onbeperkt |
| **Bobbetjes** | Max 10 | Max 30 | Onbeperkt | Onbeperkt |
| **Webhooks** | 1 | 5 | Onbeperkt | Onbeperkt |
| **Multiplayer** | Nee | Nee | Ja | Ja |
| **Support** | Community | Email | Prioriteit | Dedicated |
| **SLA** | Nee | Nee | 99.5% | 99.9% |
| **Custom agents** | Nee | Nee | Nee | Ja |
| **SSO** | Nee | Nee | Nee | Ja |

### 15.2 Revenue Streams

```
INKOMSTENBRONNEN:
═════════════════
1. ★ Abonnementen (MRR)
   ├── Starter: €29/maand
   ├── Pro: €79/maand
   └── Enterprise: op maat

2. ★ API Credit Packs (add-on)
   ├── €10 voor 100K tokens
   ├── €50 voor 600K tokens
   └── €200 voor 3M tokens

3. ★ Marketplace (toekomst)
   ├── Custom bobbetje skins: €2-5
   ├── Kantoor thema's: €5-10
   └── Premium integraties: €5-20/maand

4. ★ White-label (enterprise)
   └── Eigen branding voor bedrijven
```

---

## 16. ★ Roadmap & Planning

### 16.1 Fase Overzicht

```
2026
═════
Q2 (Apr-Jun): MVP ★
  ├── Week 1-2:  Project setup, auth, database
  ├── Week 3-4:  8-bit kantoor rendering (Phaser)
  ├── Week 5-6:  Sales chatbot + intake flow
  ├── Week 7-8:  Agent systeem (Orchestrator + 4 agents)
  ├── Week 9-10: Kanban bord + task management
  ├── Week 11:   Finance dashboard + kosten tracking
  └── Week 12:   Testing, bugfixes, soft launch

Q3 (Jul-Sep): V1 ★★
  ├── Bobbetje moods & personality systeem
  ├── Alle 16 afdelingen + agents
  ├── Webhook integraties (outbound)
  ├── Achievement systeem
  ├── Klant reviews
  ├── Directeursrapportage dashboard
  └── Multi-LLM support volledig

Q4 (Oct-Dec): V2 ★★★
  ├── Multiplayer / co-directeur
  ├── Kantoorupgrades & levels
  ├── Inter-afdeling communicatie
  ├── Inbound webhooks
  ├── Random events systeem
  ├── Leaderboard
  └── API marketplace

2027
═════
Q1-Q2: Groei ★★★★
  ├── Mobiele responsive optimalisatie
  ├── Plugin systeem
  ├── Community marketplace
  ├── Lokale LLM support (Ollama)
  ├── White-label optie
  └── Enterprise features (SSO, SLA)

Q3-Q4: Schaal ★★★★★
  ├── Internationalisatie (EN, DE, FR)
  ├── Mobiele app (React Native)
  ├── Geavanceerde analytics
  ├── AI model fine-tuning per bobbetje
  └── Bobbetjes Academy (tutorials)
```

### 16.2 MVP Definition of Done

```
MVP IS KLAAR WANNEER:
═════════════════════
★ [  ] Gebruiker kan registreren en inloggen
★ [  ] API key kan worden geconfigureerd (Claude/OpenAI/Gemini)
★ [  ] 8-bit kantoor is zichtbaar met Sales afdeling
★ [  ] Sales chatbot voert intake uit in het Nederlands
★ [  ] Orchestrator bepaalt benodigde afdelingen
★ [  ] Afdelingen verschijnen dynamisch met animatie
★ [  ] Minimaal 4 agents werken: Sales, PO, Dev, QA
★ [  ] Kanban bord toont taken en statussen
★ [  ] Finance toont real-time API kosten
★ [  ] Directeur kan beslissingen nemen via chat
★ [  ] Project kan worden opgeleverd met downloadbare output
★ [  ] Alles in het Nederlands
★ [  ] Werkt op desktop browsers (Chrome, Firefox, Safari)
★ [  ] Performance targets gehaald
★ [  ] Geen kritieke bugs
```

---

## 17. ★ Bijlagen

### Bijlage A: Technische Begrippen

| Term | Betekenis |
|------|-----------|
| Bobbetje | Een AI-gestuurde vrouwelijke 8-bit medewerker |
| Agent | De AI-logica achter een bobbetje of afdeling |
| Orchestrator | Het hoofd-agent dat alle andere agents coördineert |
| BYOK | Bring Your Own Key — gebruik je eigen API sleutel |
| LLM | Large Language Model — het AI-model dat de agents aandrijft |
| Sprite | De visuele pixel art representatie van een bobbetje |
| Mood | De stemming van een bobbetje die productiviteit beïnvloedt |

### Bijlage B: Technische Vereisten

```
MINIMUM BROWSER VEREISTEN:
══════════════════════════
★ Chrome 100+ / Firefox 100+ / Safari 16+ / Edge 100+
★ WebGL 2.0 support (voor Phaser)
★ WebSocket support
★ JavaScript ES2022+
★ Schermresolutie: minimaal 1024×768
★ Internetverbinding: minimaal 5 Mbps
```

### Bijlage C: Referenties & Inspiratie

| Inspiratiebron | Wat we overnemen |
|---------------|-----------------|
| Theme Hospital | Top-down gebouw management, humor |
| Two Point Hospital | Afdelingen uitbreiden, medewerker management |
| Game Dev Tycoon | Productontwikkeling simulatie |
| Factorio | Resource management, automatisering |
| ChatGPT/Claude | AI-gedreven werkelijke output |

---

```
★ ─────────────────────────────────────────────── ★
│                                                   │
│   BOBBETJES — Where AI Meets 8-Bit Magic ★       │
│                                                   │
│   Dit document is een levend document.            │
│   Versie 2.0 — Maart 2026                        │
│   bobbetjes.nl                                    │
│                                                   │
│   ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★ ★     │
│                                                   │
★ ─────────────────────────────────────────────── ★
```
