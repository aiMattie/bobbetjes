'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { buildAvailableDepartmentsListSync } from '@/lib/promptRegistry';
import type { DepartmentType, TaskStatus, SourceChannel } from '@/lib/types';
import { v4 as uuid } from 'uuid';
import { repoContextToPrompt, type RepoContext, indexToPrompt } from '@/lib/githubAnalyzer';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';
import { conversationLogger } from '@/lib/conversationLogger';
import { loadPromptTemplate } from '@/lib/promptSource';

// ─── Bobbetje name map and Bonnie sync helpers ───────────────────────────────

const DEPT_BOBBETJE: Partial<Record<DepartmentType, string>> = {
  design: 'Dina',
  developer: 'Daan',
  qa: 'Tessa',
  project_management: 'Pieter',
  devops: 'Omar',
  marketing: 'Mila',
  documentation: 'Doris',
};

const PRIORITY_LABELS: Record<number, string> = {
  1: 'Kritiek',
  2: 'Belangrijk',
  3: 'Nice-to-have',
};

function buildCreationComment(
  task: { title: string; description: string; priority: number; storyPoints: number },
  department: string,
  bobbetjeName: string,
  sourceChannel: SourceChannel,
): string {
  const sourceLabel = sourceChannel === 'slack' ? 'Slack' : sourceChannel === 'telegram' ? 'Telegram' : 'Web';
  return `★ Taak aangemaakt door de Orchestrator
Bron: ${sourceLabel}
Verantwoordelijk: ${bobbetjeName} (${department})

Waarom: ${task.description}
Prioriteit: ${PRIORITY_LABELS[task.priority] ?? `${task.priority}`}
Story points: ${task.storyPoints}`;
}

async function syncTaskToBonnieApi(
  projectId: string,
  projectName: string,
  task: { id: string; title: string; description: string; status: string; priority: number; department: string },
  comment: string,
): Promise<string | null> {
  try {
    const bobbetjeName = DEPT_BOBBETJE[task.department as DepartmentType] ?? 'Bobbetje';
    const res = await fetch('/api/bonnie/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project: { id: projectId, name: projectName },
        task: {
          id: task.id,
          title: `[${bobbetjeName} - ${task.department}] ${task.title}`,
          description: task.description,
          status: task.status,
          priority: task.priority,
        },
        department: task.department,
        comment,
      }),
    });
    const result = await res.json();
    return result?.task?.bonnieTaskId ?? null;
  } catch (error) {
    console.warn('Bonnie task sync failed (non-fatal):', error);
    return null;
  }
}

// ─── Default tech stack (what this app itself uses) ─────────────────────────

export const DEFAULT_TECH_STACK = [
  'Next.js',
  'React',
  'TypeScript',
  'Tailwind CSS',
  'Prisma + PostgreSQL',
  'Zustand (state management)',
  'Framer Motion (animaties)',
  'Zod (validatie)',
] as const;

// ─── Types ──────────────────────────────────────────────────────────────────

export interface OrchestratorTask {
  id: string;
  title: string;
  description: string;
  priority: number;
  storyPoints: number;
  department: DepartmentType;
  subType?: string;
  status: TaskStatus;
  bonnieTaskId?: string | null;
}

export interface OrchestratorResult {
  projectId: string;
  projectName: string;
  projectDescription: string;
  techStack: string[];
  tasksByDepartment: Partial<Record<DepartmentType, OrchestratorTask[]>>;
  sourceChannel?: SourceChannel;
}

// ─── System prompt (dynamically built from registry) ────────────────────────

export function buildOrchestratorPrompt(): string {
  return `Je bent de orchestrator van Bobbetjes B.V., een AI-gestuurd softwarebedrijf.
Je analyseert een intake-gesprek tussen de sales afdeling (Bobbette) en een klant.
Je taak is om het project te structureren in concrete taken per afdeling.

BELANGRIJK — MVP-BEPERKING:
Bobbetjes B.V. bouwt momenteel werkende HTML/CSS frontends (statische websites).
De developer-taken moeten zich richten op visuele secties: header, hero, productlijst, footer, etc.
Geen backend, geen database, geen API's, geen authenticatie — alleen HTML + CSS per sectie.

Standaard tech stack van Bobbetjes B.V.:
{{TECH_STACK}}

Beschikbare afdelingen en specialisaties:
{{DEPARTMENTS}}

Je moet een JSON object teruggeven met EXACT deze structuur (geen markdown, alleen JSON):
{
  "projectName": "korte projectnaam",
  "projectDescription": "beknopte beschrijving (1-2 zinnen)",
  "techStack": ["HTML", "CSS", ...],
  "departments": {
    "project_management": [
      { "title": "taaknaam", "description": "wat moet er gebeuren", "priority": 1, "storyPoints": 3 }
    ],
    "developer": [
      { "title": "Bouw sectie: hero banner", "description": "Hero sectie met titel, subtitel, CTA-knop.", "subType": "frontend", "priority": 1, "storyPoints": 5 }
    ],
    "design": [
      { "title": "taaknaam", "description": "wat moet er gebeuren", "subType": "ui", "priority": 2, "storyPoints": 3 }
    ],
    "qa": [
      { "title": "taaknaam", "description": "wat moet er gebeuren", "subType": "tester", "priority": 3, "storyPoints": 2 }
    ],
    "documentation": [
      { "title": "Schrijf gebruikershandleiding", "description": "Handleiding voor eindgebruikers met screenshots", "subType": "manual", "priority": 3, "storyPoints": 5 }
    ]
  }
}

Regels:
- Het veld "subType" is optioneel — gebruik het alleen als de afdeling specialisaties heeft (zie lijst hierboven)
- Gebruik alleen afdelingen en subTypes uit de lijst hierboven
- Maak 2-4 taken per afdeling, developer mag 4-8 (elke taak = 1 visuele sectie)
- Developer taken moeten concrete HTML/CSS secties zijn: header/navigatie, hero, productgrid, features, testimonials, footer, contactformulier (visueel), etc.
- Beschrijf per developer-taak precies welke content en layout de sectie moet bevatten
- PM taken: planning, milestones, oplevermomenten
- Design taken: kleurenschema, typografie, visuele stijl, responsive breakpoints
- QA taken: visuele controle, responsive test, cross-browser check, accessibility
- Documentation taken: alleen als het project een UI/applicatie heeft. subType "manual" voor eindgebruiker handleidingen, "technical" voor developer docs. Maximaal 1-2 taken per project
- Voeg alleen afdelingen toe die relevant zijn voor het project
- Priority: 1 = kritiek, 2 = belangrijk, 3 = nice-to-have
- Story points: 1-13 (fibonacci)
- Antwoord ALLEEN met het JSON object, geen uitleg of markdown`;
}

// ─── Main function ──────────────────────────────────────────────────────────

export async function analyzeProject(
  conversationHistory: string,
  threadId?: string,
  sourceChannel: SourceChannel = 'web',
): Promise<OrchestratorResult> {
  if (threadId) {
    conversationLogger.logMessage(threadId, {
      role: 'orchestrator',
      type: 'announcement',
      sender: 'MHard',
      content: 'Nieuw project ontvangen, ga analyseren...',
    }).catch(() => {});
  }

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Analyseer dit intake-gesprek en maak een projectplan met taken per afdeling:\n\n${conversationHistory}`,
      },
    ],
    systemPrompt: await loadPromptTemplate('orchestrator-intake', buildOrchestratorPrompt(), {
      TECH_STACK: DEFAULT_TECH_STACK.map((t) => `- ${t}`).join('\n'),
      DEPARTMENTS: buildAvailableDepartmentsListSync(),
    }),
    role: 'planning',
    temperature: 0.3,
    maxTokens: 2048,
  });

  // Parse JSON from response (handle potential markdown wrapping)
  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  const parsed = JSON.parse(jsonStr) as {
    projectName: string;
    projectDescription: string;
    techStack: string[];
    departments: Record<string, { title: string; description: string; priority: number; storyPoints: number; subType?: string }[]>;
  };

  // Convert to typed result with IDs and sync to Bonnie
  const projectId = uuid();
  const tasksByDepartment: Partial<Record<DepartmentType, OrchestratorTask[]>> = {};

  for (const [deptKey, tasks] of Object.entries(parsed.departments)) {
    const deptType = deptKey as DepartmentType;
    const bobbetjeName = DEPT_BOBBETJE[deptType] ?? 'Bobbetje';

    tasksByDepartment[deptType] = [];

    for (const t of tasks) {
      const task: OrchestratorTask = {
        id: uuid(),
        title: t.title,
        description: t.description,
        priority: t.priority,
        storyPoints: t.storyPoints,
        department: deptType,
        subType: t.subType,
        status: 'backlog' as TaskStatus,
      };

      tasksByDepartment[deptType]!.push(task);

      // Sync to Bonnie kanban board with creation comment
      const comment = buildCreationComment(t, deptType, bobbetjeName, sourceChannel);
      const bonnieTaskId = await syncTaskToBonnieApi(
        projectId, parsed.projectName, { ...task, department: deptType }, comment,
      );
      if (bonnieTaskId) {
        task.bonnieTaskId = bonnieTaskId;
      }
    }
  }

  if (threadId) {
    const deptSummary = Object.entries(tasksByDepartment)
      .map(([dept, tasks]) => `${dept}: ${tasks!.length} taken`)
      .join(', ');
    conversationLogger.logMessage(threadId, {
      role: 'orchestrator',
      type: 'announcement',
      sender: 'MHard',
      content: `Project opgesplitst: ${deptSummary}`,
      metadata: { tasksByDepartment },
    }).catch(() => {});
  }

  return {
    projectId,
    projectName: parsed.projectName,
    projectDescription: parsed.projectDescription,
    techStack: parsed.techStack,
    tasksByDepartment,
    sourceChannel,
  };
}

// ─── GitHub-aware orchestrator ───────────────────────────────────────────────

export function buildGitHubOrchestratorPrompt(): string {
  return `Je bent de orchestrator van Bobbetjes B.V., een AI-gestuurd softwarebedrijf.
Je analyseert een bestaande GitHub repository en een gesprek met de klant.
Je taak is om het project te structureren in concrete taken per afdeling, gebaseerd op de inhoud van de repository.

BELANGRIJK — GEEN MVP-BEPERKING:
In tegenstelling tot standaard projecten werken de bobbetjes hier met echte bestaande bestanden in de repository.
Developer-taken moeten specifieke bestanden en wijzigingen beschrijven — geen abstracte secties maar concrete code-aanpassingen.

Beschikbare afdelingen en specialisaties:
{{DEPARTMENTS}}

Je moet een JSON object teruggeven met EXACT deze structuur (geen markdown, alleen JSON):
{
  "projectName": "korte projectnaam",
  "projectDescription": "beknopte beschrijving (1-2 zinnen)",
  "techStack": ["taal/framework uit de repo", ...],
  "departments": {
    "project_management": [
      { "title": "taaknaam", "description": "wat moet er gebeuren", "priority": 1, "storyPoints": 3 }
    ],
    "developer": [
      { "title": "Wijzig bestand: src/components/Header.tsx", "description": "Voeg navigatiemenu toe aan de header component. Bestand: src/components/Header.tsx", "subType": "frontend", "priority": 1, "storyPoints": 3 }
    ],
    "qa": [
      { "title": "taaknaam", "description": "wat moet er gebeuren", "subType": "tester", "priority": 3, "storyPoints": 2 }
    ],
    "documentation": [
      { "title": "Schrijf technische documentatie", "description": "Technische docs voor developers met API overzicht", "subType": "technical", "priority": 3, "storyPoints": 5 }
    ]
  }
}

Regels:
- Het veld "subType" is optioneel — gebruik het alleen als de afdeling specialisaties heeft (zie lijst hierboven)
- Gebruik alleen afdelingen en subTypes uit de lijst hierboven
- Maak 2-4 taken per afdeling, developer mag 4-8
- Elke developer-taak = 1 logische wijziging in 1 of een paar gerelateerde bestanden
- Developer-taken moeten het exacte bestandspad benoemen en beschrijven welke wijziging nodig is
- Taken moeten klein en gefocust zijn — splits grote wijzigingen op in meerdere taken
- Baseer de tech stack op de daadwerkelijke inhoud van de repository
- PM taken: planning, milestones, oplevermomenten
- QA taken: testen van de wijzigingen, regressietests, code review
- Documentation taken: alleen als het project een UI/applicatie heeft. subType "manual" voor eindgebruiker handleidingen, "technical" voor developer docs. Maximaal 1-2 taken per project
- Voeg alleen afdelingen toe die relevant zijn voor het project
- Priority: 1 = kritiek, 2 = belangrijk, 3 = nice-to-have
- Story points: 1-13 (fibonacci)
- Antwoord ALLEEN met het JSON object, geen uitleg of markdown`;
}

export async function analyzeGitHubRepo(
  repoContext: RepoContext,
  conversationHistory: string,
  codebaseIndex?: CodebaseIndex | null,
  threadId?: string,
  sourceChannel: SourceChannel = 'web',
): Promise<OrchestratorResult> {
  if (threadId) {
    conversationLogger.logMessage(threadId, {
      role: 'orchestrator',
      type: 'announcement',
      sender: 'MHard',
      content: 'Nieuw project ontvangen, ga analyseren...',
    }).catch(() => {});
  }

  const repoPrompt = codebaseIndex
    ? indexToPrompt(codebaseIndex, repoContext.techStack)
    : repoContextToPrompt(repoContext);

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Analyseer deze GitHub repository en het gesprek met de klant. Maak een projectplan met concrete taken per afdeling.\n\n${repoPrompt}\n\nGesprek met de klant:\n${conversationHistory}`,
      },
    ],
    systemPrompt: await loadPromptTemplate('orchestrator-github', buildGitHubOrchestratorPrompt(), {
      DEPARTMENTS: buildAvailableDepartmentsListSync(),
    }),
    role: 'planning',
    temperature: 0.3,
    maxTokens: 4096,
  });

  // Parse JSON from response (handle potential markdown wrapping)
  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  const parsed = JSON.parse(jsonStr) as {
    projectName: string;
    projectDescription: string;
    techStack: string[];
    departments: Record<string, { title: string; description: string; priority: number; storyPoints: number; subType?: string }[]>;
  };

  // Convert to typed result with IDs and sync to Bonnie
  const projectId = uuid();
  const tasksByDepartment: Partial<Record<DepartmentType, OrchestratorTask[]>> = {};

  for (const [deptKey, tasks] of Object.entries(parsed.departments)) {
    const deptType = deptKey as DepartmentType;
    const bobbetjeName = DEPT_BOBBETJE[deptType] ?? 'Bobbetje';

    tasksByDepartment[deptType] = [];

    for (const t of tasks) {
      const task: OrchestratorTask = {
        id: uuid(),
        title: t.title,
        description: t.description,
        priority: t.priority,
        storyPoints: t.storyPoints,
        department: deptType,
        subType: t.subType,
        status: 'backlog' as TaskStatus,
      };

      tasksByDepartment[deptType]!.push(task);

      // Sync to Bonnie kanban board with creation comment
      const comment = buildCreationComment(t, deptType, bobbetjeName, sourceChannel);
      const bonnieTaskId = await syncTaskToBonnieApi(
        projectId, parsed.projectName, { ...task, department: deptType }, comment,
      );
      if (bonnieTaskId) {
        task.bonnieTaskId = bonnieTaskId;
      }
    }
  }

  if (threadId) {
    const deptSummary = Object.entries(tasksByDepartment)
      .map(([dept, tasks]) => `${dept}: ${tasks!.length} taken`)
      .join(', ');
    conversationLogger.logMessage(threadId, {
      role: 'orchestrator',
      type: 'announcement',
      sender: 'MHard',
      content: `Project opgesplitst: ${deptSummary}`,
      metadata: { tasksByDepartment },
    }).catch(() => {});
  }

  return {
    projectId,
    projectName: parsed.projectName,
    projectDescription: parsed.projectDescription,
    techStack: parsed.techStack,
    tasksByDepartment,
    sourceChannel,
  };
}
