'use client';

import type { DepartmentType } from '@/lib/types';

// ─── Shared project documentation ───────────────────────────────────────────
// Every department reads from and writes to this during project execution.
// Think of it as the company's internal project wiki/board.

export interface DocEntry {
  department: DepartmentType | 'klant' | 'intake';
  author: string;
  title: string;
  content: string;
  timestamp: string;
}

export interface ProjectDocs {
  /** The original sales intake conversation */
  intakeConversation: string;
  /** Department contributions, klant answers, clarifications */
  entries: DocEntry[];
}

export function createProjectDocs(intakeConversation: string): ProjectDocs {
  return {
    intakeConversation,
    entries: [],
  };
}

export function addDocEntry(
  docs: ProjectDocs,
  entry: Omit<DocEntry, 'timestamp'>,
): ProjectDocs {
  return {
    ...docs,
    entries: [
      ...docs.entries,
      { ...entry, timestamp: new Date().toISOString() },
    ],
  };
}

/** Build a readable summary of all docs for an LLM prompt */
export function docsToPromptContext(docs: ProjectDocs): string {
  const parts: string[] = [];

  parts.push(`INTAKE-GESPREK:\n${docs.intakeConversation}`);

  if (docs.entries.length > 0) {
    parts.push('PROJECTDOCUMENTATIE:');
    for (const entry of docs.entries) {
      parts.push(`[${entry.author} — ${entry.title}]\n${entry.content}`);
    }
  }

  return parts.join('\n\n');
}
