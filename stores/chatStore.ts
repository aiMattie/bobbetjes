import { create } from 'zustand';
import type { ChatMessage, DirectorDecision, DepartmentType } from '@/lib/types';

interface ChatState {
  // State
  messages: ChatMessage[];
  activeChat: { type: 'department' | 'project' | 'general'; id: string } | null;
  pendingDecisions: DirectorDecision[];
  isSending: boolean;
  isTyping: boolean;

  // Message actions
  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  clearMessages: () => void;

  // Chat navigation
  openChat: (type: 'department' | 'project' | 'general', id: string) => void;
  closeChat: () => void;

  // Decision handling
  addDecision: (decision: DirectorDecision) => void;
  resolveDecision: (decisionId: string, chosenOptionId: string) => void;
  dismissDecision: (decisionId: string) => void;
  getPendingDecisionsByDepartment: (departmentType: DepartmentType) => DirectorDecision[];

  // UI state
  setSending: (sending: boolean) => void;
  setTyping: (typing: boolean) => void;

  // Reset
  reset: () => void;
}

const initialState = {
  messages: [] as ChatMessage[],
  activeChat: null as ChatState['activeChat'],
  pendingDecisions: [] as DirectorDecision[],
  isSending: false,
  isTyping: false,
};

export const useChatStore = create<ChatState>()((set, get) => ({
  ...initialState,

  // ─── Message Actions ─────────────────────────────────────────────────────

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  setMessages: (messages) => set({ messages }),

  clearMessages: () => set({ messages: [] }),

  // ─── Chat Navigation ────────────────────────────────────────────────────

  openChat: (type, id) => {
    set({ activeChat: { type, id }, messages: [] });
  },

  closeChat: () => set({ activeChat: null, messages: [] }),

  // ─── Decision Handling ───────────────────────────────────────────────────

  addDecision: (decision) =>
    set((state) => ({
      pendingDecisions: [...state.pendingDecisions, decision],
    })),

  resolveDecision: (decisionId, chosenOptionId) =>
    set((state) => ({
      pendingDecisions: state.pendingDecisions.map((d) =>
        d.id === decisionId
          ? { ...d, resolvedAt: new Date(), chosenOptionId }
          : d,
      ),
    })),

  dismissDecision: (decisionId) =>
    set((state) => ({
      pendingDecisions: state.pendingDecisions.filter((d) => d.id !== decisionId),
    })),

  getPendingDecisionsByDepartment: (departmentType) => {
    const { pendingDecisions } = get();
    return pendingDecisions.filter(
      (d) => d.departmentType === departmentType && d.resolvedAt === null,
    );
  },

  // ─── UI State ────────────────────────────────────────────────────────────

  setSending: (sending) => set({ isSending: sending }),

  setTyping: (typing) => set({ isTyping: typing }),

  reset: () => set(initialState),
}));
