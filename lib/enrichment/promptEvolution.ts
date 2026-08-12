import fs from 'fs/promises';
import path from 'path';
import { chatWithLLM } from '@/lib/llmClient';
import { getRecentScores, getAverageScore } from '@/lib/enrichment/scoreStore';
import type { TaskScore, PromptHistoryEntry } from '@/lib/enrichment/types';

function getEnrichmentDir(): string {
  return process.env.ENRICHMENT_DATA_DIR || path.join(process.cwd(), 'data/enrichment');
}
const MIN_SAMPLES = 10;
const SCORE_THRESHOLD = 6;
const MIN_TASKS_BETWEEN_UPDATES = 10;

export function shouldEvolvePrompt(avgScore: number, sampleCount: number, threshold: number = SCORE_THRESHOLD): boolean {
  return sampleCount >= MIN_SAMPLES && avgScore < threshold;
}

export function buildEvolutionPrompt(currentPrompt: string, lowScores: TaskScore[]): string {
  const feedbackList = lowScores
    .map((s) => `- Score ${s.score}/10: ${s.feedback}`)
    .join('\n');

  return `Je bent een prompt-engineer. De volgende system prompt presteert ondermaats.

HUIDIGE PROMPT:
${currentPrompt}

FEEDBACK (laagst scorende taken):
${feedbackList}

Verbeter de prompt zodat deze beter presteert op de genoemde punten.
Behoud de bestaande structuur (persoonlijkheid, chatregels, werkregels).
Behoud {naam} placeholders.
Antwoord ALLEEN met de verbeterde prompt tekst, geen uitleg.`;
}

export async function checkAndEvolvePrompt(registryKey: string, currentPrompt: string): Promise<string | null> {
  const avgScore = await getAverageScore(registryKey, MIN_SAMPLES);
  if (avgScore === null) return null;

  const scores = await getRecentScores(registryKey, MIN_SAMPLES);
  if (!shouldEvolvePrompt(avgScore, scores.length)) return null;

  const historyPath = path.join(getEnrichmentDir(), registryKey, 'prompt-history.jsonl');
  let lastVersion = 0;
  try {
    const content = await fs.readFile(historyPath, 'utf-8');
    const lines = content.trim().split('\n').filter(Boolean);
    if (lines.length > 0) {
      const last = JSON.parse(lines[lines.length - 1]) as PromptHistoryEntry;
      lastVersion = last.version;
      const tasksSinceLastUpdate = scores.filter(
        (s) => new Date(s.timestamp) > new Date(last.timestamp),
      ).length;
      if (tasksSinceLastUpdate < MIN_TASKS_BETWEEN_UPDATES) return null;
    }
  } catch { /* no history */ }

  const lowScores = scores.filter((s) => s.score < SCORE_THRESHOLD).slice(-5);
  const evolutionPrompt = buildEvolutionPrompt(currentPrompt, lowScores);

  const improved = await chatWithLLM({
    messages: [{ role: 'user', content: evolutionPrompt }],
    role: 'planning',
    temperature: 0.1,
    maxTokens: 2048,
  });

  const dir = path.join(getEnrichmentDir(), registryKey);
  await fs.mkdir(dir, { recursive: true });

  const entry: PromptHistoryEntry = {
    version: lastVersion + 1,
    prompt: improved.content.trim(),
    timestamp: new Date().toISOString(),
    reason: `Average score ${avgScore.toFixed(1)} < ${SCORE_THRESHOLD} over ${scores.length} tasks`,
  };

  await fs.appendFile(historyPath, JSON.stringify(entry) + '\n', 'utf-8');
  return improved.content.trim();
}
