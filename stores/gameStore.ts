import { create } from 'zustand';
import type { Company, Project, FinanceOverview, ChatMessage, DirectorDecision, GameView, DepartmentType, WindowState } from '@/stores/types';
import { loadGameState, saveGameState, type LocalGameState, type LocalDepartment, type LocalBobbetje } from '@/lib/localGameState';
import type { DepartmentData, BobbetjeData, SpriteConfig } from '@/game/types';
import type { OrchestratorTask } from '@/lib/orchestrator';
import type { ExecutionLogEntry } from '@/lib/projectExecutor';
import type { GitHubFileChange } from '@/lib/types';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';
import type { ThreadMap } from '@/lib/conversationLogger';

export type { GameView };

/** Convert snake_case localStorage sprite config to camelCase Phaser SpriteConfig */
function toPhaserSprite(local: LocalBobbetje['spriteConfig']): SpriteConfig {
  return {
    skinColor: '#8D5524',
    hairColor: local.hair_color,
    hairStyle: (local.hair_style as SpriteConfig['hairStyle']) || 'bigcurly',
    clothingColor: local.clothing_color,
    accessoryType: (local.accessory as SpriteConfig['accessoryType']) || 'none',
  };
}

/** Convert a LocalDepartment to Phaser-compatible DepartmentData */
function toPhaserDepartment(dept: LocalDepartment): DepartmentData {
  return {
    id: dept.id,
    type: dept.type,
    status: dept.status,
    positionX: dept.positionX,
    positionY: dept.positionY,
    floor: dept.floor,
    bobbetjes: dept.bobbetjes.map((b): BobbetjeData => ({
      id: b.id,
      departmentId: b.departmentId,
      name: b.name,
      mood: b.mood,
      level: b.level,
      productivity: b.productivity,
      specialization: '',
      llmProvider: b.llmProvider,
      spriteConfig: toPhaserSprite(b.spriteConfig),
      isWorking: false,
    })),
  };
}

type AuthMode = 'guest' | 'logged_in';

interface GameState {
  authMode: AuthMode;
  setAuthMode: (mode: AuthMode) => void;

  activeView: GameView;
  setActiveView: (view: GameView) => void;

  company: Company | null;
  setCompany: (company: Company) => void;

  departments: DepartmentData[];
  setDepartments: (departments: DepartmentData[]) => void;

  hasCompletedIntro: boolean;
  setHasCompletedIntro: (done: boolean) => void;

  projects: Project[];
  setProjects: (projects: Project[]) => void;
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  clearActiveProject: () => void;

  finance: FinanceOverview | null;
  setFinance: (finance: FinanceOverview) => void;

  chatMessages: ChatMessage[];
  addChatMessage: (message: ChatMessage) => void;
  setChatMessages: (messages: ChatMessage[]) => void;

  pendingDecisions: DirectorDecision[];
  addDecision: (decision: DirectorDecision) => void;
  resolveDecision: (id: string, optionId: string) => void;

  // Task notifications per department
  taskNotifications: Partial<Record<DepartmentType, OrchestratorTask[]>>;
  setTaskNotifications: (tasks: Partial<Record<DepartmentType, OrchestratorTask[]>>) => void;
  clearTaskNotification: (dept: DepartmentType) => void;
  isOrchestrating: boolean;
  setIsOrchestrating: (v: boolean) => void;

  activeBobbetjeChat: BobbetjeData | null;
  setActiveBobbetjeChat: (bobbetje: BobbetjeData | null) => void;

  /** Screen-coordinate anchor for positioning the chat popup next to a department */
  chatAnchor: { x: number; y: number; width: number; height: number; color: string } | null;
  setChatAnchor: (anchor: { x: number; y: number; width: number; height: number; color: string } | null) => void;

  showSalesChat: boolean;
  setShowSalesChat: (show: boolean) => void;
  showApiKeySetup: boolean;
  setShowApiKeySetup: (show: boolean) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;

  // Execution state
  executingProjectId: string | null;
  setExecutingProjectId: (id: string | null) => void;
  executionLog: ExecutionLogEntry[];
  addExecutionLog: (entry: ExecutionLogEntry) => void;
  clearExecutionLog: () => void;
  assembledHtml: string;
  setAssembledHtml: (html: string) => void;

  // Docs context loaded from server
  projectDocsContext: string;
  setProjectDocsContext: (ctx: string) => void;
  activeProjectSlug: string | null;
  setActiveProjectSlug: (slug: string | null) => void;

  // GitHub state
  githubCloneStatus: 'idle' | 'cloning' | 'analyzing' | 'ready' | 'error';
  setGithubCloneStatus: (status: 'idle' | 'cloning' | 'analyzing' | 'ready' | 'error') => void;
  githubRepoContext: {
    summary: string;
    techStack: string[];
    fileTree: string[];
    readme: string | null;
  } | null;
  setGithubRepoContext: (ctx: { summary: string; techStack: string[]; fileTree: string[]; readme: string | null; } | null) => void;
  hasGitHubToken: boolean;
  setHasGitHubToken: (has: boolean) => void;

  pendingDiffs: GitHubFileChange[];
  addPendingDiffs: (diffs: GitHubFileChange[]) => void;
  clearPendingDiffs: () => void;
  diffReviewVisible: boolean;
  setDiffReviewVisible: (visible: boolean) => void;
  taskChats: Record<string, ChatMessage[]>;
  addTaskChatMessage: (taskId: string, message: ChatMessage) => void;

  feedbackMode: boolean;
  setFeedbackMode: (mode: boolean) => void;
  prBranchName: string | null;
  setPrBranchName: (name: string | null) => void;
  deployPreviewUrl: string | null;
  setDeployPreviewUrl: (url: string | null) => void;

  codebaseIndex: CodebaseIndex | null;
  indexEnrichmentStatus: 'none' | 'static' | 'enriching' | 'complete';
  setCodebaseIndex: (index: CodebaseIndex | null) => void;
  setIndexEnrichmentStatus: (status: 'none' | 'static' | 'enriching' | 'complete') => void;

  projectThreadMap: ThreadMap | null;
  setProjectThreadMap: (map: ThreadMap | null) => void;

  deepLinkDepartment: DepartmentType | null;
  setDeepLinkDepartment: (dept: DepartmentType | null) => void;

  // Live orchestration state
  orchestratingProjectId: string | null;
  setOrchestratingProjectId: (id: string | null) => void;
  orchestrationMessages: import('@/lib/types').ChatMessage[];
  addOrchestrationMessages: (msgs: import('@/lib/types').ChatMessage[]) => void;
  clearOrchestrationMessages: () => void;

  // Task + project update helpers
  updateTaskStatus: (taskId: string, status: string, output?: import('@/lib/types').TaskOutput) => void;
  updateProjectStatus: (projectId: string, status: string) => void;
  updateProjectDeliverables: (projectId: string, deliverables: import('@/lib/types').ProjectDeliverables) => void;

  loadFromLocal: () => void;
  loadProjectsFromLocal: () => void;
  persistToLocal: () => void;
  syncToServer: () => Promise<void>;
}

/** Convert Zustand DepartmentData back to LocalDepartment for persistence */
function toLocalDepartment(dept: DepartmentData): LocalDepartment {
  return {
    id: dept.id,
    companyId: 'guest-company',
    type: dept.type,
    status: dept.status,
    positionX: dept.positionX,
    positionY: dept.positionY,
    floor: dept.floor,
    bobbetjes: dept.bobbetjes.map((b) => ({
      id: b.id,
      departmentId: b.departmentId,
      name: b.name,
      spriteConfig: {
        hair_color: b.spriteConfig.hairColor,
        clothing_color: b.spriteConfig.clothingColor,
        accessory: b.spriteConfig.accessoryType,
        hair_style: b.spriteConfig.hairStyle,
      },
      mood: b.mood,
      experience: 0,
      level: b.level,
      productivity: b.productivity,
      llmProvider: b.llmProvider as LocalBobbetje['llmProvider'],
      tasksCompleted: 0,
    })),
  };
}

function persistIfGuest(state: GameState) {
  if (state.authMode !== 'guest' || !state.company) return;
  persistLocal(state);
}

// Persist regardless of auth mode — used for projects so that a logged-in
// user's in-flight local state still survives a refresh (the kantoor page
// merges DB projects with local-only ones on reload).
function persistLocal(state: GameState) {
  if (!state.company) return;
  const existing = loadGameState();
  const localState: LocalGameState = {
    company: {
      name: state.company.name,
      level: state.company.level,
      experience: state.company.experience,
      reputation: state.company.reputation,
      buildingLevel: state.company.buildingLevel,
    },
    departments: state.departments.map(toLocalDepartment),
    projects: state.projects.map((p) => ({
      ...p,
      tasks: p.tasks.map((t) => ({ ...t })),
    })),
    chatHistory: existing?.chatHistory ?? {},
    achievements: existing?.achievements ?? [],
    hasCompletedIntro: state.hasCompletedIntro,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  saveGameState(localState);
}

export const useGameStore = create<GameState>((set, get) => ({
  authMode: 'guest',
  setAuthMode: (mode) => set({ authMode: mode }),

  activeView: 'kantoor',
  setActiveView: (view) => set({ activeView: view }),

  company: null,
  setCompany: (company) => {
    set({ company });
    persistIfGuest(get());
  },

  departments: [],
  setDepartments: (departments) => {
    set({ departments });
    persistIfGuest(get());
  },

  hasCompletedIntro: false,
  setHasCompletedIntro: (done) => set({ hasCompletedIntro: done }),

  projects: [],
  setProjects: (projects) => {
    set({ projects });
    persistLocal(get());
  },
  activeProjectId: null,
  setActiveProjectId: (id) => set({ activeProjectId: id }),
  clearActiveProject: () => set({ activeProjectId: null }),

  finance: null,
  setFinance: (finance) => set({ finance }),

  chatMessages: [],
  addChatMessage: (message) => {
    set((state) => ({ chatMessages: [...state.chatMessages, message] }));
    persistIfGuest(get());
  },
  setChatMessages: (messages) => set({ chatMessages: messages }),

  pendingDecisions: [],
  addDecision: (decision) =>
    set((state) => ({
      pendingDecisions: [...state.pendingDecisions, decision],
    })),
  resolveDecision: (id, optionId) =>
    set((state) => ({
      pendingDecisions: state.pendingDecisions.map((d) =>
        d.id === id
          ? { ...d, resolvedAt: new Date(), chosenOptionId: optionId }
          : d,
      ),
    })),

  taskNotifications: {},
  setTaskNotifications: (tasks) => set({ taskNotifications: tasks }),
  clearTaskNotification: (dept) =>
    set((state) => {
      const next = { ...state.taskNotifications };
      delete next[dept];
      return { taskNotifications: next };
    }),
  isOrchestrating: false,
  setIsOrchestrating: (v) => set({ isOrchestrating: v }),

  activeBobbetjeChat: null,
  setActiveBobbetjeChat: (bobbetje) => set({ activeBobbetjeChat: bobbetje }),

  chatAnchor: null,
  setChatAnchor: (anchor) => set({ chatAnchor: anchor }),

  showSalesChat: false,
  setShowSalesChat: (show) => set({ showSalesChat: show }),
  showApiKeySetup: false,
  setShowApiKeySetup: (show) => set({ showApiKeySetup: show }),
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),

  // Execution state
  executingProjectId: null,
  setExecutingProjectId: (id) => set({ executingProjectId: id }),
  executionLog: [],
  addExecutionLog: (entry) =>
    set((state) => ({ executionLog: [...state.executionLog, entry] })),
  clearExecutionLog: () => set({ executionLog: [] }),
  assembledHtml: '',
  setAssembledHtml: (html) => set({ assembledHtml: html }),

  projectDocsContext: '',
  setProjectDocsContext: (ctx) => set({ projectDocsContext: ctx }),
  activeProjectSlug: null,
  setActiveProjectSlug: (slug) => set({ activeProjectSlug: slug }),

  githubCloneStatus: 'idle',
  setGithubCloneStatus: (status) => set({ githubCloneStatus: status }),
  githubRepoContext: null,
  setGithubRepoContext: (ctx) => set({ githubRepoContext: ctx }),
  hasGitHubToken: false,
  setHasGitHubToken: (has) => set({ hasGitHubToken: has }),

  pendingDiffs: [],
  addPendingDiffs: (diffs) => set((state) => ({ pendingDiffs: [...state.pendingDiffs, ...diffs] })),
  clearPendingDiffs: () => set({ pendingDiffs: [] }),
  diffReviewVisible: false,
  setDiffReviewVisible: (visible) => set({ diffReviewVisible: visible }),
  taskChats: {},
  addTaskChatMessage: (taskId, message) =>
    set((state) => ({
      taskChats: { ...state.taskChats, [taskId]: [...(state.taskChats[taskId] ?? []), message] },
    })),

  feedbackMode: false,
  setFeedbackMode: (mode) => set({ feedbackMode: mode }),
  prBranchName: null,
  setPrBranchName: (name) => set({ prBranchName: name }),
  deployPreviewUrl: null,
  setDeployPreviewUrl: (url) => set({ deployPreviewUrl: url }),

  codebaseIndex: null,
  indexEnrichmentStatus: 'none' as const,
  setCodebaseIndex: (index) => set({ codebaseIndex: index }),
  setIndexEnrichmentStatus: (status) => set({ indexEnrichmentStatus: status }),

  projectThreadMap: null,
  setProjectThreadMap: (map) => set({ projectThreadMap: map }),

  deepLinkDepartment: null,
  setDeepLinkDepartment: (dept) => set({ deepLinkDepartment: dept }),

  // Live orchestration state
  orchestratingProjectId: null,
  setOrchestratingProjectId: (id) => set({ orchestratingProjectId: id }),
  orchestrationMessages: [],
  addOrchestrationMessages: (msgs) =>
    set((state) => ({
      orchestrationMessages: [...state.orchestrationMessages, ...msgs],
    })),
  clearOrchestrationMessages: () => set({ orchestrationMessages: [] }),

  updateTaskStatus: (taskId, status, output) => {
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        tasks: p.tasks.map((t) =>
          t.id === taskId ? { ...t, status: status as Project['tasks'][number]['status'], ...(output ? { output } : {}) } : t,
        ),
      })),
    }));
    persistIfGuest(get());
  },

  updateProjectStatus: (projectId, status) => {
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === projectId ? { ...p, status: status as Project['status'] } : p,
      ),
    }));
    persistIfGuest(get());
  },

  updateProjectDeliverables: (projectId, deliverables) => {
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === projectId ? { ...p, deliverables } : p,
      ),
    }));
    persistIfGuest(get());
  },

  loadFromLocal: () => {
    const state = loadGameState();
    if (!state) return;

    // Migration: if hasCompletedIntro is missing, this is old state — reset
    if (state.hasCompletedIntro === undefined) {
      return; // caller should call initGuestState() instead
    }

    set({
      company: {
        id: 'guest-company',
        name: state.company.name,
        level: state.company.level,
        experience: state.company.experience,
        reputation: state.company.reputation,
        buildingLevel: state.company.buildingLevel,
        buildingLayout: {},
      },
      departments: state.departments.map(toPhaserDepartment),
      hasCompletedIntro: state.hasCompletedIntro,
      projects: state.projects.map((p) => ({
        ...p,
        status: p.status as Project['status'],
        tasks: p.tasks.map((t) => ({
          ...t,
          status: t.status as Project['tasks'][number]['status'],
        })),
      })),
    });
  },

  loadProjectsFromLocal: () => {
    const state = loadGameState();
    if (!state) return;
    if (state.projects.length === 0) return;
    set({
      projects: state.projects.map((p) => ({
        ...p,
        status: p.status as Project['status'],
        tasks: p.tasks.map((t) => ({
          ...t,
          status: t.status as Project['tasks'][number]['status'],
        })),
      })),
    });
  },

  persistToLocal: () => {
    persistIfGuest(get());
  },

  syncToServer: async () => {
    const state = get();
    if (!state.company) return;
    // When a guest logs in, upload their local state to the server
    try {
      await fetch('/api/game/state', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('bobbetjes_token') ?? ''}`,
        },
        body: JSON.stringify({
          company: state.company,
          projects: state.projects,
        }),
      });
    } catch {
      // Server sync failed — state remains local
    }
  },
}));
