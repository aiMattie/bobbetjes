// ─── Department types ────────────────────────────────────────────────────────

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
  | 'documentation'
  | 'rd';

export type SourceChannel = 'slack' | 'telegram' | 'web';

export type DepartmentSubType = {
  design: 'ui' | 'ux';
  developer: 'frontend' | 'backend';
  qa: 'tester' | 'security';
  devops: 'devops' | 'sre';
  marketing: 'content' | 'growth';
  support: 'technical' | 'customer_success';
  data_analytics: 'analyst' | 'engineer';
  documentation: 'manual' | 'technical';
};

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

export type ProjectStatus =
  | 'intake'
  | 'planning'
  | 'in_progress'
  | 'review'
  | 'deploying'
  | 'delivered'
  | 'support'
  | 'completed'
  | 'cancelled';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';

export type LLMProvider = 'claude' | 'openai' | 'gemini' | 'grok' | 'ollama';

export type ModelRole = 'chat' | 'planning' | 'coding';

export interface ModelAssignment {
  provider: LLMProvider;
  model: string;
}

export const PROVIDER_MODELS: Record<LLMProvider, string[]> = {
  claude: ['claude-sonnet-4-20250514', 'claude-haiku-4-5-20251001', 'claude-opus-4-20250514'],
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini', 'o3', 'o4-mini'],
  gemini: ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash'],
  grok: ['grok-3', 'grok-3-mini'],
  ollama: [],
};

export const DEFAULT_MODELS: Record<LLMProvider, string> = {
  claude: 'claude-sonnet-4-20250514',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.0-flash',
  grok: 'grok-3-mini',
  ollama: 'llama3',
};

export type MessageRole = 'user' | 'assistant' | 'system' | 'agent';

// ─── Interfaces ──────────────────────────────────────────────────────────────

export interface Company {
  id: string;
  name: string;
  level: number;
  experience: number;
  reputation: number;
  buildingLevel: number;
  buildingLayout: Record<string, { x: number; y: number; floor: number }>;
}

export interface Department {
  id: string;
  companyId: string;
  type: DepartmentType;
  status: DepartmentStatus;
  positionX: number;
  positionY: number;
  floor: number;
  bobbetjes: Bobbetje[];
}

export interface Bobbetje {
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

export interface DeploymentInfo {
  url: string;
  deploymentId: string;
  deployedAt: string;
}

export interface ProjectDeliverables {
  assembledHtml: string;
  sections: TaskOutput[];
  generatedAt: string;
  deployment?: DeploymentInfo | null;
}

export interface Project {
  id: string;
  companyId: string;
  name: string;
  description: string;
  status: ProjectStatus;
  currentSprint: number;
  totalSprints: number | null;
  budgetAllocated: number | null;
  budgetSpent: number;
  clientRating: number | null;
  bugsTotal: number;
  bugsResolved: number;
  tasks: Task[];
  deliverables?: ProjectDeliverables | null;
  /** Original intake conversation text — used by departments for context */
  intakeConversation?: string;
  /** Project source: "intake" (chat) or "github" (repo clone) */
  sourceType?: 'intake' | 'github';
  /** Full GitHub repo URL */
  githubUrl?: string;
  /** GitHub repo owner */
  githubOwner?: string;
  /** GitHub repo name */
  githubRepo?: string;
  /** GitHub branch (default: main) */
  githubBranch?: string;
  /** Server path to cloned repo */
  clonePath?: string;
  /** Cached file tree from repo analysis */
  githubFileTree?: string[];
  /** True if this repo was created by Bobbetjes (push to main, not PR) */
  isNewRepo?: boolean;
  /** URL of the created pull request */
  prUrl?: string;
  /** GitHub PR number */
  prNumber?: number;
  /** PR status: "open", "merged", or "closed" */
  prStatus?: 'open' | 'merged' | 'closed';
}

export interface TaskOutput {
  section: string;
  html: string;
  css: string;
  description: string;
}

export interface Task {
  id: string;
  projectId: string;
  bobbetjeId: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  sprint: number | null;
  storyPoints: number | null;
  priority: number;
  userStory: string | null;
  output?: TaskOutput | null;
  bonnieTaskId?: string | null;
  bonnieLabels?: string[] | null;
  bonnieUpdatedAt?: string | null;
  bonnieSyncedAt?: string | null;
}

export interface GitHubFileChange {
  filePath: string;
  action: 'modify' | 'create' | 'delete';
  content: string;
  originalContent?: string;
}

export interface GitHubTaskOutput {
  taskTitle: string;
  description: string;
  changes: GitHubFileChange[];
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  bobbetjeName?: string;
  bobbetjeDepartment?: DepartmentType;
  timestamp: Date;
  actions?: import('./chatActions').ChatAction[];
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  impact: string;
}

export interface DirectorDecision {
  id: string;
  departmentId: string;
  departmentType: DepartmentType;
  context: string;
  options: DecisionOption[];
  urgency: 'low' | 'medium' | 'high' | 'critical';
  resolvedAt: Date | null;
  chosenOptionId: string | null;
}

export interface FinanceOverview {
  totalBudget: number;
  totalSpent: number;
  burnRate: number;
  costByDepartment: Record<string, number>;
  costByProvider: Record<string, number>;
  apiCallsTotal: number;
}

// ─── Display info ────────────────────────────────────────────────────────────

export const DEPARTMENT_INFO: Record<
  DepartmentType,
  { label: string; color: string; emoji: string; accessory: string }
> = {
  directie: { label: 'Directie', color: '#1E293B', emoji: '\u{1F454}', accessory: 'Strikje' },
  sales: { label: 'Sales', color: '#FF6B9D', emoji: '\u{1F4AC}', accessory: 'Headset' },
  product_owner: { label: 'Product Owner', color: '#4ECDC4', emoji: '\u{1F4CB}', accessory: 'Klembord' },
  scrum_master: { label: 'Scrum Master', color: '#9B59B6', emoji: '\u23F1\uFE0F', accessory: 'Stopwatch' },
  design: { label: 'Design', color: '#FF8C42', emoji: '\u{1F3A8}', accessory: 'Palet' },
  developer: { label: 'Developers', color: '#7C3AED', emoji: '\u{1F4BB}', accessory: 'Bril' },
  qa: { label: 'QA / Testers', color: '#00D4AA', emoji: '\u{1F50D}', accessory: 'Vergrootglas' },
  devops: { label: 'DevOps', color: '#2C3E50', emoji: '\u{1F5A5}\uFE0F', accessory: 'Serverrack' },
  marketing: { label: 'Marketing', color: '#E74C3C', emoji: '\u{1F4E2}', accessory: 'Megafoon' },
  hr: { label: 'HR', color: '#F39C12', emoji: '\u{1F465}', accessory: 'Dossiermap' },
  legal: { label: 'Legal', color: '#34495E', emoji: '\u2696\uFE0F', accessory: 'Wetstekst' },
  finance: { label: 'Finance', color: '#F39C12', emoji: '\u{1F4B0}', accessory: 'Calculator' },
  support: { label: 'Support', color: '#3498DB', emoji: '\u{1F3A7}', accessory: 'Koptelefoon' },
  data_analytics: { label: 'Data/Analytics', color: '#1ABC9C', emoji: '\u{1F4CA}', accessory: 'Grafiek' },
  project_management: { label: 'Projectmanager', color: '#8E44AD', emoji: '\u{1F4C5}', accessory: 'Planning' },
  documentation: { label: 'Documentatie', color: '#0EA5E9', emoji: '\u{1F4D6}', accessory: 'Notitieboek' },
  rd: { label: 'R&D', color: '#16A085', emoji: '\u{1F52C}', accessory: 'Microscoop' },
};

export const MOOD_INFO: Record<
  MoodType,
  { emoji: string; color: string; label: string; productivityMod: number }
> = {
  happy: { emoji: '\u{1F60A}', color: '#2ECC71', label: 'Blij', productivityMod: 1.2 },
  focused: { emoji: '\u{1F913}', color: '#3498DB', label: 'Gefocust', productivityMod: 1.1 },
  neutral: { emoji: '\u{1F610}', color: '#95A5A6', label: 'Neutraal', productivityMod: 1.0 },
  stressed: { emoji: '\u{1F630}', color: '#F39C12', label: 'Gestrest', productivityMod: 0.85 },
  confused: { emoji: '\u{1F635}', color: '#E74C3C', label: 'Verward', productivityMod: 0 },
  celebrating: { emoji: '\u{1F389}', color: '#9B59B6', label: 'Feest', productivityMod: 1.3 },
};
