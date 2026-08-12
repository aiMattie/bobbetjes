import type { CodebaseIndex, FileEntry, FilePattern } from '@/lib/repoIndexTypes';

const MAX_FILES = 15;
const MAX_DIRECT_MATCHES = 8;

const PATTERN_KEYWORDS: Partial<Record<FilePattern, string[]>> = {
  route: ['api', 'endpoint', 'route', 'handler'],
  page: ['page', 'view', 'screen'],
  component: ['component', 'button', 'form', 'modal', 'dialog'],
  model: ['model', 'schema', 'database', 'migration'],
  test: ['test', 'spec', 'testing'],
  middleware: ['middleware', 'auth', 'guard'],
  config: ['config', 'settings', 'environment'],
  style: ['style', 'css', 'design', 'layout', 'theme'],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

export function scoreFile(entry: FileEntry, keywords: string[]): number {
  let score = 0;
  const pathLower = entry.path.toLowerCase();
  const basename = pathLower.split('/').pop() ?? '';
  const exportsLower = entry.exports.map((e) => e.toLowerCase());
  const summaryLower = (entry.summary ?? '').toLowerCase();

  for (const kw of keywords) {
    if (exportsLower.some((exp) => exp.includes(kw))) score += 3;
    if (summaryLower.includes(kw)) score += 2;
    if (pathLower.includes(kw) || basename.includes(kw)) score += 1;
  }

  if (entry.pattern) {
    const patternKws = PATTERN_KEYWORDS[entry.pattern];
    if (patternKws && keywords.some((kw) => patternKws.includes(kw))) score += 1;
  }

  return score;
}

export function selectFilesFromIndex(
  index: CodebaseIndex,
  taskDescription: string
): string[] {
  const keywords = tokenize(taskDescription);
  if (keywords.length === 0) return [];

  const scored: { path: string; score: number }[] = [];
  for (const entry of Object.values(index.files)) {
    const s = scoreFile(entry, keywords);
    if (s > 0) scored.push({ path: entry.path, score: s });
  }
  scored.sort((a, b) => b.score - a.score);

  const topFiles = scored.slice(0, MAX_DIRECT_MATCHES).map((s) => s.path);
  const result = new Set(topFiles);

  for (const filePath of topFiles) {
    if (result.size >= MAX_FILES) break;
    const entry = index.files[filePath];
    if (!entry) continue;
    for (const imp of entry.imports) {
      if (result.size >= MAX_FILES) break;
      if (index.files[imp]) result.add(imp);
    }
    for (const impBy of entry.importedBy) {
      if (result.size >= MAX_FILES) break;
      if (index.files[impBy]) result.add(impBy);
    }
  }

  return Array.from(result);
}
