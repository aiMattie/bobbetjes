'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { conversationLogger } from '@/lib/conversationLogger';
import ChatPopup from '@/components/chat/ChatPopup';
import GitHubRepoLoader from '@/components/github/GitHubRepoLoader';
import type { ChatMessage, Project, Task, TaskStatus } from '@/lib/types';
import { hasAnyKey, getPreferredProvider } from '@/lib/llmKeys';
import { chatWithLLM } from '@/lib/llmClient';
import { indexToPrompt } from '@/lib/githubAnalyzer';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';
import { useGameStore } from '@/stores/gameStore';
import { detectChatActions } from '@/lib/chatActions';
import type { ChatAction } from '@/lib/chatActions';
import { v4 as uuid } from 'uuid';
import { useRuntimePrompt } from '@/hooks/useRuntimePrompt';
import { BOBBETTE_INTAKE_PROMPT } from '@/lib/promptRegistry';

interface BobbetteChatProps {
  onClose: () => void;
  anchorRect?: { x: number; y: number; width: number; height: number } | null;
  onAction?: (action: ChatAction) => void;
}


function getInitialMessages(activeProjectName?: string): ChatMessage[] {
  if (activeProjectName) {
    return [
      {
        id: 'bobbette-intro-1',
        role: 'assistant',
        content: `Hallo! \u2605 Welkom terug bij Bobbetjes B.V.!`,
        bobbetjeName: 'Bobbette',
        bobbetjeDepartment: 'sales',
        timestamp: new Date(),
      },
      {
        id: 'bobbette-intro-2',
        role: 'assistant',
        content: `Ik zie dat je werkt aan \u201c${activeProjectName}\u201d \u2605 Wat wil je eraan doen?`,
        bobbetjeName: 'Bobbette',
        bobbetjeDepartment: 'sales',
        timestamp: new Date(),
      },
    ];
  }
  return [
    {
      id: 'bobbette-intro-1',
      role: 'assistant',
      content: 'Hallo! \u2605 Welkom bij Bobbetjes B.V.!',
      bobbetjeName: 'Bobbette',
      bobbetjeDepartment: 'sales',
      timestamp: new Date(),
    },
    {
      id: 'bobbette-intro-2',
      role: 'assistant',
      content: 'Ik ben Bobbette, wat kan ik voor je doen?',
      bobbetjeName: 'Bobbette',
      bobbetjeDepartment: 'sales',
      timestamp: new Date(),
    },
  ];
}

/** Minimum user messages before "Start Project" button appears */
const MIN_MESSAGES_FOR_PROJECT = 2;

export default function BobbetteChat({ onClose, anchorRect, onAction }: BobbetteChatProps) {
  const setShowApiKeySetup = useGameStore((s) => s.setShowApiKeySetup);
  const setIsOrchestrating = useGameStore((s) => s.setIsOrchestrating);
  const isOrchestrating = useGameStore((s) => s.isOrchestrating);
  const projects = useGameStore((s) => s.projects);
  const setExecutingProjectId = useGameStore((s) => s.setExecutingProjectId);
  const orchestratingProjectId = useGameStore((s) => s.orchestratingProjectId);
  const setOrchestratingProjectId = useGameStore((s) => s.setOrchestratingProjectId);
  const orchestrationMessages = useGameStore((s) => s.orchestrationMessages);
  const clearOrchestrationMessages = useGameStore((s) => s.clearOrchestrationMessages);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const setActiveProjectId = useGameStore((s) => s.setActiveProjectId);
  const setProjects = useGameStore((s) => s.setProjects);
  const activeProjectForIntro = activeProjectId ? projects.find((p) => p.id === activeProjectId) : null;

  // localStorage persistence for chat messages
  const storageKey = `bobbetjes_chat_${activeProjectId ?? 'general'}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === 'undefined') return getInitialMessages(activeProjectForIntro?.name);
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        return parsed.map((m) => ({ ...m, timestamp: new Date(m.timestamp) }));
      }
    } catch { /* ignore */ }
    return getInitialMessages(activeProjectForIntro?.name);
  });

  // Persist messages to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch { /* ignore quota errors */ }
  }, [messages, storageKey]);

  const [isTyping, setIsTyping] = useState(false);
  const [projectStarted, setProjectStarted] = useState(false);
  const authMode = useGameStore((s) => s.authMode);
  const [hasOAuth, setHasOAuth] = useState(false);
  const [showGitHubLoader, setShowGitHubLoader] = useState(false);
  const [githubRepoData, setGithubRepoData] = useState<{
    projectId: string;
    clonePath: string;
    owner: string;
    repo: string;
    branch: string;
    repoContext: { summary: string; techStack: string[]; fileTree: string[]; readme: string | null };
    codebaseIndex?: CodebaseIndex | null;
    isNewRepo?: boolean;
  } | null>(null);
  const hasGitHubToken = useGameStore((s) => s.hasGitHubToken);
  const codebaseIndex = useGameStore((s) => s.codebaseIndex);
  const setCodebaseIndex = useGameStore((s) => s.setCodebaseIndex);
  const setIndexEnrichmentStatus = useGameStore((s) => s.setIndexEnrichmentStatus);
  const [prInfo, setPrInfo] = useState<{ prUrl: string; prNumber: number; branchName: string; headSha: string } | null>(null);
  const [intakeThreadId, setIntakeThreadId] = useState<string>('');
  const bobbettePrompt = useRuntimePrompt('bobbette-intake', BOBBETTE_INTAKE_PROMPT);
  const [cliSessionId, setCliSessionId] = useState<string | undefined>();

  // New repo creation flow
  const [showRepoCreation, setShowRepoCreation] = useState(false);
  const [repoName, setRepoName] = useState('');
  const [repoOrg, setRepoOrg] = useState(''); // empty = personal account
  const [orgsData, setOrgsData] = useState<{ user: { login: string; avatar_url: string }; orgs: { login: string; avatar_url: string }[] } | null>(null);
  const [isCreatingRepo, setIsCreatingRepo] = useState(false);
  const [repoError, setRepoError] = useState('');
  const skipRepoRef = useRef(false);

  // Append orchestration status messages to chat
  const lastOrchMsgCountRef = useRef(0);
  useEffect(() => {
    if (orchestrationMessages.length > lastOrchMsgCountRef.current) {
      const newMsgs = orchestrationMessages.slice(lastOrchMsgCountRef.current);
      setMessages((prev) => [...prev, ...newMsgs]);
      lastOrchMsgCountRef.current = orchestrationMessages.length;
    }
  }, [orchestrationMessages]);

  const userMessageCount = messages.filter((m) => m.role === 'user').length;
  const showStartButton =
    userMessageCount >= MIN_MESSAGES_FOR_PROJECT &&
    !projectStarted &&
    !isOrchestrating;

  const handleStartProject = useCallback(async () => {
    // If GitHub linked and no repo loaded, offer to create a new repo
    if (hasGitHubToken && !githubRepoData && !showRepoCreation && !skipRepoRef.current) {
      const offerMsg: ChatMessage = {
        id: `bobbette-github-offer-${Date.now()}`,
        role: 'assistant',
        content: 'Je hebt GitHub gekoppeld! ★ Wil je dit project als een nieuwe GitHub repository aanmaken?',
        bobbetjeName: 'Bobbette',
        bobbetjeDepartment: 'sales',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, offerMsg]);
      setShowRepoCreation(true);

      // Pre-fill repo name from conversation
      const lastUserMsg = messages.filter((m) => m.role === 'user').pop();
      const slug = (lastUserMsg?.content ?? 'mijn-project')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40);
      setRepoName(slug);

      // Fetch orgs
      try {
        const token = localStorage.getItem('bobbetjes_token') ?? '';
        const res = await fetch('/api/github/orgs', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          setOrgsData(data);
        }
      } catch {
        // Orgs fetch failed — personal account only
      }

      return; // Don't start project yet — wait for user choice
    }

    setProjectStarted(true);
    setIsOrchestrating(true);

    // Bobbette natural language response
    const kickoffMsg: ChatMessage = {
      id: `bobbette-kickoff-${Date.now()}`,
      role: 'assistant',
      content: '\u2605 Ik ga dit in werking stellen! Projectnicus neemt het vanaf hier over en stuurt het team aan. Je kunt live meekijken!',
      bobbetjeName: 'Bobbette',
      bobbetjeDepartment: 'sales',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, kickoffMsg]);

    try {
      // Build conversation text
      const conversationText = messages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => `${m.bobbetjeName ?? 'Klant'}: ${m.content}`)
        .join('\n');

      const projectId = activeProjectId ?? `proj-${uuid()}`;

      // Persist the project to the store (localStorage in guest mode) so
      // the card survives refreshes even if the user hasn't pre-created one.
      let nextProjects = projects;
      if (!activeProjectId && !projects.some((p) => p.id === projectId)) {
        const newProject: Project = {
          id: projectId,
          companyId: 'guest-company',
          name: activeProjectForIntro?.name ?? 'Nieuw Project',
          description: activeProjectForIntro?.description ?? conversationText.slice(0, 200),
          status: 'in_progress',
          currentSprint: 1,
          totalSprints: null,
          budgetAllocated: null,
          budgetSpent: 0,
          clientRating: null,
          bugsTotal: 0,
          bugsResolved: 0,
          tasks: [],
          intakeConversation: conversationText,
          sourceType: githubRepoData ? 'github' : 'intake',
          ...(githubRepoData ? {
            githubUrl: `https://github.com/${githubRepoData.owner}/${githubRepoData.repo}`,
            githubOwner: githubRepoData.owner,
            githubRepo: githubRepoData.repo,
            githubBranch: githubRepoData.branch,
          } : {}),
        };
        nextProjects = [...projects, newProject];
        setProjects(nextProjects);
        setActiveProjectId(projectId);
      }

      // Plan the project in the browser using the klant's own LLM key. No
      // server-side agent is spawned — the executor runs client-side from here.
      const { analyzeProject, analyzeGitHubRepo } = await import('@/lib/orchestrator');
      const result = githubRepoData
        ? await analyzeGitHubRepo(
            { ...githubRepoData.repoContext, packageJson: null, keyFiles: [] },
            conversationText,
            githubRepoData.codebaseIndex ?? codebaseIndex ?? null,
          )
        : await analyzeProject(conversationText);

      const plannedTasks: Task[] = Object.values(result.tasksByDepartment)
        .flat()
        .map((t) => ({
          id: t.id,
          projectId,
          bobbetjeId: null,
          title: t.title,
          description: t.description,
          status: 'todo' as TaskStatus,
          sprint: 1,
          storyPoints: t.storyPoints,
          priority: t.priority,
          userStory: null,
        }));

      setProjects(
        nextProjects.map((p) =>
          p.id === projectId ? { ...p, tasks: plannedTasks, status: 'in_progress' } : p,
        ),
      );

      // Hand off to the client-side executor (WebshopPreview picks this up).
      setOrchestratingProjectId(projectId);
      setExecutingProjectId(projectId);
      clearOrchestrationMessages();

    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Onbekende fout';
      const errorMessage: ChatMessage = {
        id: `bobbette-error-${Date.now()}`,
        role: 'assistant',
        content: `Oeps, er ging iets mis: ${errMsg}. Probeer het nog eens! \u2605`,
        bobbetjeName: 'Bobbette',
        bobbetjeDepartment: 'sales',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      setProjectStarted(false);
    } finally {
      setIsOrchestrating(false);
    }
  }, [
    messages,
    activeProjectId,
    activeProjectForIntro,
    projects,
    setProjects,
    setActiveProjectId,
    setIsOrchestrating,
    setExecutingProjectId,
    setOrchestratingProjectId,
    clearOrchestrationMessages,
    githubRepoData,
    hasGitHubToken,
    showRepoCreation,
  ]);

  const handleCreateRepo = useCallback(async () => {
    if (!repoName.trim()) return;

    setIsCreatingRepo(true);
    setRepoError('');

    try {
      const token = localStorage.getItem('bobbetjes_token') ?? '';

      // 1. Create repo on GitHub
      const createRes = await fetch('/api/github/create-repo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: repoName.trim(),
          org: repoOrg || undefined,
        }),
      });

      if (!createRes.ok) {
        const errData = await createRes.json();
        throw new Error(errData.error || 'Repository aanmaken mislukt');
      }

      const { owner, repo, url, defaultBranch } = await createRes.json();

      // 2. Clone the new repo locally
      const cloneRes = await fetch('/api/github/clone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          repoUrl: url,
          branch: defaultBranch,
        }),
      });

      if (!cloneRes.ok) {
        const errData = await cloneRes.json();
        throw new Error(errData.error || 'Repository klonen mislukt');
      }

      const cloneData = await cloneRes.json();

      // 3. Set repo data
      const repoData = {
        projectId: cloneData.projectId,
        clonePath: cloneData.clonePath,
        owner,
        repo,
        branch: defaultBranch,
        repoContext: cloneData.repoContext,
        codebaseIndex: cloneData.codebaseIndex,
        isNewRepo: true,
      };
      setGithubRepoData(repoData);

      // 4. Success message
      const successMsg: ChatMessage = {
        id: `bobbette-repo-created-${Date.now()}`,
        role: 'assistant',
        content: `★ Repository aangemaakt! → github.com/${owner}/${repo}\n\nDe bobbetjes gaan nu aan de slag met je project!`,
        bobbetjeName: 'Bobbette',
        bobbetjeDepartment: 'sales',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, successMsg]);
      setShowRepoCreation(false);

      // 5. Trigger project start after state updates
      setTimeout(() => {
        handleStartProject();
      }, 100);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Onbekende fout';
      setRepoError(errMsg);
    } finally {
      setIsCreatingRepo(false);
    }
  }, [repoName, repoOrg, handleStartProject]);

  const handleSkipRepoCreation = useCallback(() => {
    setShowRepoCreation(false);
    skipRepoRef.current = true;
    const skipMsg: ChatMessage = {
      id: `bobbette-skip-repo-${Date.now()}`,
      role: 'assistant',
      content: '★ Geen probleem! Dan bouwen de bobbetjes een werkende frontend voor je.',
      bobbetjeName: 'Bobbette',
      bobbetjeDepartment: 'sales',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, skipMsg]);
    handleStartProject();
  }, [handleStartProject]);

  const handleSendMessage = useCallback(
    async (content: string) => {
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);

      // Initialize logging thread on first user message
      let currentThreadId = intakeThreadId;
      if (!currentThreadId) {
        currentThreadId = await conversationLogger.startThread('intake', 'Klant Intake');
        setIntakeThreadId(currentThreadId);
      }

      conversationLogger.logMessage(currentThreadId, {
        role: 'klant',
        type: 'chat',
        sender: 'Klant',
        content: content,
      }).catch(() => {});

      // No API key guard needed — proxy falls back to CLI profiles

      setIsTyping(true);

      // Post-PR feedback mode
      if (prInfo && githubRepoData) {
        const feedbackMsg: ChatMessage = {
          id: `bobbette-feedback-${Date.now()}`,
          role: 'assistant',
          content: '★ Ik stuur je feedback door naar het team...',
          bobbetjeName: 'Bobbette',
          bobbetjeDepartment: 'sales',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, feedbackMsg]);

        try {
          const { analyzeGitHubRepo } = await import('@/lib/orchestrator');
          const { executeGitHubTask } = await import('@/lib/githubTaskExecutor');
          const result = await analyzeGitHubRepo(
            { fileTree: githubRepoData.repoContext.fileTree, readme: githubRepoData.repoContext.readme, packageJson: null, techStack: githubRepoData.repoContext.techStack, summary: githubRepoData.repoContext.summary, keyFiles: [] },
            `Feedback van de klant op de bestaande PR:\n${content}`,
          );

          const devTasks = Object.values(result.tasksByDepartment).flat().filter(t => t.department === 'developer');
          for (const task of devTasks) {
            const output = await executeGitHubTask({
              taskTitle: task.title, taskDescription: task.description,
              projectName: result.projectName, projectDescription: result.projectDescription,
              clonePath: githubRepoData.clonePath, fileTree: githubRepoData.repoContext.fileTree,
              completedChanges: [], klantDecision: content,
            });
            if (output.changes.length > 0) {
              await fetch('/api/github/write-files', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clonePath: githubRepoData.clonePath, changes: output.changes }),
              });
            }
          }

          const token = localStorage.getItem('bobbetjes_token') ?? '';
          await fetch('/api/github/push-feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: JSON.stringify({ clonePath: githubRepoData.clonePath, branchName: prInfo.branchName, summary: content.slice(0, 100) }),
          });

          const doneMsg: ChatMessage = {
            id: `bobbette-feedback-done-${Date.now()}`, role: 'assistant',
            content: `★ Wijzigingen gepusht! Je PR is bijgewerkt: ${prInfo.prUrl}`,
            bobbetjeName: 'Bobbette', bobbetjeDepartment: 'sales', timestamp: new Date(),
          };
          setMessages(prev => [...prev, doneMsg]);
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : 'Onbekende fout';
          setMessages(prev => [...prev, {
            id: `bobbette-feedback-error-${Date.now()}`, role: 'assistant',
            content: `★ Oeps: ${errMsg}`, bobbetjeName: 'Bobbette', bobbetjeDepartment: 'sales', timestamp: new Date(),
          }]);
        } finally {
          setIsTyping(false);
        }
        return;
      }

      const githubUrlMatch = content.match(/https?:\/\/github\.com\/[\w-]+\/[\w.-]+/);
      if (githubUrlMatch && !githubRepoData) {
        const detectMsg: ChatMessage = {
          id: `bobbette-github-detect-${Date.now()}`,
          role: 'assistant',
          content: '★ Ik zie een GitHub link! Wil je dat ik deze repository laad zodat de bobbetjes eraan kunnen werken? Klik op "GitHub Laden" hieronder.',
          bobbetjeName: 'Bobbette',
          bobbetjeDepartment: 'sales',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, detectMsg]);
        setShowGitHubLoader(true);
        setIsTyping(false);
        return;
      }

      try {
        const llmMessages = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content,
          }));
        llmMessages.push({ role: 'user', content });

        // Build project context if a project is active
        const activeProject = activeProjectId
          ? projects.find((p) => p.id === activeProjectId)
          : null;
        const projectContext = activeProject
          ? `\n\nACTIEF PROJECT (door klant geselecteerd — NIET vragen welk project):
Naam: "${activeProject.name}"
Omschrijving: ${activeProject.description}
Status: ${activeProject.status}
Brontype: ${activeProject.sourceType === 'github' ? `GitHub repo (${activeProject.githubUrl})` : 'intake (HTML/CSS prototype)'}${activeProject.tasks.length > 0 ? `\nTaken (${activeProject.tasks.length}): ${activeProject.tasks.map((t) => `${t.title} [${t.status}]`).join(', ')}` : ''}${activeProject.intakeConversation ? `\n\nWat de klant eerder heeft verteld:\n${activeProject.intakeConversation.slice(0, 1500)}` : ''}

BELANGRIJK: De klant heeft dit project al gekozen. Ga er direct mee aan de slag. Vraag NIET welk project, welke directory, of welke bestanden — dat weet je al uit bovenstaande context.`
          : '';

        const systemPrompt = githubRepoData
          ? (() => {
              const repoContextStr = codebaseIndex
                ? indexToPrompt(codebaseIndex, githubRepoData.repoContext.techStack)
                : `De klant heeft een repository geladen: ${githubRepoData.repoContext.summary}\n\nTech stack: ${githubRepoData.repoContext.techStack.join(', ')}\n\n${githubRepoData.repoContext.readme ? `README (eerste 2000 tekens):\n${githubRepoData.repoContext.readme.slice(0, 2000)}` : ''}`;
              return `${bobbettePrompt}${projectContext}\n\nCONTEXT — GITHUB REPOSITORY:\n${repoContextStr}\n\nJe taak: help de klant bepalen wat ze willen veranderen aan deze codebase. Stel verbeteringen voor en vraag wat ze willen.${prInfo ? `\n\nCONTEXT — PULL REQUEST:\nEr is een PR aangemaakt: ${prInfo.prUrl}\nDe klant kan feedback geven. Help ze beschrijven wat ze willen veranderen.` : ''}`;
            })()
          : `${bobbettePrompt}${projectContext}`;

        const llmResult = await chatWithLLM({
          messages: llmMessages,
          systemPrompt,
          role: 'chat',
          temperature: 0.8,
          maxTokens: 1024,
          webSearch: true,
          sessionId: cliSessionId,
          cwd: githubRepoData?.clonePath,
        });

        // Store CLI session ID for conversation resume
        if (llmResult.sessionId && !cliSessionId) {
          setCliSessionId(llmResult.sessionId);
        }

        const responseContent = llmResult.content;

        conversationLogger.logMessage(currentThreadId, {
          role: 'bobbetje',
          type: 'chat',
          sender: 'Bobbette',
          content: responseContent,
          metadata: {
            tokensInput: llmResult.tokensInput,
            tokensOutput: llmResult.tokensOutput,
            model: llmResult.model,
            provider: llmResult.provider,
            durationMs: llmResult.durationMs,
          },
        }).catch(() => {});

        const actions = activeProject ? detectChatActions(responseContent, { id: activeProject.id, name: activeProject.name }) : [];
        const response: ChatMessage = {
          id: `bobbette-${Date.now()}`,
          role: 'assistant',
          content: responseContent,
          bobbetjeName: 'Bobbette',
          bobbetjeDepartment: 'sales',
          timestamp: new Date(),
          actions,
        };
        setMessages((prev) => [...prev, response]);
      } catch (error) {
        const errMsg =
          error instanceof Error ? error.message : 'Onbekende fout';
        const errorMessage: ChatMessage = {
          id: `bobbette-error-${Date.now()}`,
          role: 'assistant',
          content: `Oeps, er ging iets mis: ${errMsg}`,
          bobbetjeName: 'Bobbette',
          bobbetjeDepartment: 'sales',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsTyping(false);
      }
    },
    [messages, hasOAuth, prInfo, githubRepoData, codebaseIndex, intakeThreadId, cliSessionId, bobbettePrompt],
  );

  const handleRepoLoaded = useCallback((data: typeof githubRepoData) => {
    setGithubRepoData(data);
    setShowGitHubLoader(false);
    if (!data) return;

    // 1. Persist current chat messages before switching projects
    //    (useEffect auto-saves on storageKey change, but flush now to be safe)
    try {
      const oldKey = `bobbetjes_chat_${activeProjectId ?? 'general'}`;
      localStorage.setItem(oldKey, JSON.stringify(messages));
    } catch { /* ignore quota errors */ }

    // 2. Build local project object for the store
    const newProject: Project = {
      id: data.projectId,
      companyId: '',
      name: data.repo,
      description: data.repoContext.summary,
      status: 'intake',
      currentSprint: 0,
      totalSprints: null,
      budgetAllocated: null,
      budgetSpent: 0,
      clientRating: null,
      bugsTotal: 0,
      bugsResolved: 0,
      tasks: [],
      sourceType: 'github',
      githubUrl: `https://github.com/${data.owner}/${data.repo}`,
      githubOwner: data.owner,
      githubRepo: data.repo,
      githubBranch: data.branch,
      clonePath: data.clonePath,
      githubFileTree: data.repoContext.fileTree,
      isNewRepo: data.isNewRepo,
    };

    // 3. Add project to store and switch to it
    const existingProjects = projects.filter((p) => p.id !== data.projectId);
    setProjects([...existingProjects, newProject]);
    setActiveProjectId(data.projectId);

    // 4. Reset CLI session for the new project context
    setCliSessionId(undefined);

    // 5. Create project via API (triggers Slack channels, Telegram topics, DB persist)
    const token = localStorage.getItem('bobbetjes_token') ?? '';
    if (token) {
      fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: data.repo,
          description: data.repoContext.summary,
          sourceType: 'github',
          githubUrl: `https://github.com/${data.owner}/${data.repo}`,
          githubOwner: data.owner,
          githubRepo: data.repo,
          githubBranch: data.branch,
          clonePath: data.clonePath,
        }),
      }).catch((err) => console.error('Project creation failed:', err));
    }

    // 6. Store codebase index in global state
    if (data.codebaseIndex) {
      setCodebaseIndex(data.codebaseIndex);
      setIndexEnrichmentStatus(
        data.codebaseIndex.meta.enrichmentStatus === 'complete' ? 'complete' : 'static'
      );

      // Trigger background enrichment if needed
      if (data.codebaseIndex.meta.enrichmentStatus === 'static') {
        const provider = getPreferredProvider();
        if (provider) {
          fetch('/api/github/index', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              clonePath: data.clonePath,
              owner: data.owner,
              repo: data.repo,
              branch: data.branch,
              provider,
            }),
          }).catch(console.error);

          // Poll for enrichment completion
          const interval = setInterval(async () => {
            try {
              const res = await fetch(
                `/api/github/index?clonePath=${encodeURIComponent(data.clonePath)}&owner=${data.owner}&repo=${data.repo}&branch=${data.branch}`
              );
              if (!res.ok) return;
              const result = await res.json();
              if (result.index?.meta.enrichmentStatus === 'complete') {
                setCodebaseIndex(result.index);
                setIndexEnrichmentStatus('complete');
                clearInterval(interval);
              }
            } catch { /* retry */ }
          }, 3000);

          // Stop polling after 2 minutes
          setTimeout(() => clearInterval(interval), 120_000);
        }
      }
    }

    // 7. Set fresh messages for the new project
    const repoMsg: ChatMessage = {
      id: `bobbette-repo-loaded-${Date.now()}`,
      role: 'assistant',
      content: `★ Repository geladen! ${data.repoContext.summary}\n\nTech stack: ${data.repoContext.techStack.join(', ')}\n\nVertel me wat je wilt veranderen, of vraag me om suggesties!`,
      bobbetjeName: 'Bobbette',
      bobbetjeDepartment: 'sales',
      timestamp: new Date(),
    };
    setMessages([
      ...getInitialMessages(data.repo),
      repoMsg,
    ]);
  }, [setCodebaseIndex, setIndexEnrichmentStatus, projects, setProjects, setActiveProjectId, activeProjectId, messages]);

  const handleOAuthComplete = useCallback((provider: string) => {
    setHasOAuth(true);
    const successMsg: ChatMessage = {
      id: `bobbette-oauth-${Date.now()}`,
      role: 'assistant',
      content: `★ Je bent verbonden met ${provider}! Nu kan ik je helpen. Vertel, wat wil je laten bouwen?`,
      bobbetjeName: 'Bobbette',
      bobbetjeDepartment: 'sales',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, successMsg]);
  }, []);

  const handleRetry = useCallback((errorMessageId: string) => {
    // Find the last user message before this error
    const errorIndex = messages.findIndex((m) => m.id === errorMessageId);
    if (errorIndex < 0) return;

    let lastUserMsg: string | null = null;
    for (let i = errorIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMsg = messages[i].content;
        break;
      }
    }
    if (!lastUserMsg) return;

    // Remove the error message and resend
    setMessages((prev) => prev.filter((m) => m.id !== errorMessageId));
    handleSendMessage(lastUserMsg);
  }, [messages, handleSendMessage]);

  return (
    <>
      <ChatPopup
        title={'\u2605 Bobbette \u2605'}
        titleColor="#FF6B9D"
        borderColor="#FF6B9D"
        anchorRect={anchorRect}
        onAction={onAction}
        onRetry={handleRetry}
        messages={
          isTyping
            ? [
                ...messages,
                {
                  id: 'typing',
                  role: 'assistant',
                  content: 'Bobbette is aan het typen...',
                  bobbetjeName: 'Bobbette',
                  bobbetjeDepartment: 'sales',
                  timestamp: new Date(),
                },
              ]
            : isOrchestrating
              ? [
                  ...messages,
                  {
                    id: 'orchestrating',
                    role: 'assistant',
                    content:
                      '\u2605 De orchestrator verdeelt taken over de afdelingen...',
                    bobbetjeName: 'Bobbette',
                    bobbetjeDepartment: 'sales',
                    timestamp: new Date(),
                  },
                ]
              : messages
        }
        onSendMessage={handleSendMessage}
        onClose={onClose}
        avatarEmoji={'\u{1F4AC}'}
      />

      {/* "Start Project" button — appears after enough intake conversation */}
      {showStartButton && (
        <div className="fixed z-[60] bottom-24 right-8">
          <button
            onClick={handleStartProject}
            className="rounded-[8px] border-2 border-[#00D4AA] bg-[#00D4AA] text-white px-5 py-2.5 font-[family-name:var(--font-game)] text-xl cursor-pointer hover:bg-[#00E4BB] shadow-lg animate-pulse"
          >
            {'\u2605'} Project Starten
          </button>
        </div>
      )}

      {/* Show API key setup button if no key configured */}
      {!hasAnyKey() && !hasOAuth && (
        <div className="fixed z-[60] bottom-24 right-8 flex flex-col gap-2">
          <button
            onClick={() => setShowApiKeySetup(true)}
            className="rounded-[8px] border-2 border-paars bg-paars text-white px-4 py-2 font-[family-name:var(--font-game)] text-lg cursor-pointer hover:bg-[#8B5CF6] shadow-lg"
          >
            {'\u2605'} API Key Instellen
          </button>
        </div>
      )}

      {/* GitHub Repo Loader button */}
      {!projectStarted && !isOrchestrating && !githubRepoData && (
        <div className="fixed z-[60] bottom-36 right-8">
          <button
            onClick={() => setShowGitHubLoader(true)}
            className="rounded-[8px] border-2 border-[#333] bg-[#24292e] text-white px-4 py-2 font-[family-name:var(--font-game)] text-lg cursor-pointer hover:bg-[#2f363d] shadow-lg"
          >
            ★ GitHub Laden
          </button>
        </div>
      )}

      {/* GitHub Repo Creation prompt */}
      {showRepoCreation && (
        <div className="fixed z-[60] bottom-24 right-8 w-80 rounded-[8px] border-2 border-paars bg-wit p-4 shadow-lg">
          <h3 className="font-[family-name:var(--font-game)] text-sm text-paars mb-3">
            ★ Nieuwe GitHub Repository
          </h3>

          <label className="font-[family-name:var(--font-body)] text-xs text-foreground/60 block mb-1">
            Repository naam
          </label>
          <input
            type="text"
            value={repoName}
            onChange={(e) => {
              setRepoName(e.target.value.replace(/[^a-zA-Z0-9._-]/g, '-'));
              setRepoError('');
            }}
            className="w-full rounded-[8px] border-2 border-foreground/20 px-3 py-2 font-[family-name:var(--font-body)] text-sm mb-3 focus:border-paars outline-none"
            placeholder="mijn-project"
          />

          <label className="font-[family-name:var(--font-body)] text-xs text-foreground/60 block mb-1">
            Account
          </label>
          <select
            value={repoOrg}
            onChange={(e) => setRepoOrg(e.target.value)}
            className="w-full rounded-[8px] border-2 border-foreground/20 px-3 py-2 font-[family-name:var(--font-body)] text-sm mb-3 focus:border-paars outline-none bg-white"
          >
            <option value="">
              {orgsData?.user?.login ?? 'Persoonlijk account'}
            </option>
            {orgsData?.orgs.map((org) => (
              <option key={org.login} value={org.login}>
                {org.login}
              </option>
            ))}
          </select>

          {repoError && (
            <p className="font-[family-name:var(--font-body)] text-xs text-red-500 mb-2">
              {repoError}
            </p>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleCreateRepo}
              disabled={isCreatingRepo || !repoName.trim()}
              className="flex-1 rounded-[8px] border-2 border-paars bg-paars text-white px-3 py-2 font-[family-name:var(--font-game)] text-sm cursor-pointer hover:bg-[#8B5CF6] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreatingRepo ? '★ Bezig...' : '★ Aanmaken & Bouwen'}
            </button>
            <button
              onClick={handleSkipRepoCreation}
              disabled={isCreatingRepo}
              className="rounded-[8px] border-2 border-foreground/20 px-3 py-2 font-[family-name:var(--font-game)] text-sm cursor-pointer hover:border-foreground/40 disabled:opacity-50"
            >
              Nee
            </button>
          </div>
        </div>
      )}

      {showGitHubLoader && (
        <GitHubRepoLoader
          onRepoLoaded={handleRepoLoaded}
          onClose={() => setShowGitHubLoader(false)}
        />
      )}
    </>
  );
}
