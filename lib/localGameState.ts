'use client';

import type { DepartmentType, DepartmentStatus, MoodType, LLMProvider } from '@/lib/types';

// ─── Storage Keys ────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  GAME_STATE: 'bobbetjes_game_state',
  API_KEYS: 'bobbetjes_api_keys',
  AUTH_MODE: 'bobbetjes_auth_mode', // 'guest' | 'logged_in'
  TOKEN: 'bobbetjes_token',
} as const;

// ─── Local Types ─────────────────────────────────────────────────────────────

export interface LocalBobbetje {
  id: string;
  departmentId: string;
  name: string;
  spriteConfig: {
    hair_color: string;
    clothing_color: string;
    accessory: string;
    hair_style: string;
  };
  mood: MoodType;
  experience: number;
  level: number;
  productivity: number;
  llmProvider: LLMProvider;
  tasksCompleted: number;
}

export interface LocalDepartment {
  id: string;
  companyId: string;
  type: DepartmentType;
  status: DepartmentStatus;
  positionX: number;
  positionY: number;
  floor: number;
  bobbetjes: LocalBobbetje[];
}

export interface LocalDeliverables {
  assembledHtml: string;
  sections: LocalTaskOutput[];
  generatedAt: string;
  deployment?: {
    url: string;
    deploymentId: string;
    deployedAt: string;
  } | null;
}

export interface LocalProject {
  id: string;
  companyId: string;
  name: string;
  description: string;
  status: string;
  currentSprint: number;
  totalSprints: number | null;
  budgetAllocated: number | null;
  budgetSpent: number;
  clientRating: number | null;
  bugsTotal: number;
  bugsResolved: number;
  tasks: LocalTask[];
  deliverables?: LocalDeliverables | null;
}

export interface LocalTaskOutput {
  section: string;
  html: string;
  css: string;
  description: string;
}

export interface LocalTask {
  id: string;
  projectId: string;
  bobbetjeId: string | null;
  title: string;
  description: string | null;
  status: string;
  sprint: number | null;
  storyPoints: number | null;
  priority: number;
  userStory: string | null;
  output?: LocalTaskOutput | null;
}

export interface LocalChatMessage {
  id: string;
  role: string;
  content: string;
  bobbetjeName?: string;
  bobbetjeDepartment?: string;
  timestamp: string;
}

export interface LocalGameState {
  company: {
    name: string;
    level: number;
    experience: number;
    reputation: number;
    buildingLevel: number;
  };
  departments: LocalDepartment[];
  projects: LocalProject[];
  chatHistory: Record<string, LocalChatMessage[]>;
  achievements: string[];
  hasCompletedIntro: boolean;
  createdAt: string;
}

// ─── Functions ───────────────────────────────────────────────────────────────

export function initGuestState(): LocalGameState {
  const companyId = 'guest-company';

  const state: LocalGameState = {
    company: {
      name: 'Bobbetjes B.V.',
      level: 1,
      experience: 0,
      reputation: 50,
      buildingLevel: 1,
    },
    departments: [
      // Directie — MHard's kantoor (linker bovenhoek)
      {
        id: 'dept-directie',
        companyId,
        type: 'directie',
        status: 'active',
        positionX: 200,
        positionY: 180,
        floor: 1,
        bobbetjes: [
          {
            id: 'bobbetje-mhard',
            departmentId: 'dept-directie',
            name: 'MHard',
            spriteConfig: {
              hair_color: '#1E293B',
              clothing_color: '#7C3AED',
              accessory: 'necklace',
              hair_style: 'bigcurly',
            },
            mood: 'focused',
            experience: 5000,
            level: 5,
            productivity: 1.3,
            llmProvider: 'claude',
            tasksCompleted: 0,
          },
        ],
      },
      // Verkoop — Bobbette (links)
      {
        id: 'dept-sales',
        companyId,
        type: 'sales',
        status: 'active',
        positionX: 160,
        positionY: 400,
        floor: 1,
        bobbetjes: [
          {
            id: 'bobbetje-bobbette',
            departmentId: 'dept-sales',
            name: 'Bobbette',
            spriteConfig: {
              hair_color: '#1A1A2E',
              clothing_color: '#FF6B9D',
              accessory: 'earrings',
              hair_style: 'afro',
            },
            mood: 'happy',
            experience: 500,
            level: 3,
            productivity: 1.1,
            llmProvider: 'claude',
            tasksCompleted: 0,
          },
        ],
      },
    ],
    projects: [],
    chatHistory: {},
    achievements: [],
    hasCompletedIntro: false,
    createdAt: new Date().toISOString(),
  };

  saveGameState(state);
  setAuthMode('guest');
  return state;
}

export function saveGameState(state: LocalGameState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GAME_STATE, JSON.stringify(state));
  } catch (e) {
    console.error('Kan game state niet opslaan:', e);
  }
}

export function loadGameState(): LocalGameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GAME_STATE);
    if (!raw) return null;
    return JSON.parse(raw) as LocalGameState;
  } catch (e) {
    console.error('Kan game state niet laden:', e);
    return null;
  }
}

export function clearGameState(): void {
  localStorage.removeItem(STORAGE_KEYS.GAME_STATE);
  localStorage.removeItem(STORAGE_KEYS.AUTH_MODE);
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
}

export function getAuthMode(): 'guest' | 'logged_in' {
  try {
    const mode = localStorage.getItem(STORAGE_KEYS.AUTH_MODE);
    if (mode === 'logged_in') return 'logged_in';
    return 'guest';
  } catch {
    return 'guest';
  }
}

export function setAuthMode(mode: 'guest' | 'logged_in'): void {
  localStorage.setItem(STORAGE_KEYS.AUTH_MODE, mode);
}
