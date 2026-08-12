import type { DepartmentType } from '@/lib/types';
import type { GameView } from '@/stores/types';

export interface ChatAction {
  type: 'project' | 'project-view' | 'department' | 'orchestrate';
  label: string;
  projectId: string;
  view?: GameView;
  department?: DepartmentType;
}

interface ProjectContext {
  id: string;
  name: string;
}

const BOBBETJE_DEPARTMENTS: Record<string, DepartmentType> = {
  bobbette: 'sales',
  pieter: 'product_owner',
  sam: 'scrum_master',
  dina: 'design',
  daan: 'developer',
  tessa: 'qa',
  oscar: 'devops',
  omar: 'devops',
  max: 'marketing',
  hannah: 'hr',
  lars: 'legal',
  fenna: 'finance',
  sophie: 'support',
  danny: 'data_analytics',
  priya: 'project_management',
  robin: 'rd',
  doris: 'documentation',
};

const DEPT_LABELS: Partial<Record<DepartmentType, string>> = {
  sales: 'Sales',
  product_owner: 'Product Owner',
  scrum_master: 'Scrum Master',
  design: 'Ontwerp',
  developer: 'Ontwikkeling',
  qa: 'QA',
  devops: 'DevOps',
  marketing: 'Marketing',
  hr: 'HR',
  legal: 'Juridisch',
  finance: 'Financien',
  support: 'Support',
  data_analytics: 'Data & Analytics',
  project_management: 'Projecten',
  rd: 'R&D',
  documentation: 'Documentatie',
};

const ORCHESTRATE_KEYWORDS = ['start', 'begin', 'bouw', 'maak', 'uitvoeren', 'starten', 'bouwen', 'ga aan de slag', 'in werking'];

const VIEW_KEYWORDS: { keywords: string[]; view: GameView; label: string }[] = [
  { keywords: ['kanban', 'taken', 'taak', 'voortgang', 'backlog'], view: 'kanban', label: 'Bekijk kanban' },
  { keywords: ['resultaat', 'preview', 'oplevering', 'website', 'live'], view: 'resultaat', label: 'Bekijk resultaat' },
  { keywords: ['dashboard', 'status', 'overzicht'], view: 'dashboard', label: 'Bekijk dashboard' },
  { keywords: ['budget', 'kosten', 'financ'], view: 'finance', label: 'Bekijk finance' },
];

export function detectChatActions(content: string, project: ProjectContext): ChatAction[] {
  const lower = content.toLowerCase();
  const actions: ChatAction[] = [];
  const seen = new Set<string>();

  function addAction(action: ChatAction) {
    const key = `${action.type}:${action.view ?? ''}:${action.department ?? ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    actions.push(action);
  }

  // 1. Detect project name mention
  if (lower.includes(project.name.toLowerCase())) {
    addAction({ type: 'project', label: 'Bekijk project', projectId: project.id });
  }

  // 2. Detect bobbetje name → department
  for (const [name, dept] of Object.entries(BOBBETJE_DEPARTMENTS)) {
    if (lower.includes(name)) {
      addAction({
        type: 'department',
        label: `Ga naar ${DEPT_LABELS[dept] ?? dept}`,
        projectId: project.id,
        department: dept,
      });
    }
  }

  // 3. Detect view keywords
  for (const { keywords, view, label } of VIEW_KEYWORDS) {
    if (keywords.some((kw) => lower.includes(kw))) {
      addAction({ type: 'project-view', label, projectId: project.id, view });
    }
  }

  // 4. Detect orchestration intent
  if (ORCHESTRATE_KEYWORDS.some((kw) => lower.includes(kw))) {
    addAction({ type: 'orchestrate', label: '★ Project Starten', projectId: project.id });
  }

  return actions;
}
