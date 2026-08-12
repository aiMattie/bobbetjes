import { promises as fs } from 'fs';
import path from 'path';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';

const DEFAULT_CACHE_DIR = '/tmp/bobbetjes-repos/.index-cache';

export function getCacheKey(owner: string, repo: string, branch: string, commitSha: string): string {
  return `${owner}_${repo}_${branch}_${commitSha}`;
}

export function getCachePath(cacheKey: string, cacheDir: string = DEFAULT_CACHE_DIR): string {
  return path.join(cacheDir, `${cacheKey}.json`);
}

export async function readCache(cacheKey: string, cacheDir: string = DEFAULT_CACHE_DIR): Promise<CodebaseIndex | null> {
  const filePath = getCachePath(cacheKey, cacheDir);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as CodebaseIndex;
  } catch { return null; }
}

export async function writeCache(cacheKey: string, index: CodebaseIndex, cacheDir: string = DEFAULT_CACHE_DIR): Promise<void> {
  await fs.mkdir(cacheDir, { recursive: true });
  const filePath = getCachePath(cacheKey, cacheDir);
  await fs.writeFile(filePath, JSON.stringify(index), 'utf-8');
}

export async function cleanupCache(cacheDir: string = DEFAULT_CACHE_DIR, maxAgeDays: number = 7): Promise<void> {
  const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
  const now = Date.now();
  let entries;
  try { entries = await fs.readdir(cacheDir); } catch { return; }
  for (const entry of entries) {
    if (!entry.endsWith('.json')) continue;
    const filePath = path.join(cacheDir, entry);
    try {
      const stat = await fs.stat(filePath);
      if (now - stat.mtimeMs > maxAgeMs) await fs.unlink(filePath);
    } catch { /* skip */ }
  }
}
