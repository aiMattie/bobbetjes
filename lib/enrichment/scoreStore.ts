import fs from 'fs/promises';
import path from 'path';
import type { TaskScore } from '@/lib/enrichment/types';

function getEnrichmentDir(): string {
  return process.env.ENRICHMENT_DATA_DIR || path.join(process.cwd(), 'data/enrichment');
}

function scoresPath(registryKey: string): string {
  return path.join(getEnrichmentDir(), registryKey, 'scores.jsonl');
}

export async function appendScore(registryKey: string, score: TaskScore): Promise<void> {
  const dir = path.join(getEnrichmentDir(), registryKey);
  await fs.mkdir(dir, { recursive: true });
  const line = JSON.stringify(score) + '\n';
  await fs.appendFile(scoresPath(registryKey), line, 'utf-8');
}

export async function getRecentScores(registryKey: string, limit: number): Promise<TaskScore[]> {
  try {
    const content = await fs.readFile(scoresPath(registryKey), 'utf-8');
    const lines = content.trim().split('\n').filter(Boolean);
    const scores = lines.map((line) => JSON.parse(line) as TaskScore);
    return scores.slice(-limit);
  } catch {
    return [];
  }
}

export async function getAverageScore(registryKey: string, lastN: number): Promise<number | null> {
  const scores = await getRecentScores(registryKey, lastN);
  if (scores.length === 0) return null;
  const sum = scores.reduce((acc, s) => acc + s.score, 0);
  return sum / scores.length;
}
