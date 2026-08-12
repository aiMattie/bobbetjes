'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';
import { docsToPromptContext, type ProjectDocs } from '@/lib/projectDocs';
import type { GitHubTaskOutput, GitHubFileChange } from '@/lib/types';
import { traceImports } from '@/lib/importTracer';
import { selectRelevantFiles } from '@/lib/contextSelector';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';
import { selectFilesFromIndex } from '@/lib/repoIndexSelector';
import { indexToFileContext } from '@/lib/githubAnalyzer';

export const GITHUB_TASK_PROMPT = `Je bent een senior developer bij Bobbetjes B.V.
Je werkt aan een bestaande codebase op basis van klantwensen en taakomschrijvingen.
Voor elke taak breng je gerichte wijzigingen aan in de relevante bestanden.

BELANGRIJK:
- Genereer ALLEEN een JSON object, geen markdown of uitleg
- Werk altijd met de bestaande bestandsstructuur tenzij nieuwe bestanden noodzakelijk zijn
- Houd wijzigingen minimaal en gefocust — pas alleen aan wat nodig is voor de taak
- Behoud bestaande codestijl, naamgeving en conventies
- Content in het Nederlands of de taal van het project
- Lever altijd complete bestandsinhoud (niet alleen de diff)

JSON formaat:
{
  "taskTitle": "Korte titel van wat gedaan is",
  "description": "Korte beschrijving van de uitgevoerde wijzigingen",
  "changes": [
    {
      "filePath": "relatief/pad/naar/bestand.ts",
      "action": "modify",
      "content": "volledige nieuwe bestandsinhoud"
    }
  ]
}

Toegestane waarden voor action: "modify" | "create" | "delete"
Bij "delete" mag content leeg zijn.`;

const MAX_FILE_CHARS = 10000;

export interface GitHubExecuteTaskOptions {
  taskTitle: string;
  taskDescription: string;
  projectName: string;
  projectDescription: string;
  clonePath: string;
  fileTree: string[];
  completedChanges: GitHubFileChange[];
  klantDecision?: string;
  docs?: ProjectDocs;
  codebaseIndex?: CodebaseIndex | null;
}

/**
 * Scan a task description for file paths/names that match entries in fileTree.
 * Returns at most 10 matches. Skips directory entries (ending with /).
 */
export function extractFilePathsByKeyword(description: string, fileTree: string[]): string[] {
  const matches: string[] = [];

  for (const entry of fileTree) {
    // Skip directory entries
    if (entry.endsWith('/')) continue;
    if (matches.length >= 10) break;

    // Check if the entry (or its basename) is mentioned in the description
    const basename = entry.split('/').pop() ?? entry;
    if (description.includes(entry) || description.includes(basename)) {
      matches.push(entry);
    }
  }

  return matches;
}

/**
 * Resolve relevant files by chaining: keyword match → import tracing → LLM fallback.
 */
export async function extractFilePaths(
  description: string,
  fileTree: string[],
  clonePath: string,
): Promise<string[]> {
  const MAX_FILES = 15;
  const files = new Set<string>();

  // 1. Keyword matching
  for (const f of extractFilePathsByKeyword(description, fileTree)) {
    files.add(f);
  }

  // 2. Import tracing for each matched file
  if (files.size > 0) {
    const readFile = async (path: string): Promise<string | null> => {
      try {
        const resp = await fetch('/api/github/read-files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clonePath, files: [path] }),
        });
        if (!resp.ok) return null;
        const data = await resp.json() as { files: { path: string; content: string }[] };
        return data.files[0]?.content ?? null;
      } catch { return null; }
    };

    for (const file of Array.from(files)) {
      if (files.size >= MAX_FILES) break;
      try {
        const related = await traceImports(file, fileTree, readFile);
        for (const r of related) {
          if (files.size >= MAX_FILES) break;
          files.add(r);
        }
      } catch { /* continue */ }
    }
  }

  // 3. LLM fallback if too few files
  if (files.size < 3) {
    try {
      const llmFiles = await selectRelevantFiles(description, fileTree);
      for (const f of llmFiles) {
        if (files.size >= MAX_FILES) break;
        files.add(f);
      }
    } catch { /* continue */ }
  }

  return Array.from(files).slice(0, MAX_FILES);
}

/**
 * Execute a single GitHub task: reads relevant files, calls LLM, returns file changes.
 */
export async function executeGitHubTask(options: GitHubExecuteTaskOptions): Promise<GitHubTaskOutput> {
  const {
    taskTitle,
    taskDescription,
    projectName,
    projectDescription,
    clonePath,
    fileTree,
    completedChanges,
    klantDecision,
    docs,
  } = options;

  // Determine relevant files: those mentioned in the task description
  const relevantPaths = options.codebaseIndex
    ? selectFilesFromIndex(options.codebaseIndex, `${taskTitle} ${taskDescription}`)
    : await extractFilePaths(`${taskTitle} ${taskDescription}`, fileTree, clonePath);

  // Read file contents via server API (fs not available in client components)
  const fileContents: string[] = [];
  const originalContents: Record<string, string> = {};
  if (relevantPaths.length > 0) {
    try {
      const resp = await fetch('/api/github/read-files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clonePath, files: relevantPaths }),
      });
      if (resp.ok) {
        const data = await resp.json() as { files: { path: string; content: string }[] };
        for (const f of data.files) {
          originalContents[f.path] = f.content;
          let content = f.content;
          if (content.length > MAX_FILE_CHARS) {
            content = content.slice(0, MAX_FILE_CHARS) + '\n... [afgekapt na 10 000 tekens]';
          }
          fileContents.push(`=== ${f.path} ===\n${content}`);
        }
      }
    } catch { /* continue */ }
  }

  // Build completed changes context
  const completedContext =
    completedChanges.length > 0
      ? `\nAl uitgevoerde wijzigingen in dit project:\n${completedChanges
          .map((c) => `- [${c.action}] ${c.filePath}`)
          .join('\n')}`
      : '';

  // Build klant decision context
  const decisionContext = klantDecision
    ? `\nKlantvoorkeur: ${klantDecision}`
    : '';

  // Build team docs context
  const teamContext =
    docs && docs.entries.length > 0
      ? `\n\n--- Projectdocumentatie (van het team) ---\n${docsToPromptContext(docs)}\n--- Einde documentatie ---`
      : '';

  // Build file tree summary (first 100 entries to keep context manageable)
  const treeContext = options.codebaseIndex
    ? `\nCodebase context:\n${indexToFileContext(options.codebaseIndex, relevantPaths)}`
    : `\nBestandsstructuur (eerste ${Math.min(100, fileTree.length)} van ${fileTree.length}):\n${fileTree.slice(0, 100).join('\n')}`;

  const userMessage = `Project: "${projectName}" — ${projectDescription}

Taak: ${taskTitle}
Beschrijving: ${taskDescription}
${completedContext}${decisionContext}${teamContext}${treeContext}

${fileContents.length > 0 ? `Relevante bestanden:\n\n${fileContents.join('\n\n')}` : 'Er zijn geen bestaande bestanden geladen voor deze taak. Maak nieuwe bestanden aan indien nodig.'}

Voer de taak uit. Antwoord ALLEEN met het JSON object.`;

  const response = await chatWithLLM({
    messages: [{ role: 'user', content: userMessage }],
    systemPrompt: await loadPrompt('github-task', GITHUB_TASK_PROMPT),
    role: 'coding',
    temperature: 0.4,
    maxTokens: 8192,
  });

  // Parse JSON from response (handles markdown code block wrapping)
  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  // Extract JSON object if there's surrounding text
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) {
    jsonStr = objMatch[0];
  }

  const parsed = JSON.parse(jsonStr) as GitHubTaskOutput;

  return {
    taskTitle: parsed.taskTitle || taskTitle,
    description: parsed.description || taskDescription,
    changes: Array.isArray(parsed.changes)
      ? parsed.changes.map((c: GitHubFileChange) => ({
          ...c,
          originalContent: originalContents[c.filePath] ?? undefined,
        }))
      : [],
  };
}
