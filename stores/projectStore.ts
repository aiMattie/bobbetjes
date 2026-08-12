import { create } from 'zustand';
import type { Project, Task, ProjectStatus, TaskStatus } from '@/lib/types';

interface ProjectState {
  // State
  projects: Project[];
  activeProjectId: string | null;
  isLoading: boolean;

  // Project actions
  setProjects: (projects: Project[]) => void;
  addProject: (project: Project) => void;
  setActiveProject: (id: string | null) => void;
  updateProjectStatus: (id: string, status: ProjectStatus) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  removeProject: (id: string) => void;

  // Task actions
  addTask: (projectId: string, task: Task) => void;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  assignTask: (taskId: string, bobbetjeId: string | null) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  removeTask: (taskId: string) => void;

  // Derived helpers
  getActiveProject: () => Project | undefined;
  getProjectTasks: (projectId: string) => Task[];

  // Reset
  reset: () => void;
}

const initialState = {
  projects: [] as Project[],
  activeProjectId: null as string | null,
  isLoading: false,
};

export const useProjectStore = create<ProjectState>()((set, get) => ({
  ...initialState,

  // ─── Project Actions ─────────────────────────────────────────────────────

  setProjects: (projects) => set({ projects }),

  addProject: (project) =>
    set((state) => ({
      projects: [...state.projects, project],
    })),

  setActiveProject: (id) => set({ activeProjectId: id }),

  updateProjectStatus: (id, status) =>
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, status } : p,
      ),
    })),

  updateProject: (id, updates) =>
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === id ? { ...p, ...updates } : p,
      ),
    })),

  removeProject: (id) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      activeProjectId: state.activeProjectId === id ? null : state.activeProjectId,
    })),

  // ─── Task Actions ────────────────────────────────────────────────────────

  addTask: (projectId, task) =>
    set((state) => ({
      projects: state.projects.map((p) =>
        p.id === projectId ? { ...p, tasks: [...p.tasks, task] } : p,
      ),
    })),

  updateTaskStatus: (taskId, status) =>
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        tasks: p.tasks.map((t) =>
          t.id === taskId ? { ...t, status } : t,
        ),
      })),
    })),

  assignTask: (taskId, bobbetjeId) =>
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        tasks: p.tasks.map((t) =>
          t.id === taskId ? { ...t, bobbetjeId } : t,
        ),
      })),
    })),

  updateTask: (taskId, updates) =>
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        tasks: p.tasks.map((t) =>
          t.id === taskId ? { ...t, ...updates } : t,
        ),
      })),
    })),

  removeTask: (taskId) =>
    set((state) => ({
      projects: state.projects.map((p) => ({
        ...p,
        tasks: p.tasks.filter((t) => t.id !== taskId),
      })),
    })),

  // ─── Derived Helpers ─────────────────────────────────────────────────────

  getActiveProject: () => {
    const { projects, activeProjectId } = get();
    return projects.find((p) => p.id === activeProjectId);
  },

  getProjectTasks: (projectId) => {
    const { projects } = get();
    const project = projects.find((p) => p.id === projectId);
    return project?.tasks ?? [];
  },

  reset: () => set(initialState),
}));
