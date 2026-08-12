// ─── Bobbetje Level System ────────────────────────────────────────────────────

export const BOBBETJE_LEVELS = [
  { level: 1, label: 'Junior', minXP: 0, maxXP: 100, perk: 'Basis sprite' },
  { level: 2, label: 'Medior', minXP: 100, maxXP: 500, perk: 'Betere kleding' },
  { level: 3, label: 'Senior', minXP: 500, maxXP: 2000, perk: 'Accessoire upgrade' },
  { level: 4, label: 'Lead', minXP: 2000, maxXP: 5000, perk: 'Gloed effect' },
  { level: 5, label: 'Expert', minXP: 5000, maxXP: Infinity, perk: 'Kroon + sparkles' },
] as const;

// ─── XP Rewards ──────────────────────────────────────────────────────────────

export const XP_REWARDS = {
  TASK_COMPLETE_MIN: 10,
  TASK_COMPLETE_MAX: 50,
  BUG_FREE_DELIVERY: 25,
  CLIENT_FIVE_STARS: 100,
  HELP_OTHER_DEPARTMENT: 15,
} as const;

// ─── Building / Office Levels ────────────────────────────────────────────────

export const BUILDING_LEVELS = [
  {
    level: 1,
    label: 'Startershut',
    floors: 1,
    maxDepartments: 2,
    features: ['Basic meubels (pixel stoelen & tafels)', '1 koffieautomaat'],
  },
  {
    level: 2,
    label: 'Klein Kantoor',
    floors: 2,
    maxDepartments: 5,
    features: ['Betere meubels + planten', 'Vergaderruimte', '2 koffieautomaten'],
  },
  {
    level: 3,
    label: 'Bedrijfspand',
    floors: 3,
    maxDepartments: 10,
    features: [
      'Luxe meubels + kunst aan muur',
      'Kantine met bobbetjes die lunchen',
      'Dakterras',
      'Espressomachine',
    ],
  },
  {
    level: 4,
    label: 'Hoofdkantoor',
    floors: 5,
    maxDepartments: 15,
    features: [
      'Kelder (serverruimte)',
      'Lobby met receptie',
      'Gym voor bobbetjes',
      'Innovatielab',
      'Barista bobbetje',
    ],
  },
  {
    level: 5,
    label: 'Campus',
    floors: 10,
    maxDepartments: 15,
    features: [
      'Meerdere gebouwen',
      'Tuin met fontein',
      'Parkeerplaats met fietsenstalling',
      'Alles in goud thema',
      'Vuurwerk animatie bij oplevering',
    ],
  },
] as const;

// ─── Company Defaults ────────────────────────────────────────────────────────

export const COMPANY_DEFAULTS = {
  INITIAL_REPUTATION: 50,
  INITIAL_LEVEL: 1,
  INITIAL_BUILDING_LEVEL: 1,
} as const;

// ─── Random Events ───────────────────────────────────────────────────────────

export const RANDOM_EVENT_CHANCES = {
  SERVER_OUTAGE: 0.05,
  SICK_BOBBETJE: 0.08,
  SCOPE_CHANGE: 0.15,
  SECURITY_BREACH: 0.03,
  INVESTOR_VISIT: 0.02,
  TEAM_OUTING: 0, // triggered after 5 projects
  NEW_TECHNOLOGY: 0.1,
  CLIENT_REVIEW: 0, // triggered after delivery
  ENERGY_CRISIS: 0.01,
  TALENT_SCOUT: 0.05,
} as const;

// ─── AI Provider Colors ─────────────────────────────────────────────────────

export const PROVIDER_COLORS = {
  claude: '#7C3AED',
  openai: '#10A37F',
  gemini: '#4285F4',
  local: '#F39C12',
} as const;

// ─── Visual / Brand Constants ────────────────────────────────────────────────

export const COLORS = {
  BOBBETJES_PAARS: '#7C3AED',
  BOBBETJES_ROZE: '#FF6B9D',
  STER_GOUD: '#FFD700',
  SUCCES_GROEN: '#00D4AA',
  OCEAAN_TEAL: '#4ECDC4',
  ENERGIE_ORANJE: '#FF8C42',
  BACKGROUND: '#FFFCF5',
} as const;

export const FONTS = {
  TITLE: "'Orbitron', sans-serif",
  GAME_UI: "'Chakra Petch', sans-serif",
  CHAT: "'Inter', sans-serif",
  CODE: "'JetBrains Mono', 'Fira Code', monospace",
  BODY: "'Inter', system-ui, sans-serif",
} as const;

// ─── Phaser Game Config ──────────────────────────────────────────────────────

export const GAME_RESOLUTION = { width: 1280, height: 720 } as const;

export const SPRITE_SIZE = { width: 32, height: 48 } as const;

export const ANIMATION_FRAMES = {
  WALK: 4,
  IDLE: 2,
  WORK: 3,
} as const;

// ─── Department → Bobbetje Name Mapping ─────────────────────────────────

import type { DepartmentType } from '@/lib/types';

export const DEPT_BOBBETJE: Partial<Record<DepartmentType, string>> = {
  design: 'Dina',
  developer: 'Daan',
  qa: 'Tessa',
  project_management: 'Pieter',
  devops: 'Omar',
  marketing: 'Mila',
  documentation: 'Doris',
};

export const DEPT_ORDER: Record<string, number> = {
  project_management: 0,
  design: 1,
  marketing: 2,
  developer: 3,
  qa: 4,
  devops: 5,
  documentation: 6,
};

/** Infer department type from task title/description keywords */
export function getDepartmentForTask(task: { title: string; description?: string | null }): DepartmentType {
  const title = task.title.toLowerCase();
  const desc = (task.description ?? '').toLowerCase();
  const text = `${title} ${desc}`;

  if (text.match(/design|wireframe|kleur|ui|ux|visueel|layout|stijl|typografie|font|css|styling/)) return 'design';
  if (text.match(/test|qa|kwaliteit|bug|accessibility|performance|e2e/)) return 'qa';
  if (text.match(/deploy|ci|cd|pipeline|hosting|server|docker|devops/)) return 'devops';
  if (text.match(/planning|milestone|risico|scope|sprint|projectplan/)) return 'project_management';
  if (text.match(/marketing|seo|content|social|campagne/)) return 'marketing';
  if (text.match(/documentatie|handleiding|manual|docs|guide|readme|wiki/)) return 'documentation';
  return 'developer';
}

// ─── Achievements ────────────────────────────────────────────────────────────

export const ACHIEVEMENTS = [
  { id: 'eerste_stappen', label: 'Eerste Stappen', condition: 'Eerste project starten', reward: 'Gouden ster badge' },
  { id: 'klantenfluitser', label: 'Klantenfluitser', condition: '5 klanten 5 sterren', reward: 'Wachtkamer upgrade' },
  { id: 'bug_hunter', label: 'Bug Hunter', condition: '100 bugs gevonden door QA', reward: 'QA bobbetje level up' },
  { id: 'zero_defects', label: 'Zero Defects', condition: 'Sprint zonder bugs', reward: 'Team happiness +20%' },
  { id: 'snelle_levering', label: 'Snelle Levering', condition: 'Project voor deadline af', reward: 'Speed bonus' },
  { id: 'groot_bedrijf', label: 'Groot Bedrijf', condition: '10 afdelingen actief', reward: 'Nieuw gebouwvleugel' },
  { id: 'miljoenenbedrijf', label: 'Miljoenenbedrijf', condition: '\u20AC1M omzet bereikt', reward: 'Gouden kantoor thema' },
  { id: '24_7_support', label: '24/7 Support', condition: '50 support tickets opgelost', reward: 'Support upgrade' },
  { id: 'automatiseerder', label: 'Automatiseerder', condition: '10 webhook integraties', reward: 'API marketplace korting' },
  { id: 'multi_talent', label: 'Multi-talent', condition: 'Alle afdelingen ontgrendeld', reward: 'Regenboog ster' },
  { id: 'director_of_the_year', label: 'Director of the Year', condition: 'Alle achievements behaald', reward: 'Speciale animatie' },
] as const;

// ─── Socket.IO Event Names ───────────────────────────────────────────────────

export const SOCKET_EVENTS = {
  BOBBETJE_TASK_COMPLETED: 'bobbetje:task_completed',
  BOBBETJE_MOOD_CHANGED: 'bobbetje:mood_changed',
  BOBBETJE_LEVEL_UP: 'bobbetje:level_up',
  DIRECTOR_DECISION_NEEDED: 'director:decision_needed',
  DIRECTOR_DECISION_MADE: 'director:decision_made',
  DEPARTMENT_STATUS_CHANGED: 'department:status_changed',
  DEPARTMENT_ACTIVATED: 'department:activated',
  PROJECT_STATUS_CHANGED: 'project:status_changed',
  PROJECT_DELIVERED: 'project:delivered',
  FINANCE_ALERT: 'finance:alert',
  FINANCE_UPDATED: 'finance:updated',
  CHAT_MESSAGE: 'chat:message',
  ACHIEVEMENT_UNLOCKED: 'achievement:unlocked',
} as const;
