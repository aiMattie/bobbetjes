/**
 * Game-specific types used across Phaser scenes and the React bridge.
 * These mirror the Prisma models but are plain objects for use in the game layer.
 */

export type DepartmentType =
  | 'directie'
  | 'sales'
  | 'product_owner'
  | 'scrum_master'
  | 'design'
  | 'developer'
  | 'qa'
  | 'devops'
  | 'marketing'
  | 'hr'
  | 'legal'
  | 'finance'
  | 'support'
  | 'data_analytics'
  | 'project_management'
  | 'rd'
  | 'documentation';

export type DepartmentStatus =
  | 'inactive'
  | 'activating'
  | 'active'
  | 'busy'
  | 'blocked'
  | 'celebrating';

export type MoodType =
  | 'happy'
  | 'focused'
  | 'neutral'
  | 'stressed'
  | 'confused'
  | 'celebrating';

export interface SpriteConfig {
  skinColor: string;
  hairColor: string;
  hairStyle: 'short' | 'long' | 'spiky' | 'bald' | 'ponytail' | 'afro' | 'braids' | 'curly' | 'bigcurly';
  clothingColor: string;
  accessoryType: 'none' | 'glasses' | 'headphones' | 'hat' | 'bowtie' | 'earrings' | 'flower' | 'necklace';
}

export interface BobbetjeData {
  id: string;
  departmentId: string;
  name: string;
  mood: MoodType;
  level: number;
  productivity: number;
  specialization: string;
  llmProvider: string;
  spriteConfig: SpriteConfig;
  isWorking: boolean;
}

export interface DepartmentData {
  id: string;
  type: DepartmentType;
  status: DepartmentStatus;
  positionX: number;
  positionY: number;
  floor: number;
  bobbetjes: BobbetjeData[];
}

export interface CompanyData {
  id: string;
  name: string;
  level: number;
  reputation: number;
  buildingLevel: number;
}

export interface GameState {
  company: CompanyData;
  departments: DepartmentData[];
}

/** Colors associated with each department type */
export const DEPARTMENT_COLORS: Record<DepartmentType, string> = {
  directie: '#1E293B',
  sales: '#FF6B9D',
  product_owner: '#7C3AED',
  scrum_master: '#3B82F6',
  design: '#F59E0B',
  developer: '#10B981',
  qa: '#EF4444',
  devops: '#6366F1',
  marketing: '#EC4899',
  hr: '#14B8A6',
  legal: '#64748B',
  finance: '#F97316',
  support: '#06B6D4',
  data_analytics: '#8B5CF6',
  project_management: '#2563EB',
  rd: '#D946EF',
  documentation: '#0EA5E9',
};

/** Emoji per department */
export const DEPARTMENT_EMOJI: Record<DepartmentType, string> = {
  directie: '\uD83D\uDC54',
  sales: '\uD83D\uDCBC',
  product_owner: '\uD83C\uDFAF',
  scrum_master: '\uD83C\uDFC3',
  design: '\uD83C\uDFA8',
  developer: '\uD83D\uDCBB',
  qa: '\uD83D\uDD0D',
  devops: '\u2699\uFE0F',
  marketing: '\uD83D\uDCE3',
  hr: '\uD83E\uDDD1',
  legal: '\u2696\uFE0F',
  finance: '\uD83D\uDCB0',
  support: '\uD83C\uDFA7',
  data_analytics: '\uD83D\uDCCA',
  project_management: '\uD83D\uDCCB',
  rd: '\uD83D\uDD2C',
  documentation: '\uD83D\uDCDA',
};

/** Dutch labels for departments */
export const DEPARTMENT_LABELS: Record<DepartmentType, string> = {
  directie: 'Directie',
  sales: 'Customer Success',
  product_owner: 'Product Owner',
  scrum_master: 'Scrum Master',
  design: 'Ontwerp',
  developer: 'Ontwikkeling',
  qa: 'Kwaliteit',
  devops: 'DevOps',
  marketing: 'Marketing',
  hr: 'Personeelszaken',
  legal: 'Juridisch',
  finance: 'Financien',
  support: 'Klantenservice',
  data_analytics: 'Data & Analytics',
  project_management: 'Projecten',
  rd: 'R&D',
  documentation: 'Documentatie',
};

/** Mood to emoji mapping */
export const MOOD_EMOJI: Record<MoodType, string> = {
  happy: '\uD83D\uDE04',
  focused: '\uD83E\uDDD0',
  neutral: '\uD83D\uDE10',
  stressed: '\uD83D\uDE30',
  confused: '\uD83E\uDD14',
  celebrating: '\uD83C\uDF89',
};

/** LLM provider glow colors */
export const LLM_GLOW_COLORS: Record<string, number> = {
  claude: 0x7c3aed,
  openai: 0x10b981,
  gemini: 0x3b82f6,
  local: 0xf59e0b,
};

/** Game event names */
export const GAME_EVENTS = {
  DEPARTMENT_CLICKED: 'department:clicked',
  BOBBETJE_CLICKED: 'bobbetje:clicked',
  NAV_CLICKED: 'nav:clicked',
  STATE_UPDATED: 'state:updated',
  SCENE_READY: 'scene:ready',
} as const;
