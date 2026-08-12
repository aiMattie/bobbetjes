'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { executeProject, type ExecutionLogEntry, type DecisionRequest } from '@/lib/projectExecutor';
import { downloadWebshop } from '@/lib/webshopAssembler';
import { DEPARTMENT_INFO } from '@/lib/types';
import type { DepartmentType } from '@/lib/types';
import { syncDepartmentDoc, syncUserInfo, fetchProjectDocs, slugifyProjectName } from '@/lib/docsSync';

export default function WebshopPreview() {
  const projects = useGameStore((s) => s.projects);
  const authMode = useGameStore((s) => s.authMode);
  const executingProjectId = useGameStore((s) => s.executingProjectId);
  const setExecutingProjectId = useGameStore((s) => s.setExecutingProjectId);
  const executionLog = useGameStore((s) => s.executionLog);
  const addExecutionLog = useGameStore((s) => s.addExecutionLog);
  const clearExecutionLog = useGameStore((s) => s.clearExecutionLog);
  const assembledHtml = useGameStore((s) => s.assembledHtml);
  const setAssembledHtml = useGameStore((s) => s.setAssembledHtml);
  const updateTaskStatus = useGameStore((s) => s.updateTaskStatus);
  const updateProjectStatus = useGameStore((s) => s.updateProjectStatus);
  const updateProjectDeliverables = useGameStore((s) => s.updateProjectDeliverables);
  const setProjectDocsContext = useGameStore((s) => s.setProjectDocsContext);
  const activeProjectSlug = useGameStore((s) => s.activeProjectSlug);
  const setActiveProjectSlug = useGameStore((s) => s.setActiveProjectSlug);
  const projectThreadMap = useGameStore((s) => s.projectThreadMap);

  const logEndRef = useRef<HTMLDivElement>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deploymentUrl, setDeploymentUrl] = useState<string | null>(null);
  const [deployError, setDeployError] = useState<string | null>(null);
  const executionStartedRef = useRef<string | null>(null);
  const intakeSyncedRef = useRef(false);

  // Decision system
  const [pendingDecision, setPendingDecision] = useState<DecisionRequest | null>(null);
  const decisionResolverRef = useRef<((optionId: string) => void) | null>(null);

  const handleDecisionChoice = useCallback((optionId: string) => {
    if (decisionResolverRef.current) {
      decisionResolverRef.current(optionId);
      decisionResolverRef.current = null;
    }
    setPendingDecision(null);
  }, []);

  const activeProjectId = useGameStore((s) => s.activeProjectId);

  // Find the active project (selected → executing → most recent with deliverables)
  const activeProject =
    projects.find((p) => p.id === activeProjectId) ??
    projects.find((p) => p.id === executingProjectId) ??
    projects.find((p) => p.deliverables?.assembledHtml) ??
    projects[projects.length - 1];

  // Load existing deliverables if project already has them
  useEffect(() => {
    if (activeProject?.deliverables?.assembledHtml && !assembledHtml && !executingProjectId) {
      setAssembledHtml(activeProject.deliverables.assembledHtml);
      setIsComplete(true);
      if (activeProject.deliverables.deployment?.url) {
        setDeploymentUrl(activeProject.deliverables.deployment.url);
      }
    }
  }, [activeProject, assembledHtml, executingProjectId, setAssembledHtml]);

  // Sync user info on mount
  useEffect(() => {
    syncUserInfo();
  }, []);

  // Load docs context on refresh
  useEffect(() => {
    if (!activeProjectSlug || executingProjectId) return;
    fetchProjectDocs(activeProjectSlug).then((docs) => {
      if (docs?.promptContext) {
        setProjectDocsContext(docs.promptContext);
      }
    });
  }, [activeProjectSlug, executingProjectId, setProjectDocsContext]);

  const handleDeploy = async () => {
    if (!assembledHtml || !activeProject) return;
    setIsDeploying(true);
    setDeployError(null);

    try {
      const token = localStorage.getItem('bobbetjes_token') ?? '';
      const res = await fetch('/api/deploy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          html: assembledHtml,
          projectName: activeProject.name,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Deployment mislukt');
      }

      const { url, deploymentId } = await res.json();
      setDeploymentUrl(url);

      if (activeProject.deliverables) {
        updateProjectDeliverables(activeProject.id, {
          ...activeProject.deliverables,
          deployment: {
            url,
            deploymentId,
            deployedAt: new Date().toISOString(),
          },
        });
      }
    } catch (err) {
      setDeployError(err instanceof Error ? err.message : 'Onbekende fout');
    } finally {
      setIsDeploying(false);
    }
  };


  // Start execution when a project is set to execute
  useEffect(() => {
    if (!executingProjectId || !activeProject || executionStartedRef.current === executingProjectId) return;
    executionStartedRef.current = executingProjectId;

    clearExecutionLog();
    setAssembledHtml('');
    setIsComplete(false);

    updateProjectStatus(activeProject.id, 'in_progress');

    executeProject(activeProject, {
      threadMap: projectThreadMap ?? undefined,
      onTaskStart: (taskId, logEntry) => {
        updateTaskStatus(taskId, 'in_progress');
        addExecutionLog(logEntry);
        // Sync intake on first task start
        if (!intakeSyncedRef.current && activeProject) {
          intakeSyncedRef.current = true;
          const slug = activeProjectSlug ?? slugifyProjectName(activeProject.name);
          setActiveProjectSlug(slug);
          const intakeText = activeProject.intakeConversation ?? activeProject.description;
          syncDepartmentDoc(slug, 'intake', intakeText);
        }
      },
      onTaskComplete: (taskId, output, html, logEntry) => {
        updateTaskStatus(taskId, 'done', output);
        setAssembledHtml(html);
        addExecutionLog(logEntry);
        // Sync developer section
        if (output) {
          const slug = activeProjectSlug ?? slugifyProjectName(activeProject?.name ?? '');
          const content = `# ${output.section}\n\n${output.description}\n\n## HTML\n\`\`\`html\n${output.html}\n\`\`\`\n\n## CSS\n\`\`\`css\n${output.css}\n\`\`\``;
          syncDepartmentDoc(slug, 'developer', content);
        }
      },
      onTaskError: (taskId, _error, logEntry) => {
        updateTaskStatus(taskId, 'done'); // Mark done even on error to continue
        addExecutionLog(logEntry);
      },
      onDecisionNeeded: (request, logEntry) => {
        addExecutionLog(logEntry);
        setPendingDecision(request);
        return new Promise<string>((resolve) => {
          decisionResolverRef.current = resolve;
        });
      },
      onContextProduced: (logEntry) => {
        updateTaskStatus(logEntry.taskId, 'done');
        addExecutionLog(logEntry);
        // Sync department context doc
        if (logEntry.contextNote) {
          const slug = activeProjectSlug ?? slugifyProjectName(activeProject?.name ?? '');
          const deptFile = logEntry.department.replace('_', '-');
          syncDepartmentDoc(slug, deptFile, logEntry.contextNote);
        }
      },
      onQAStart: (logEntry) => {
        addExecutionLog(logEntry);
      },
      onQAComplete: (_result, fixedHtml, logEntry) => {
        setAssembledHtml(fixedHtml);
        addExecutionLog(logEntry);
        // Sync QA result
        if (logEntry.contextNote || logEntry.taskTitle) {
          const slug = activeProjectSlug ?? slugifyProjectName(activeProject?.name ?? '');
          syncDepartmentDoc(slug, 'qa', `# QA Review\n\n${logEntry.taskTitle}`);
        }
      },
      onProjectComplete: async (deliverables) => {
        // For new repos: push all changes to main
        if (activeProject.sourceType === 'github' && activeProject.isNewRepo && activeProject.clonePath) {
          try {
            const token = localStorage.getItem('bobbetjes_token') ?? '';
            const commitMsg = `feat: initial project setup — ${activeProject.name}\n\nGebouwd door Bobbetjes B.V. ★`;
            await fetch('/api/github/push-to-main', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                clonePath: activeProject.clonePath,
                commitMessage: commitMsg,
              }),
            });
          } catch (error) {
            console.error('Push to main failed:', error);
          }
        }

        updateProjectDeliverables(activeProject.id, deliverables);
        updateProjectStatus(activeProject.id, 'delivered');
        setExecutingProjectId(null);
        setIsComplete(true);
      },
    });
  }, [executingProjectId, activeProject, clearExecutionLog, setAssembledHtml, updateProjectStatus, updateTaskStatus, addExecutionLog, setExecutingProjectId, updateProjectDeliverables, projectThreadMap, activeProjectSlug, setActiveProjectSlug]);

  // Auto-scroll log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [executionLog]);

  if (!activeProject) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="font-[family-name:var(--font-game)] text-2xl text-foreground/40">
          Nog geen project gestart — chat met Bobbette!
        </span>
      </div>
    );
  }

  const totalTasks = activeProject.tasks.length;
  const doneTasks = activeProject.tasks.filter((t) => t.status === 'done').length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="flex flex-col lg:flex-row h-full overflow-hidden">
      {/* Preview iframe */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-4 py-2 border-b-2 border-paars/20 bg-wit">
          <h2 className="font-[family-name:var(--font-title)] text-xs text-paars">
            {'\u2605'} Preview: {activeProject.name} {'\u2605'}
          </h2>
          <div className="flex items-center gap-3">
            {/* Progress bar */}
            <div className="flex items-center gap-2">
              <div className="w-32 h-2 bg-foreground/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-paars rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="font-[family-name:var(--font-game)] text-sm text-foreground/60">
                {doneTasks}/{totalTasks}
              </span>
            </div>
            {isComplete && assembledHtml && (
              <div className="flex items-center gap-2">
                {authMode === 'logged_in' && (
                  deploymentUrl ? (
                    <a
                      href={deploymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-[8px] border-2 border-paars bg-paars text-white px-3 py-1 font-[family-name:var(--font-game)] text-sm hover:bg-paars/90 transition-colors"
                    >
                      {'\u2605'} Bekijk live site
                    </a>
                  ) : (
                    <button
                      onClick={handleDeploy}
                      disabled={isDeploying}
                      className="rounded-[8px] border-2 border-paars bg-paars text-white px-3 py-1 font-[family-name:var(--font-game)] text-sm cursor-pointer hover:bg-paars/90 transition-colors disabled:opacity-50"
                    >
                      {isDeploying ? '\u2605 Deploying...' : '\u2605 Opleveren'}
                    </button>
                  )
                )}
                <button
                  onClick={() => downloadWebshop(assembledHtml, activeProject.name)}
                  className="rounded-[8px] border-2 border-[#00D4AA] bg-[#00D4AA] text-white px-3 py-1 font-[family-name:var(--font-game)] text-sm cursor-pointer hover:bg-[#00E4BB] transition-colors"
                >
                  {'\u2B07'} Download HTML
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 bg-white relative">
          {assembledHtml ? (
            <iframe
              srcDoc={assembledHtml}
              className="w-full h-full border-0"
              title="Webshop Preview"
              sandbox="allow-scripts"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="font-[family-name:var(--font-title)] text-sm text-paars animate-pulse mb-2">
                  {executingProjectId ? '\u2605 Bobbetjes zijn aan het bouwen... \u2605' : '\u2605 Wachten op start... \u2605'}
                </div>
                <span className="font-[family-name:var(--font-game)] text-lg text-foreground/40">
                  De preview verschijnt hier zodra de eerste taak klaar is
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Activity log sidebar */}
      <div className="w-full lg:w-80 border-t-2 lg:border-t-0 lg:border-l-2 border-paars/20 flex flex-col bg-wit max-h-[300px] lg:max-h-full">
        <div className="px-4 py-2 border-b-2 border-paars/20">
          <h3 className="font-[family-name:var(--font-title)] text-xs text-paars">
            {'\u2605'} Activiteit {'\u2605'}
          </h3>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {executionLog.length === 0 && !executingProjectId && (
            <p className="font-[family-name:var(--font-game)] text-sm text-foreground/40 text-center py-4">
              {activeProject.deliverables ? 'Project is opgeleverd!' : 'Start een project om de activiteit te zien'}
            </p>
          )}

          {executionLog.map((entry, i) => (
            <LogEntry key={`${entry.taskId}-${entry.status}-${i}`} entry={entry} />
          ))}

          {pendingDecision && (
            <DecisionCard decision={pendingDecision} onChoice={handleDecisionChoice} />
          )}

          {isComplete && (
            <div className="border-2 border-[#00D4AA]/30 rounded-[8px] p-3 bg-[#00D4AA]/5 mt-2">
              <p className="font-[family-name:var(--font-game)] text-sm text-[#00D4AA] font-bold">
                {'\u2605'} Project opgeleverd!
              </p>
              {deploymentUrl && (
                <a
                  href={deploymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-[family-name:var(--font-game)] text-xs text-paars underline mt-1 block"
                >
                  {deploymentUrl}
                </a>
              )}
              {deployError && (
                <p className="font-[family-name:var(--font-game)] text-xs text-red-500 mt-1">
                  {deployError}
                </p>
              )}
              {activeProject.sourceType === 'github' && activeProject.isNewRepo && activeProject.githubUrl && (
                <a
                  href={activeProject.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-[family-name:var(--font-game)] text-xs text-paars underline mt-1 block"
                >
                  ★ Bekijk op GitHub → {activeProject.githubUrl}
                </a>
              )}
              <p className="font-[family-name:var(--font-body)] text-xs text-foreground/60 mt-1">
                {authMode === 'logged_in'
                  ? 'Download de HTML als backup of deel de live link met je klant!'
                  : 'Dit is een statisch prototype. Log in om je project live te deployen!'}
              </p>
            </div>
          )}

          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}

function LogEntry({ entry }: { entry: ExecutionLogEntry }) {
  const deptInfo = DEPARTMENT_INFO[entry.department as DepartmentType];
  const [expanded, setExpanded] = useState(false);
  const hasContext = entry.contextNote && entry.status === 'done';

  return (
    <div
      className={`rounded-[8px] border-2 p-2 ${
        entry.status === 'working'
          ? 'border-paars/30 bg-paars/5 animate-pulse'
          : entry.status === 'done'
            ? hasContext
              ? 'border-[#4ECDC4]/30 bg-[#4ECDC4]/5'
              : 'border-[#00D4AA]/30 bg-[#00D4AA]/5'
            : 'border-red-300 bg-red-50'
      }`}
    >
      <div className="flex items-center gap-2">
        <span>{deptInfo?.emoji ?? '\u{1F4BB}'}</span>
        <span className="font-[family-name:var(--font-game)] text-sm font-bold" style={{ color: deptInfo?.color }}>
          {entry.bobbetjeName}
        </span>
        <span className="font-[family-name:var(--font-game)] text-xs text-foreground/40">
          {entry.status === 'working' ? 'werkt aan...' : entry.status === 'done' ? 'klaar!' : 'fout'}
        </span>
      </div>
      <p className="font-[family-name:var(--font-body)] text-xs text-foreground/70 mt-1 truncate">
        {entry.taskTitle}
      </p>
      {hasContext && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="font-[family-name:var(--font-game)] text-xs text-paars mt-1 cursor-pointer hover:underline"
        >
          {expanded ? '\u25B2 Verberg' : '\u25BC Bekijk resultaat'}
        </button>
      )}
      {expanded && entry.contextNote && (
        <pre className="font-[family-name:var(--font-body)] text-xs text-foreground/60 mt-2 whitespace-pre-wrap bg-white/50 rounded p-2 border border-foreground/10">
          {entry.contextNote}
        </pre>
      )}
    </div>
  );
}

function DecisionCard({ decision, onChoice }: { decision: DecisionRequest; onChoice: (id: string) => void }) {
  const deptInfo = DEPARTMENT_INFO[decision.department as DepartmentType];
  const isClarification = decision.type === 'clarification';

  return (
    <div className={`rounded-[8px] border-2 p-3 animate-pulse ${
      isClarification
        ? 'border-[#FF8C42] bg-[#FF8C42]/10'
        : 'border-[#FFD700] bg-[#FFD700]/10'
    }`}>
      <div className="flex items-center gap-2 mb-2">
        <span>{deptInfo?.emoji ?? '\u{1F4BB}'}</span>
        <span className="font-[family-name:var(--font-game)] text-sm font-bold" style={{ color: deptInfo?.color }}>
          {decision.bobbetjeName}
        </span>
        <span className={`font-[family-name:var(--font-game)] text-xs ${
          isClarification ? 'text-[#FF8C42]' : 'text-[#FFD700]'
        }`}>
          {isClarification ? 'heeft een vraag...' : 'vraagt...'}
        </span>
      </div>
      <p className="font-[family-name:var(--font-body)] text-sm text-foreground/90 mb-3">
        {decision.decision.question}
      </p>
      <div className="flex flex-col gap-1.5">
        {decision.decision.options.map((option) => (
          <button
            key={option.id}
            onClick={() => onChoice(option.id)}
            className="rounded-[8px] border-2 border-paars/30 bg-white px-3 py-2 text-left cursor-pointer hover:border-paars hover:bg-paars/5 transition-colors"
          >
            <span className="font-[family-name:var(--font-game)] text-sm text-paars font-bold block">
              {'\u2605'} {option.label}
            </span>
            <span className="font-[family-name:var(--font-body)] text-xs text-foreground/60">
              {option.description}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
