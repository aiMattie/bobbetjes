'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/stores/gameStore';
import BobbetteChat from '@/components/chat/BobbetteChat';
import BobbetjeChat from '@/components/chat/BobbetjeChat';
import KanbanBoard from '@/components/kanban/KanbanBoard';
import FinanceDashboard from '@/components/dashboard/FinanceDashboard';
import ProjectProgress from '@/components/dashboard/ProjectProgress';
import ApiKeySetup from '@/components/settings/ApiKeySetup';
import TopBar from '@/components/layout/TopBar';
import BottomBar from '@/components/layout/BottomBar';
import { useRouter } from 'next/navigation';
import { getAuthMode, initGuestState, saveGameState, loadGameState, clearGameState } from '@/lib/localGameState';
import type { GameState, BobbetjeData } from '@/game/types';
import { DEPARTMENT_COLORS, GAME_EVENTS } from '@/game/types';
import type { DepartmentType } from '@/lib/types';
import type { ChatAction } from '@/lib/chatActions';
import TaskNotification from '@/components/game/TaskNotification';
import WebshopPreview from '@/components/preview/WebshopPreview';
import { GameManager } from '@/game/GameManager';
import ProjectenOverview from '@/components/projects/ProjectenOverview';

const GameCanvas = dynamic(() => import('@/components/game/GameCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-wit">
      <span className="font-[family-name:var(--font-title)] text-xs text-paars animate-pulse">
        ★ Laden... ★
      </span>
    </div>
  ),
});

export default function KantoorPage() {
  const activeView = useGameStore((s) => s.activeView);
  const setActiveView = useGameStore((s) => s.setActiveView);
  const showSalesChat = useGameStore((s) => s.showSalesChat);
  const setShowSalesChat = useGameStore((s) => s.setShowSalesChat);
  const setCompany = useGameStore((s) => s.setCompany);
  const setIsLoading = useGameStore((s) => s.setIsLoading);
  const setAuthMode = useGameStore((s) => s.setAuthMode);
  const loadFromLocal = useGameStore((s) => s.loadFromLocal);
  const loadProjectsFromLocal = useGameStore((s) => s.loadProjectsFromLocal);
  const company = useGameStore((s) => s.company);
  const departments = useGameStore((s) => s.departments);
  const hasCompletedIntro = useGameStore((s) => s.hasCompletedIntro);
  const setHasCompletedIntro = useGameStore((s) => s.setHasCompletedIntro);
  const projects = useGameStore((s) => s.projects);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const finance = useGameStore((s) => s.finance);
  const setProjects = useGameStore((s) => s.setProjects);
  const activeBobbetjeChat = useGameStore((s) => s.activeBobbetjeChat);
  const setActiveBobbetjeChat = useGameStore((s) => s.setActiveBobbetjeChat);
  const showApiKeySetup = useGameStore((s) => s.showApiKeySetup);
  const setShowApiKeySetup = useGameStore((s) => s.setShowApiKeySetup);
  const taskNotifications = useGameStore((s) => s.taskNotifications);
  const clearTaskNotification = useGameStore((s) => s.clearTaskNotification);

  const setActiveProjectId = useGameStore((s) => s.setActiveProjectId);
  const setOrchestratingProjectId = useGameStore((s) => s.setOrchestratingProjectId);
  const chatAnchor = useGameStore((s) => s.chatAnchor);
  const setChatAnchor = useGameStore((s) => s.setChatAnchor);

  const deepLinkDepartment = useGameStore((s) => s.deepLinkDepartment);
  const setDeepLinkDepartment = useGameStore((s) => s.setDeepLinkDepartment);

  const router = useRouter();
  const [showMobileWarning, setShowMobileWarning] = useState(false);

  // Sync URL with active project/view so the page is refreshable
  useEffect(() => {
    let path = '/kantoor';
    if (activeProjectId) {
      path = `/kantoor/p/${activeProjectId}`;
      if (activeView !== 'kantoor') {
        path += `/${activeView}`;
      }
    }
    if (window.location.pathname !== path) {
      window.history.replaceState(null, '', path);
    }
  }, [activeProjectId, activeView]);

  // Auto-discover active orchestrations (e.g. started via the bobbetjes CLI)
  // so live chat + terminal windows appear without user interaction.
  useEffect(() => {
    if (!company) return;
    const token = localStorage.getItem('bobbetjes_token');
    if (!token) return;

    let cancelled = false;
    let projectFetched = false;

    const discover = async () => {
      try {
        const res = await fetch('/api/orchestrate/workspaces', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          workspaces: Array<{ projectId: string; phase: string | null }>;
        };
        const active = data.workspaces.find(
          (w) => w.phase && w.phase !== 'completed' && w.phase !== 'error',
        );
        if (!active || cancelled) return;

        const state = useGameStore.getState();
        const current = state.activeProjectId;
        const shouldAdopt = !current || current === active.projectId;
        if (!shouldAdopt) return;

        if (!state.projects.some((p) => p.id === active.projectId) && !projectFetched) {
          projectFetched = true;
          try {
            const projRes = await fetch(`/api/projects/${active.projectId}/public`);
            if (projRes.ok && !cancelled) {
              const projData = await projRes.json();
              if (projData?.project) {
                const latest = useGameStore.getState().projects;
                if (!latest.some((p) => p.id === projData.project.id)) {
                  useGameStore.getState().setProjects([...latest, projData.project]);
                }
              }
            }
          } catch {
            /* best-effort */
          }
        }

        if (useGameStore.getState().activeProjectId !== active.projectId) {
          setActiveProjectId(active.projectId);
        }
        if (useGameStore.getState().orchestratingProjectId !== active.projectId) {
          setOrchestratingProjectId(active.projectId);
        }
      } catch {
        /* ignore */
      }
    };

    discover();
    const interval = setInterval(discover, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [company, setActiveProjectId, setOrchestratingProjectId]);

  // Detect mobile/small screens - only show warning once
  useEffect(() => {
    const hasSeenWarning = localStorage.getItem('bobbetjes-mobile-warning-seen');
    const check = () => {
      if (window.innerWidth < 768 && !hasSeenWarning) {
        setShowMobileWarning(true);
      }
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Build Phaser GameState from Zustand store
  const phaserGameState = useMemo<GameState | undefined>(() => {
    if (!company) return undefined;
    return {
      company: {
        id: company.id,
        name: company.name,
        level: company.level,
        reputation: company.reputation,
        buildingLevel: company.buildingLevel,
      },
      departments,
    };
  }, [company, departments]);

  useEffect(() => {
    const requireLogin = process.env.NEXT_PUBLIC_REQUIRE_LOGIN === 'true';
    const mode = getAuthMode();

    // Login-only mode: redirect unauthenticated users
    if (requireLogin && mode !== 'logged_in') {
      const token = typeof window !== 'undefined' ? localStorage.getItem('bobbetjes_token') : null;
      if (!token) {
        router.replace('/login');
        return;
      }
    }

    setAuthMode(mode);

    if (mode === 'guest') {
      // Load state from localStorage — migration check
      const existing = loadGameState();
      if (!existing || existing.hasCompletedIntro === undefined) {
        initGuestState();
      }
      loadFromLocal();
      setIsLoading(false);
    } else {
      // Logged in: load from API, fall back to local state
      async function fetchState() {
        setIsLoading(true);
        const token = localStorage.getItem('bobbetjes_token') ?? '';
        const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
        try {
          const res = await fetch('/api/game/state', { headers: authHeaders });
          if (res.ok) {
            const data = await res.json();
            if (data.company) setCompany(data.company);
            if (data.departments) {
              const { setDepartments } = useGameStore.getState();
              setDepartments(data.departments);
            }
            // Load projects from DB (includes Slack-created projects)
            if (token) {
              try {
                const projRes = await fetch('/api/projects', { headers: authHeaders });
                if (projRes.ok) {
                  const projData = await projRes.json();
                  if (projData.projects?.length > 0) {
                    // Merge DB projects with any local-only projects
                    loadProjectsFromLocal();
                    const localProjects = useGameStore.getState().projects;
                    const dbIds = new Set(projData.projects.map((p: { id: string }) => p.id));
                    const localOnly = localProjects.filter((p) => !dbIds.has(p.id));
                    setProjects([...projData.projects, ...localOnly]);
                  } else {
                    loadProjectsFromLocal();
                  }
                } else {
                  loadProjectsFromLocal();
                }
              } catch {
                loadProjectsFromLocal();
              }
            } else {
              loadProjectsFromLocal();
            }
          } else {
            const existing = loadGameState();
            if (!existing) initGuestState();
            loadFromLocal();
          }
        } catch {
          const existing = loadGameState();
          if (!existing) initGuestState();
          loadFromLocal();
        } finally {
          setIsLoading(false);
        }
      }
      fetchState();
    }
  }, [setCompany, setIsLoading, setAuthMode, loadFromLocal, loadProjectsFromLocal, setProjects, router]);

  // Auto-open Bobbette chat once the Phaser scene is ready (every page load)
  const hasAutoOpened = useRef(false);
  useEffect(() => {
    if (!company || !activeProjectId) return;

    const openChat = () => {
      if (hasAutoOpened.current) return;
      hasAutoOpened.current = true;
      // Small delay so departments have rendered their screen rects
      setTimeout(() => {
        setShowSalesChat(true);
        const deptRect = GameManager.getDepartmentScreenRect('dept-sales');
        const dept = departments.find((d) => d.type === 'sales');
        const deptColor = dept ? (DEPARTMENT_COLORS[dept.type] ?? '#7C3AED') : '#FF6B9D';
        if (deptRect) {
          setChatAnchor({ ...deptRect, color: deptColor });
        }
      }, 300);
    };

    // Listen for scene ready (fires immediately if already ready)
    GameManager.on(GAME_EVENTS.SCENE_READY, openChat);
    return () => GameManager.off(GAME_EVENTS.SCENE_READY, openChat);
  }, [company, activeProjectId, setShowSalesChat, setChatAnchor, departments]);

  // Handle deep link department navigation
  useEffect(() => {
    if (!deepLinkDepartment || !activeProjectId) return;

    const openDeptChat = () => {
      const dept = departments.find((d) => d.type === deepLinkDepartment);
      if (!dept) {
        setDeepLinkDepartment(null);
        return;
      }

      const deptRect = GameManager.getDepartmentScreenRect(dept.id);
      const deptColor = DEPARTMENT_COLORS[dept.type] ?? '#7C3AED';

      if (dept.type === 'sales') {
        setShowSalesChat(true);
      } else if (dept.bobbetjes.length > 0) {
        setActiveBobbetjeChat(dept.bobbetjes[0]);
      }

      if (deptRect) {
        setChatAnchor({ ...deptRect, color: deptColor });
      }

      setDeepLinkDepartment(null);
    };

    const timer = setTimeout(openDeptChat, 500);
    return () => clearTimeout(timer);
  }, [deepLinkDepartment, activeProjectId, departments, setDeepLinkDepartment, setShowSalesChat, setActiveBobbetjeChat, setChatAnchor]);

  const handleChatAction = useCallback((action: ChatAction) => {
    setActiveProjectId(action.projectId);
    if (action.view) {
      setActiveView(action.view);
    }
    if (action.department) {
      setDeepLinkDepartment(action.department);
    }
  }, [setActiveProjectId, setActiveView, setDeepLinkDepartment]);

  const handleBobbetjeClick = (bobbetje: BobbetjeData) => {
    // Compute anchor rect for the department this bobbetje belongs to
    const deptRect = GameManager.getDepartmentScreenRect(bobbetje.departmentId);
    const dept = departments.find((d) => d.id === bobbetje.departmentId);
    const deptColor = dept ? (DEPARTMENT_COLORS[dept.type] ?? '#7C3AED') : '#7C3AED';

    if (bobbetje.id === 'bobbetje-bobbette') {
      setActiveBobbetjeChat(null);
      const opening = !showSalesChat;
      setShowSalesChat(opening);
      setChatAnchor(opening && deptRect ? { ...deptRect, color: deptColor } : null);
      return;
    }
    if (showSalesChat) setShowSalesChat(false);

    const toggling = activeBobbetjeChat?.id === bobbetje.id;
    setActiveBobbetjeChat(toggling ? null : bobbetje);
    setChatAnchor(!toggling && deptRect ? { ...deptRect, color: deptColor } : null);
  };

  const handleReset = () => {
    clearGameState();
    initGuestState();
    loadFromLocal();
    setShowSalesChat(false);
    setActiveBobbetjeChat(null);
    setChatAnchor(null);
    setHasCompletedIntro(false);
    setActiveView('kantoor');
    window.location.reload();
  };

  const handleCloseBobbetteChat = () => {
    setShowSalesChat(false);
    setChatAnchor(null);
    if (!hasCompletedIntro) {
      setHasCompletedIntro(true);
      // Persist to localStorage
      const state = loadGameState();
      if (state) {
        state.hasCompletedIntro = true;
        saveGameState(state);
      }
    }
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Top bar */}
      {company && (
        <TopBar
          companyName={company.name}
          reputation={company.reputation}
          buildingLevel={company.buildingLevel}
          onReset={handleReset}
        />
      )}

      {/* View content */}
      <div className="flex-1 overflow-hidden relative">
      {!activeProjectId && activeView === 'kantoor' && (
        <ProjectenOverview />
      )}

      {activeProjectId && activeView === 'kantoor' && (
        <GameCanvas
          gameState={phaserGameState}
          onBobbetjeClick={handleBobbetjeClick}
        />
      )}

      {activeView === 'kanban' && (
        <KanbanBoard
          tasks={activeProjectId
            ? (projects.find((p) => p.id === activeProjectId)?.tasks ?? [])
            : projects.flatMap((p) => p.tasks)
          }
          bobbetjes={[]}
          onTaskMove={() => {}}
        />
      )}

      {activeView === 'finance' && finance && (
        <FinanceDashboard finance={finance} />
      )}

      {activeView === 'finance' && !finance && (
        <div className="flex items-center justify-center h-full">
          <span className="font-[family-name:var(--font-game)] text-2xl text-foreground/40">
            Nog geen financiele gegevens beschikbaar
          </span>
        </div>
      )}

      {activeView === 'dashboard' && (
        <div className="p-6 space-y-4 overflow-y-auto h-full">
          <h2 className="font-[family-name:var(--font-title)] text-sm text-paars">
            ★ Project Dashboard ★
          </h2>
          {projects.length > 0 ? (
            projects.map((p) => <ProjectProgress key={p.id} project={p} />)
          ) : (
            <div className="flex items-center justify-center h-64">
              <span className="font-[family-name:var(--font-game)] text-2xl text-foreground/40">
                Nog geen projecten gestart
              </span>
            </div>
          )}
        </div>
      )}

      {activeView === 'resultaat' && (
        <WebshopPreview />
      )}

      {activeView === 'instellingen' && (
        <div className="flex flex-col items-center justify-center h-full gap-4">
          <span className="font-[family-name:var(--font-game)] text-2xl text-foreground/60">
            ★ Instellingen ★
          </span>
          <button
            onClick={() => setShowApiKeySetup(true)}
            className="rounded-[8px] border-2 border-paars/30 bg-paars/5 px-6 py-3 font-[family-name:var(--font-game)] text-xl text-paars hover:bg-paars/15 cursor-pointer transition-colors"
          >
            API Keys Instellen
          </button>
        </div>
      )}

      {activeView === 'team' && (
        <div className="flex items-center justify-center h-full">
          <span className="font-[family-name:var(--font-game)] text-2xl text-foreground/40">
            Teamoverzicht komt binnenkort...
          </span>
        </div>
      )}

      {activeView === 'chat' && (
        <div className="flex items-center justify-center h-full">
          <span className="font-[family-name:var(--font-game)] text-2xl text-foreground/40">
            Chat overzicht komt binnenkort...
          </span>
        </div>
      )}



      </div>

      {/* Bottom navigation bar */}
      <BottomBar activeView={activeView} onViewChange={setActiveView} />

      {/* Task notification badges — show when orchestrator has distributed tasks */}
      {Object.keys(taskNotifications).length > 0 && activeView === 'kantoor' && (
        <div className="fixed z-30 bottom-20 left-4 right-4 flex flex-wrap gap-2 justify-center pointer-events-none">
          <AnimatePresence>
            {(Object.entries(taskNotifications) as [DepartmentType, typeof taskNotifications[DepartmentType]][]).map(
              ([dept, tasks]) =>
                tasks &&
                tasks.length > 0 && (
                  <div key={dept} className="pointer-events-auto">
                    <TaskNotification
                      departmentType={dept}
                      tasks={tasks}
                      autoCollapseDelay={5000}
                      onDismiss={() => clearTaskNotification(dept)}
                    />
                  </div>
                ),
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Bobbette chat popup */}
      <AnimatePresence>
        {showSalesChat && (
          <BobbetteChat onClose={handleCloseBobbetteChat} anchorRect={chatAnchor} onAction={handleChatAction} />
        )}
      </AnimatePresence>

      {/* Generic bobbetje chat popup */}
      <AnimatePresence>
        {activeBobbetjeChat && (
          <BobbetjeChat
            key={activeBobbetjeChat.id}
            bobbetjeData={activeBobbetjeChat}
            onClose={() => { setActiveBobbetjeChat(null); setChatAnchor(null); }}
            anchorRect={chatAnchor}
            onAction={handleChatAction}
          />
        )}
      </AnimatePresence>

      {/* API Key Setup modal */}
      <AnimatePresence>
        {showApiKeySetup && (
          <ApiKeySetup onClose={() => setShowApiKeySetup(false)} />
        )}
      </AnimatePresence>

      {/* Mobile warning overlay */}
      {showMobileWarning && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-wit p-6 text-center">
          <span className="font-[family-name:var(--font-title)] text-2xl text-paars mb-4">
            ★ Bobbetjes ★
          </span>
          <p className="font-[family-name:var(--font-game)] text-xl text-foreground mb-2">
            Deze game is gemaakt voor desktop!
          </p>
          <p className="font-[family-name:var(--font-body)] text-base text-foreground/60 mb-6 max-w-xs">
            Open Bobbetjes op een computer of maak je browservenster groter voor de beste ervaring.
          </p>
          <button
            onClick={() => {
              localStorage.setItem('bobbetjes-mobile-warning-seen', 'true');
              setShowMobileWarning(false);
            }}
            className="rounded-[8px] border-2 border-paars/30 bg-paars/5 px-6 py-2 font-[family-name:var(--font-game)] text-lg text-paars hover:bg-paars/15 cursor-pointer transition-colors"
          >
            Toch doorgaan
          </button>
        </div>
      )}

    </div>
  );
}
