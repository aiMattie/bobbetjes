import { chatWithLLM } from '@/lib/llmClient';
import { writeCache, getCacheKey } from '@/lib/repoIndexCache';
import { CHEAP_MODELS } from '@/lib/repoIndexTypes';
import type { CodebaseIndex, FileEntry } from '@/lib/repoIndexTypes';
import type { LLMProvider } from '@/lib/types';

/** Self-explanatory patterns that don't need LLM summaries */
const SKIP_PATTERNS = new Set(['config', 'test', 'migration', 'seed', 'style']);

/**
 * Returns FileEntry[] that need LLM summaries.
 * Excludes:
 * - Files that already have jsDoc
 * - Self-explanatory patterns (config, test, migration, seed, style)
 * - Files with meaningful exports (more than just ['default'] or empty)
 */
export function filesToEnrich(index: CodebaseIndex): FileEntry[] {
  return Object.values(index.files).filter((entry) => {
    // Already documented
    if (entry.jsDoc) return false;
    // Self-explanatory pattern
    if (entry.pattern && SKIP_PATTERNS.has(entry.pattern)) return false;
    // Has meaningful (non-default) exports
    const meaningfulExports = entry.exports.filter((e) => e !== 'default');
    if (meaningfulExports.length >= 2) return false;
    return true;
  });
}

/**
 * Builds a prompt asking for JSON with architecture overview, directory summaries, and key files.
 */
export function buildArchitecturePrompt(index: CodebaseIndex, techStack: string[]): string {
  const dirs = Object.values(index.directories);
  const dirLines = dirs.map((d) => {
    const patterns = Object.entries(d.patterns)
      .map(([k, v]) => `${k}:${v}`)
      .join(', ');
    return `  ${d.path}/ (${d.fileCount} files${patterns ? ', ' + patterns : ''})`;
  });

  return `Analyseer deze codebase en geef een architectuuroverzicht.

Tech stack: ${techStack.join(', ')}

Directories:
${dirLines.join('\n')}

Geef een JSON-object met:
{
  "overview": "1-2 zinnen over wat deze codebase doet en hoe het is gestructureerd",
  "directories": {
    "<pad>": "korte beschrijving van wat in deze directory staat"
  },
  "keyFiles": ["lijst van maximaal 5 belangrijke bestanden"]
}

Reageer alleen met het JSON-object, geen extra tekst.`;
}

/**
 * Builds a prompt for batch file summaries.
 */
export function buildFileSummaryBatch(entries: FileEntry[]): string {
  const fileLines = entries.map((e) => {
    const parts: string[] = [`${e.path} (${e.lines} lines)`];
    if (e.pattern) parts.push(`pattern:${e.pattern}`);
    if (e.exports.length > 0) parts.push(`exports:${e.exports.join(',')}`);
    if (e.imports.length > 0) parts.push(`imports:${e.imports.slice(0, 3).join(',')}`);
    return `  ${parts.join(' | ')}`;
  });

  return `Geef voor elk van deze bestanden een korte samenvatting (1 zin) van wat het doet.

Bestanden:
${fileLines.join('\n')}

Geef een JSON-object met bestandspad als sleutel en samenvatting als waarde:
{
  "<bestandspad>": "wat dit bestand doet"
}

Reageer alleen met het JSON-object, geen extra tekst.`;
}

/**
 * Merges architecture LLM result into the index.
 * Handles directory keys with or without trailing slash.
 */
export function mergeArchitectureResult(
  index: CodebaseIndex,
  result: { overview: string; directories: Record<string, string>; keyFiles: string[] },
): void {
  for (const [key, summary] of Object.entries(result.directories)) {
    // Try exact match first, then with/without trailing slash
    const normalizedKey = key.replace(/\/$/, '');
    if (index.directories[normalizedKey]) {
      index.directories[normalizedKey].summary = summary;
    } else if (index.directories[key]) {
      index.directories[key].summary = summary;
    }
  }
}

/**
 * Merges file summaries into the index.
 */
export function mergeFileSummaries(
  index: CodebaseIndex,
  summaries: Record<string, string>,
): void {
  for (const [path, summary] of Object.entries(summaries)) {
    if (index.files[path]) {
      index.files[path].summary = summary;
    }
  }
}

/**
 * Extracts a JSON object from an LLM response string.
 */
function extractJson(text: string): Record<string, unknown> {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON found in LLM response');
  return JSON.parse(match[0]) as Record<string, unknown>;
}

/**
 * Main enrichment function. Calls LLM to add architecture overviews and file summaries.
 */
export async function enrichIndex(
  index: CodebaseIndex,
  techStack: string[],
  provider: LLMProvider,
): Promise<void> {
  index.meta.enrichmentStatus = 'enriching';

  const cheapModel = CHEAP_MODELS[provider];

  // Step 1: Architecture overview
  const archPrompt = buildArchitecturePrompt(index, techStack);
  const archResponse = await chatWithLLM({
    provider,
    model: cheapModel,
    temperature: 0.1,
    maxTokens: 2048,
    messages: [{ role: 'user', content: archPrompt }],
  });

  try {
    const archResult = extractJson(archResponse.content) as {
      overview: string;
      directories: Record<string, string>;
      keyFiles: string[];
    };
    mergeArchitectureResult(index, archResult);
  } catch {
    // Continue even if architecture parse fails
  }

  // Step 2: File summaries in batches of 20
  const toEnrich = filesToEnrich(index);
  const BATCH_SIZE = 20;

  for (let i = 0; i < toEnrich.length; i += BATCH_SIZE) {
    const batch = toEnrich.slice(i, i + BATCH_SIZE);
    const batchPrompt = buildFileSummaryBatch(batch);

    try {
      const batchResponse = await chatWithLLM({
        provider,
        model: cheapModel,
        temperature: 0.1,
        maxTokens: 2048,
        messages: [{ role: 'user', content: batchPrompt }],
      });

      const summaries = extractJson(batchResponse.content) as Record<string, string>;
      mergeFileSummaries(index, summaries);
    } catch {
      // Continue with next batch
    }
  }

  // Step 3: Mark complete and write to cache
  index.meta.enrichmentStatus = 'complete';
  const cacheKey = getCacheKey(
    index.meta.owner,
    index.meta.repo,
    index.meta.branch,
    index.meta.commitSha,
  );
  await writeCache(cacheKey, index);
}
