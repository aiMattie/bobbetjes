// Re-export types used by game store
export type {
  Company,
  Project,
  FinanceOverview,
  ChatMessage,
  DirectorDecision,
  DepartmentType,
} from '@/lib/types';

import type { DepartmentType } from '@/lib/types';

export type GameView = 'kantoor' | 'kanban' | 'finance' | 'dashboard' | 'instellingen' | 'chat' | 'resultaat' | 'team';

export interface WindowState {
  id: string;
  bobbetjeId: string;
  bobbetjeName: string;
  department: DepartmentType;
  sessionName: string;
  taskId: string;
  taskTitle: string;
  status: 'starting' | 'running' | 'completed' | 'error';
}
