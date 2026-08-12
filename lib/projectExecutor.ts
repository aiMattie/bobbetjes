'use client';

import { executeTask } from '@/lib/taskExecutor';
import { assembleWebshop } from '@/lib/webshopAssembler';
import { reviewAssembledHtml, applyQAFixes, type QAReviewResult } from '@/lib/qaReviewer';
import { shouldAskDecision, generateDecision, type GeneratedDecision } from '@/lib/decisionGenerator';
import {
  checkClarification,
  executePMTask,
  executeDesignTask,
  executeMarketingTask,
  type ClarificationRequest,
} from '@/lib/departmentExecutors';
import { createProjectDocs, addDocEntry, type ProjectDocs } from '@/lib/projectDocs';
import type { Project, Task, TaskOutput, ProjectDeliverables, TaskStatus } from '@/lib/types';
import type { DepartmentType } from '@/lib/types';
import type { GitHubFileChange } from '@/lib/types';
import { DEPT_BOBBETJE, DEPT_ORDER, getDepartmentForTask } from '@/lib/constants';
import { getGuestMemory, saveGuestMemory, updateMemoryAfterTask, createEmptyMemory } from '@/lib/enrichment/memoryStore';
import { registryKey } from '@/lib/enrichment/types';
import { executeGitHubTask } from '@/lib/githubTaskExecutor';
import type { GitHubTaskOutput } from '@/lib/types';
import { conversationLogger, type ThreadMap } from '@/lib/conversationLogger';
import { executeDocumentationTask } from '@/lib/documentationExecutor';

export interface ExecutionLogEntry {
  taskId: string;
  taskTitle: string;
  bobbetjeName: string;
  department: DepartmentType;
  status: 'working' | 'done' | 'error';
  timestamp: string;
  output?: TaskOutput;
  /** Context produced by PM/Design/Marketing (shown in activity log) */
  contextNote?: string;
}

/** Post-task enrichment: update guest memory (client-safe, no server calls) */
function enrichAfterTask(
  dept: DepartmentType,
  subType: string | undefined,
  taskDescription: string,
  outputLength: number,
): void {
  try {
    const memory = getGuestMemory(dept, subType) ?? createEmptyMemory(dept, subType);
    // Simple heuristic score based on output length
    const score = outputLength > 50 ? 7 : 4;
    const updated = updateMemoryAfterTask(memory, taskDescription, score);
    saveGuestMemory(updated);
  } catch {
    // Memory update is best-effort, never fail the pipeline
  }
}

// DEPT_BOBBETJE imported from @/lib/constants

/** Fire-and-forget comment on a Bonnie task */
async function bonnieComment(bonnieTaskId: string | undefined | null, content: string): Promise<void> {
  if (!bonnieTaskId) return;
  try {
    await fetch('/api/bonnie/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bonnieTaskId, content }),
    });
  } catch {
    // Best-effort — never block the pipeline
  }
}

/** Fire-and-forget status update + optional comment on a Bonnie task */
async function bonnieStatusUpdate(
  task: Task,
  project: Project,
  status: TaskStatus,
  comment?: string,
): Promise<void> {
  if (!task.bonnieTaskId) return;
  try {
    await fetch('/api/bonnie/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project: { id: project.id, name: project.name },
        task: {
          id: task.id,
          title: task.title,
          description: task.description,
          status,
          priority: task.priority,
          bonnieTaskId: task.bonnieTaskId,
          bonnieLabels: task.bonnieLabels,
        },
        comment,
      }),
    });
  } catch {
    // Best-effort
  }
}

export interface DecisionRequest {
  taskId: string;
  bobbetjeName: string;
  department: DepartmentType;
  decision: GeneratedDecision | ClarificationRequest;
  /** 'decision' = preference question, 'clarification' = missing info question */
  type: 'decision' | 'clarification';
}

export interface ExecutionCallbacks {
  onTaskStart: (taskId: string, logEntry: ExecutionLogEntry) => void;
  onTaskComplete: (taskId: string, output: TaskOutput, assembledHtml: string, logEntry: ExecutionLogEntry) => void;
  onTaskError: (taskId: string, error: string, logEntry: ExecutionLogEntry) => void;
  /** Called when a bobbetje needs input from the klant. Must resolve with the chosen option id. */
  onDecisionNeeded: (request: DecisionRequest, logEntry: ExecutionLogEntry) => Promise<string>;
  /** Called when PM/Design/Marketing produces context (not HTML) */
  onContextProduced: (logEntry: ExecutionLogEntry) => void;
  onQAStart: (logEntry: ExecutionLogEntry) => void;
  onQAComplete: (result: QAReviewResult, fixedHtml: string, logEntry: ExecutionLogEntry) => void;
  onProjectComplete: (deliverables: ProjectDeliverables) => void;
  /** Called when GitHub task produces file changes (for diff display) */
  onGitHubChanges?: (taskId: string, changes: GitHubFileChange[]) => void;
  /** Thread map for conversation logging */
  threadMap?: ThreadMap;
}

/**
 * Execute all tasks in a project sequentially.
 * Calls LLM for each task, assembles preview after each completion.
 */
export async function executeProject(
  project: Project,
  callbacks: ExecutionCallbacks,
): Promise<void> {
  const tasks = [...project.tasks].sort((a, b) => {
    const aDept = getDepartmentForTask(a);
    const bDept = getDepartmentForTask(b);
    return (DEPT_ORDER[aDept] ?? 6) - (DEPT_ORDER[bDept] ?? 6);
  });

  const completedSections: TaskOutput[] = [];
  let docs = createProjectDocs(project.intakeConversation ?? project.description);
  /** Departments that produce context, not HTML */
  const contextDepts = new Set<DepartmentType>(['project_management', 'design', 'marketing', 'qa', 'devops', 'documentation']);

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    const dept = getDepartmentForTask(task);
    const bobbetjeName = DEPT_BOBBETJE[dept] ?? 'Bobbetje';
    const deptChannel = getDeptChannel(dept);
    const deptThreadId = callbacks.threadMap?.[deptChannel] ?? '';

    // Skip QA tasks — handled by the Dotje review loop at the end
    if (dept === 'qa') {
      updateTaskAsDone(task.id, task.title, bobbetjeName, dept, callbacks);
      continue;
    }

    // Skip documentation tasks in guest mode (requires server-side Playwright)
    if (dept === 'documentation') {
      const token = typeof window !== 'undefined' ? localStorage.getItem('bobbetjes_token') : null;
      if (!token) {
        const skipEntry: ExecutionLogEntry = {
          taskId: task.id,
          taskTitle: task.title,
          bobbetjeName,
          department: dept,
          status: 'done',
          timestamp: new Date().toISOString(),
          contextNote: 'Documentatie is alleen beschikbaar voor ingelogde gebruikers',
        };
        callbacks.onContextProduced(skipEntry);
        continue;
      }
    }

    // ── Clarification check: does the department have enough info? ───
    let klantDecision: string | undefined;

    try {
      const clarification = await checkClarification(
        task.title, task.description ?? '', bobbetjeName, dept, docs,
      );

      if (clarification) {
        const clarEntry: ExecutionLogEntry = {
          taskId: `clarify-${task.id}`,
          taskTitle: clarification.question,
          bobbetjeName,
          department: dept,
          status: 'working',
          timestamp: new Date().toISOString(),
        };

        const chosenId = await callbacks.onDecisionNeeded(
          { taskId: task.id, bobbetjeName, department: dept, decision: clarification, type: 'clarification' },
          clarEntry,
        );

        const chosen = clarification.options.find((o) => o.id === chosenId);
        if (chosen) {
          const answer = `${chosen.label} — ${chosen.description}`;
          klantDecision = `De klant verduidelijkt: "${answer}"`;
          // Write klant answer to shared docs
          docs = addDocEntry(docs, {
            department: 'klant',
            author: 'Klant',
            title: `Verduidelijking: ${clarification.question}`,
            content: answer,
          });
        }
        if (chosen && deptThreadId) {
          conversationLogger.logMessage(deptThreadId, {
            role: 'bobbetje',
            type: 'clarification',
            sender: bobbetjeName,
            content: clarification.question,
            metadata: { options: clarification.options, chosenId, chosenLabel: chosen.label },
          }).catch(() => {});
        }
      }
    } catch {
      // Clarification check failed — continue without
    }

    // ── Decision point: ask preferences before key tasks ─────────────
    const deptTaskIndex = tasks.slice(0, i).filter((t) => getDepartmentForTask(t) === dept).length;

    if (!klantDecision && shouldAskDecision(task.title, task.description ?? '', dept, deptTaskIndex)) {
      try {
        const decision = await generateDecision(
          task.title, task.description ?? '', project.name, bobbetjeName, dept,
        );

        const decisionEntry: ExecutionLogEntry = {
          taskId: `decision-${task.id}`,
          taskTitle: decision.question,
          bobbetjeName,
          department: dept,
          status: 'working',
          timestamp: new Date().toISOString(),
        };

        const chosenId = await callbacks.onDecisionNeeded(
          { taskId: task.id, bobbetjeName, department: dept, decision, type: 'decision' },
          decisionEntry,
        );

        const chosen = decision.options.find((o) => o.id === chosenId);
        if (chosen) {
          klantDecision = `De klant kiest: "${chosen.label}" — ${chosen.description}`;
          // Write preference to shared docs
          docs = addDocEntry(docs, {
            department: 'klant',
            author: 'Klant',
            title: `Voorkeur: ${decision.question}`,
            content: `${chosen.label} — ${chosen.description}`,
          });
        }
        if (chosen && deptThreadId) {
          conversationLogger.logMessage(deptThreadId, {
            role: 'bobbetje',
            type: 'decision',
            sender: bobbetjeName,
            content: decision.question,
            metadata: { options: decision.options, chosenId, chosenLabel: chosen.label },
          }).catch(() => {});
        }
      } catch {
        // Decision generation failed — continue without
      }
    }

    const startEntry: ExecutionLogEntry = {
      taskId: task.id,
      taskTitle: task.title,
      bobbetjeName,
      department: dept,
      status: 'working',
      timestamp: new Date().toISOString(),
    };
    callbacks.onTaskStart(task.id, startEntry);
    // Bonnie: mark as in_progress with comment
    bonnieStatusUpdate(task, project, 'in_progress',
      `★ ${bobbetjeName} (${dept}) is begonnen met deze taak\nStatus: In Progress`,
    );

    if (deptThreadId) {
      conversationLogger.logMessage(deptThreadId, {
        role: 'bobbetje',
        type: 'task_start',
        sender: bobbetjeName,
        content: `Begint aan: ${task.title}`,
        metadata: { taskId: task.id, description: task.description },
      }).catch(() => {});
    }

    try {
      // ── Route to department-specific executor ──────────────────────
      if (contextDepts.has(dept)) {
        const contextResult = await executeDepartmentContext(
          dept, task, project, docs, klantDecision,
        );

        // Write department output to shared docs
        docs = addDocEntry(docs, {
          department: dept,
          author: bobbetjeName,
          title: task.title,
          content: contextResult,
        });

        const doneEntry: ExecutionLogEntry = {
          taskId: task.id,
          taskTitle: task.title,
          bobbetjeName,
          department: dept,
          status: 'done',
          timestamp: new Date().toISOString(),
          contextNote: contextResult,
        };
        callbacks.onContextProduced(doneEntry);
        // Bonnie: mark as done with result summary
        const contextSummary = contextResult.length > 200 ? contextResult.slice(0, 197) + '...' : contextResult;
        bonnieStatusUpdate(task, project, 'done',
          `★ ${bobbetjeName} (${dept}) heeft deze taak afgerond\nResultaat: ${contextSummary}`,
        );
        enrichAfterTask(dept, undefined, task.description ?? task.title, contextResult.length);

        if (deptThreadId) {
          conversationLogger.logMessage(deptThreadId, {
            role: 'bobbetje',
            type: 'task_complete',
            sender: bobbetjeName,
            content: `Klaar met: ${task.title}`,
          }).catch(() => {});

          const nextTask = tasks[i + 1];
          if (nextTask) {
            const nextDept = getDepartmentForTask(nextTask);
            const nextBobbetje = DEPT_BOBBETJE[nextDept] ?? 'Bobbetje';
            if (nextDept !== dept) {
              conversationLogger.logMessage(deptThreadId, {
                role: 'bobbetje',
                type: 'handoff',
                sender: bobbetjeName,
                content: `Werk doorgegeven aan ${nextBobbetje} (${nextDept})`,
                metadata: { targetDepartment: nextDept },
              }).catch(() => {});
            }
          }
        }
      } else if (project.sourceType === 'github' && project.clonePath) {
        // ── GitHub mode: modify files in the cloned repo ───────────
        const githubOutput: GitHubTaskOutput = await executeGitHubTask({
          taskTitle: task.title,
          taskDescription: task.description ?? '',
          projectName: project.name,
          projectDescription: project.description,
          clonePath: project.clonePath,
          fileTree: project.githubFileTree ?? [],
          completedChanges: [],
          klantDecision,
          docs,
        });

        // Write each changed file to disk via server API (fs not available in client components)
        if (githubOutput.changes.length > 0) {
          try {
            await fetch('/api/github/write-files', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ clonePath: project.clonePath, changes: githubOutput.changes }),
            });
          } catch {
            // Best-effort — continue even if write fails
          }
        }

        // Convert to TaskOutput for compatibility
        const changedPaths = githubOutput.changes.map((c) => c.filePath).join(', ');
        const output: TaskOutput = {
          section: task.title,
          html: changedPaths || '(geen bestanden gewijzigd)',
          css: '',
          description: githubOutput.description,
        };

        completedSections.push(output);
        const assembledHtml = completedSections.map((s) => `${s.section}: ${s.description}`).join('\n');

        const doneEntry: ExecutionLogEntry = {
          taskId: task.id,
          taskTitle: task.title,
          bobbetjeName,
          department: dept,
          status: 'done',
          timestamp: new Date().toISOString(),
          output,
        };
        callbacks.onGitHubChanges?.(task.id, githubOutput.changes);
        callbacks.onTaskComplete(task.id, output, assembledHtml, doneEntry);
        // Bonnie: mark as done with file change summary
        bonnieStatusUpdate(task, project, 'done',
          `★ ${bobbetjeName} (${dept}) heeft deze taak afgerond\nResultaat: ${githubOutput.description}\nBestanden: ${changedPaths || '(geen)'}`,
        );
        enrichAfterTask(dept, undefined, task.description ?? task.title, changedPaths.length);

        if (deptThreadId) {
          conversationLogger.logMessage(deptThreadId, {
            role: 'bobbetje',
            type: 'task_complete',
            sender: bobbetjeName,
            content: `Klaar met: ${task.title}`,
          }).catch(() => {});

          const nextTask = tasks[i + 1];
          if (nextTask) {
            const nextDept = getDepartmentForTask(nextTask);
            const nextBobbetje = DEPT_BOBBETJE[nextDept] ?? 'Bobbetje';
            if (nextDept !== dept) {
              conversationLogger.logMessage(deptThreadId, {
                role: 'bobbetje',
                type: 'handoff',
                sender: bobbetjeName,
                content: `Werk doorgegeven aan ${nextBobbetje} (${nextDept})`,
                metadata: { targetDepartment: nextDept },
              }).catch(() => {});
            }
          }
        }
      } else {
        // ── Developer tasks: build HTML/CSS ────────────────────────
        const devIndex = completedSections.length;
        const devTotal = tasks.filter((t) => !contextDepts.has(getDepartmentForTask(t))).length;

        const output = await executeTask({
          taskTitle: task.title,
          taskDescription: task.description ?? '',
          projectName: project.name,
          projectDescription: project.description,
          completedSections: completedSections.map((s) => ({
            section: s.section,
            description: s.description,
          })),
          sectionIndex: devIndex,
          totalSections: devTotal,
          klantDecision,
          docs,
        });

        completedSections.push(output);
        const assembledHtml = assembleWebshop(project.name, completedSections);

        const doneEntry: ExecutionLogEntry = {
          taskId: task.id,
          taskTitle: task.title,
          bobbetjeName,
          department: dept,
          status: 'done',
          timestamp: new Date().toISOString(),
          output,
        };
        callbacks.onTaskComplete(task.id, output, assembledHtml, doneEntry);
        // Bonnie: mark as done with section summary
        bonnieStatusUpdate(task, project, 'done',
          `★ ${bobbetjeName} (${dept}) heeft deze taak afgerond\nResultaat: ${output.description}\nSectie: ${output.section}`,
        );
        enrichAfterTask(dept, undefined, task.description ?? task.title, output.html.length);

        if (deptThreadId) {
          conversationLogger.logMessage(deptThreadId, {
            role: 'bobbetje',
            type: 'task_complete',
            sender: bobbetjeName,
            content: `Klaar met: ${task.title}`,
          }).catch(() => {});

          const nextTask = tasks[i + 1];
          if (nextTask) {
            const nextDept = getDepartmentForTask(nextTask);
            const nextBobbetje = DEPT_BOBBETJE[nextDept] ?? 'Bobbetje';
            if (nextDept !== dept) {
              conversationLogger.logMessage(deptThreadId, {
                role: 'bobbetje',
                type: 'handoff',
                sender: bobbetjeName,
                content: `Werk doorgegeven aan ${nextBobbetje} (${nextDept})`,
                metadata: { targetDepartment: nextDept },
              }).catch(() => {});
            }
          }
        }
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Onbekende fout';

      const errorEntry: ExecutionLogEntry = {
        taskId: task.id,
        taskTitle: task.title,
        bobbetjeName,
        department: dept,
        status: 'error',
        timestamp: new Date().toISOString(),
      };

      callbacks.onTaskError(task.id, errMsg, errorEntry);
      // Bonnie: log error
      bonnieComment(task.bonnieTaskId,
        `★ ${bobbetjeName} (${dept}) — fout bij deze taak\nFout: ${errMsg}`,
      );

      if (deptThreadId) {
        conversationLogger.logMessage(deptThreadId, {
          role: 'bobbetje',
          type: 'error',
          sender: bobbetjeName,
          content: `Fout bij taak "${task.title}": ${errMsg}`,
        }).catch(() => {});
      }
    }
  }

  // ── QA Review Loop (Dotje) ──────────────────────────────────────────
  let finalHtml = project.sourceType === 'github'
    ? completedSections.map((s) => `${s.section}: ${s.description}`).join('\n')
    : assembleWebshop(project.name, completedSections);

  if (completedSections.length > 0 && project.sourceType !== 'github') {
    const qaStartEntry: ExecutionLogEntry = {
      taskId: 'qa-review',
      taskTitle: 'QA Review — visuele consistentie check',
      bobbetjeName: 'Dotje',
      department: 'qa',
      status: 'working',
      timestamp: new Date().toISOString(),
    };
    callbacks.onQAStart(qaStartEntry);

    try {
      const qaResult = await reviewAssembledHtml(finalHtml);

      if (qaResult.verdict === 'aangepast' && qaResult.fixedCss) {
        finalHtml = applyQAFixes(finalHtml, qaResult.fixedCss);
      }

      const qaDoneEntry: ExecutionLogEntry = {
        taskId: 'qa-review',
        taskTitle: qaResult.issues.length > 0
          ? `${qaResult.issues.length} issue(s) gevonden en gefixed`
          : 'Geen issues gevonden — goedgekeurd!',
        bobbetjeName: 'Dotje',
        department: 'qa',
        status: 'done',
        timestamp: new Date().toISOString(),
      };
      callbacks.onQAComplete(qaResult, finalHtml, qaDoneEntry);
    } catch {
      // QA review failed — continue with unfixed HTML
      const qaErrorEntry: ExecutionLogEntry = {
        taskId: 'qa-review',
        taskTitle: 'QA Review overgeslagen (fout)',
        bobbetjeName: 'Dotje',
        department: 'qa',
        status: 'error',
        timestamp: new Date().toISOString(),
      };
      callbacks.onQAComplete(
        { issues: [], fixedCss: '', verdict: 'goedgekeurd' },
        finalHtml,
        qaErrorEntry,
      );
    }
  }

  // Project complete
  const deliverables: ProjectDeliverables = {
    assembledHtml: finalHtml,
    sections: completedSections,
    generatedAt: new Date().toISOString(),
  };

  callbacks.onProjectComplete(deliverables);
}

/** Execute a context-producing department task (PM, Design, Marketing) */
async function executeDepartmentContext(
  dept: DepartmentType,
  task: Task,
  project: Project,
  docs: ProjectDocs,
  klantDecision?: string,
): Promise<string> {
  const opts = {
    taskTitle: task.title,
    taskDescription: task.description ?? '',
    projectName: project.name,
    docs,
    klantDecision,
  };

  switch (dept) {
    case 'project_management':
      return executePMTask(opts);
    case 'design':
      return executeDesignTask(opts);
    case 'marketing':
      return executeMarketingTask(opts);
    case 'documentation':
      return executeDocumentationTask({
        ...opts,
        projectDescription: project.description,
      });
    default:
      return `${task.title}: ${task.description ?? ''}`;
  }
}

/** Mark a task as done silently (for skipped tasks like QA) */
function updateTaskAsDone(
  taskId: string,
  taskTitle: string,
  bobbetjeName: string,
  department: DepartmentType,
  callbacks: ExecutionCallbacks,
): void {
  const entry: ExecutionLogEntry = {
    taskId,
    taskTitle,
    bobbetjeName,
    department,
    status: 'done',
    timestamp: new Date().toISOString(),
    contextNote: 'Wordt afgehandeld in de QA review loop',
  };
  callbacks.onContextProduced(entry);
}

/** Map DepartmentType to conversation channel */
function getDeptChannel(dept: DepartmentType): 'pm' | 'design' | 'marketing' | 'development' | 'qa' | 'feedback' {
  switch (dept) {
    case 'project_management': return 'pm';
    case 'design': return 'design';
    case 'marketing': return 'marketing';
    case 'qa': return 'qa';
    default: return 'development';
  }
}

// getDepartmentForTask imported from @/lib/constants
