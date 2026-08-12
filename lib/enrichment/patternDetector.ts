import fs from 'fs/promises';
import path from 'path';

function getEnrichmentDir(): string {
  return process.env.ENRICHMENT_DATA_DIR || path.join(process.cwd(), 'data/enrichment');
}

function getPatternsDir(): string {
  return path.join(getEnrichmentDir(), 'patterns');
}

function getUnmatchedFile(): string {
  return path.join(getPatternsDir(), 'unmatched.jsonl');
}

export interface UnmatchedEntry {
  department: string;
  taskTitle: string;
  taskDescription: string;
  timestamp: string;
}

export interface DetectedPattern {
  department: string;
  suggestedSubType: string;
  count: number;
  evidence: string[];
}

export async function logUnmatchedTask(entry: UnmatchedEntry): Promise<void> {
  await fs.mkdir(getPatternsDir(), { recursive: true });
  await fs.appendFile(getUnmatchedFile(), JSON.stringify(entry) + '\n', 'utf-8');
}

export async function readUnmatchedEntries(): Promise<UnmatchedEntry[]> {
  try {
    const content = await fs.readFile(getUnmatchedFile(), 'utf-8');
    return content.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line) as UnmatchedEntry);
  } catch {
    return [];
  }
}

export function detectPatterns(entries: UnmatchedEntry[], minCount: number = 5): DetectedPattern[] {
  const byDept: Record<string, UnmatchedEntry[]> = {};
  for (const entry of entries) {
    if (!byDept[entry.department]) byDept[entry.department] = [];
    byDept[entry.department].push(entry);
  }

  const patterns: DetectedPattern[] = [];
  for (const [dept, deptEntries] of Object.entries(byDept)) {
    const keywords: Record<string, string[]> = {};
    for (const entry of deptEntries) {
      const words = entry.taskTitle.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      for (const word of words) {
        if (!keywords[word]) keywords[word] = [];
        keywords[word].push(entry.taskTitle);
      }
    }
    for (const [keyword, titles] of Object.entries(keywords)) {
      if (titles.length >= minCount) {
        patterns.push({
          department: dept,
          suggestedSubType: keyword,
          count: titles.length,
          evidence: [...new Set(titles)].slice(0, 5),
        });
      }
    }
  }
  return patterns;
}
