/**
 * lib/githubAnalyzer.ts
 * Client-safe types and prompt formatting for GitHub repo analysis.
 * The actual analyzeRepo() function lives in githubAnalyzer.server.ts (server-only).
 */

import type { CodebaseIndex } from '@/lib/repoIndexTypes';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RepoContext {
  fileTree: string[];
  readme: string | null;
  packageJson: Record<string, unknown> | null;
  techStack: string[];
  summary: string;
  keyFiles: { path: string; content: string }[];
}

// ---------------------------------------------------------------------------
// Prompt formatting (client-safe)
// ---------------------------------------------------------------------------

/** Max file tree entries forwarded to the LLM prompt. */
const MAX_TREE_ENTRIES = 200;

/**
 * Formats a RepoContext as a Dutch-language prompt section for injection
 * into the Bobbette system prompt.
 */
export function repoContextToPrompt(ctx: RepoContext): string {
  const lines: string[] = [];

  lines.push('## GitHub Repository Context');
  lines.push('');
  lines.push(`**Samenvatting:** ${ctx.summary}`);

  if (ctx.techStack.length > 0) {
    lines.push(`**Tech stack:** ${ctx.techStack.join(', ')}`);
  }

  lines.push('');
  lines.push('### Bestandsstructuur');
  lines.push('```');
  const tree = ctx.fileTree.slice(0, MAX_TREE_ENTRIES);
  lines.push(...tree);
  if (ctx.fileTree.length > MAX_TREE_ENTRIES) {
    lines.push(`... en nog ${ctx.fileTree.length - MAX_TREE_ENTRIES} bestanden`);
  }
  lines.push('```');

  if (ctx.keyFiles.length > 0) {
    lines.push('');
    lines.push('### Sleutelbestanden');
    for (const kf of ctx.keyFiles) {
      lines.push('');
      lines.push(`#### \`${kf.path}\``);
      lines.push('```');
      lines.push(kf.content);
      lines.push('```');
    }
  }

  return lines.join('\n');
}

/**
 * Formats a CodebaseIndex as a codebase map for the orchestrator prompt.
 */
export function indexToPrompt(index: CodebaseIndex, techStack: string[]): string {
  const lines: string[] = [];

  lines.push('## Codebase Map');
  lines.push('');

  if (techStack.length > 0) {
    lines.push(`**Tech stack:** ${techStack.join(', ')}`);
    lines.push('');
  }

  lines.push('### Mappenstructuur');
  const sortedDirs = Object.values(index.directories)
    .sort((a, b) => a.path.localeCompare(b.path));

  for (const dir of sortedDirs) {
    const patternStr = Object.entries(dir.patterns)
      .map(([p, n]) => `${n} ${p}`)
      .join(', ');
    const summary = dir.summary ? ` -- ${dir.summary}` : '';
    lines.push(`  ${dir.path}/ (${dir.fileCount} bestanden${patternStr ? ': ' + patternStr : ''})${summary}`);
  }

  lines.push('');
  lines.push('### Belangrijkste bestanden');
  const keyFiles = Object.values(index.files)
    .filter(f => f.importedBy.length >= 2 || f.exports.length >= 3)
    .sort((a, b) => b.importedBy.length - a.importedBy.length)
    .slice(0, 30);

  for (const f of keyFiles) {
    const summary = f.summary || f.jsDoc || '';
    const exports = f.exports.length > 0 ? f.exports.slice(0, 5).join(', ') : '';
    lines.push(`  ${f.path} (${f.lines} regels)${summary ? ' -- ' + summary : ''}`);
    if (exports) lines.push(`    Exports: ${exports}`);
    if (f.importedBy.length > 0) {
      lines.push(`    Gebruikt door: ${f.importedBy.length} bestanden`);
    }
  }

  const totalFiles = Object.keys(index.files).length;
  lines.push('');
  lines.push(`Totaal: ${totalFiles} bestanden in ${Object.keys(index.directories).length} mappen`);

  return lines.join('\n');
}

/**
 * Formats the index context for a specific set of selected files.
 * Used by the task executor to show annotated file metadata alongside contents.
 */
export function indexToFileContext(index: CodebaseIndex, selectedFiles: string[]): string {
  const lines: string[] = [];

  for (const filePath of selectedFiles) {
    const entry = index.files[filePath];
    if (!entry) continue;

    const summary = entry.summary || entry.jsDoc || '';
    lines.push(`=== ${filePath} (${entry.lines} regels) ===`);
    if (summary) lines.push(`Beschrijving: ${summary}`);
    if (entry.exports.length > 0) lines.push(`Exports: ${entry.exports.join(', ')}`);
    if (entry.importedBy.length > 0) {
      lines.push(`Gebruikt door: ${entry.importedBy.slice(0, 5).join(', ')}`);
    }
    if (entry.imports.length > 0) {
      lines.push(`Importeert: ${entry.imports.slice(0, 5).join(', ')}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
