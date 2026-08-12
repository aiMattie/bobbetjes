import type { BobbetjeMemory } from '@/lib/enrichment/types';
import { registryKey } from '@/lib/enrichment/types';

const MEMORY_PREFIX = 'bobbetjes_memory_';

export function getGuestMemory(department: string, subType?: string): BobbetjeMemory | null {
  if (typeof window === 'undefined') return null;
  try {
    const key = MEMORY_PREFIX + registryKey(department, subType);
    const data = localStorage.getItem(key);
    return data ? (JSON.parse(data) as BobbetjeMemory) : null;
  } catch {
    return null;
  }
}

export function saveGuestMemory(memory: BobbetjeMemory): void {
  if (typeof window === 'undefined') return;
  const key = MEMORY_PREFIX + registryKey(memory.department, memory.subType);
  localStorage.setItem(key, JSON.stringify(memory));
}

const XP_PER_TASK = 25;
const XP_BONUS_HIGH_SCORE = 15;
const XP_NEW_TOPIC = 10;
const XP_REPEAT_TOPIC = 5;
const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000];

export function calculateLevel(totalXP: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVEL_THRESHOLDS[i]) return i + 1;
  }
  return 1;
}

export function updateMemoryAfterTask(
  memory: BobbetjeMemory,
  taskDescription: string,
  score?: number,
  learnedPattern?: string,
): BobbetjeMemory {
  const updated = { ...memory, expertise: [...memory.expertise], learnedPatterns: [...memory.learnedPatterns] };
  updated.projectCount++;

  let xpGain = XP_PER_TASK;
  if (score !== undefined && score >= 8) xpGain += XP_BONUS_HIGH_SCORE;

  const topic = extractTopic(taskDescription);
  if (topic) {
    const existing = updated.expertise.find((e) => e.topic === topic);
    if (existing) {
      existing.count++;
      existing.lastSeen = new Date().toISOString().split('T')[0];
      xpGain += XP_REPEAT_TOPIC;
    } else {
      updated.expertise.push({ topic, count: 1, lastSeen: new Date().toISOString().split('T')[0] });
      xpGain += XP_NEW_TOPIC;
    }
    updated.expertise.sort((a, b) => b.count - a.count);
    updated.expertise = updated.expertise.slice(0, 10);
  }

  if (learnedPattern && !updated.learnedPatterns.includes(learnedPattern)) {
    updated.learnedPatterns.push(learnedPattern);
    updated.learnedPatterns = updated.learnedPatterns.slice(-10);
  }

  updated.totalXP += xpGain;
  updated.level = calculateLevel(updated.totalXP);
  return updated;
}

export function buildMemoryContext(memory: BobbetjeMemory): string {
  if (memory.level < 2) return '';
  const parts: string[] = [`\n★ JOUW ERVARING:`, `Je hebt ${memory.projectCount} projecten afgerond.`];

  if (memory.level >= 2 && memory.expertise.length > 0) {
    const topTopics = memory.expertise.slice(0, 3).map((e) => e.topic).join(', ');
    parts.push(`Je specialiteiten: ${topTopics}.`);
  }

  if (memory.level >= 3 && memory.learnedPatterns.length > 0) {
    parts.push('Wat je geleerd hebt:');
    for (const pattern of memory.learnedPatterns.slice(0, 5)) {
      parts.push(`- ${pattern}`);
    }
  }
  return parts.join('\n');
}

function extractTopic(description: string): string | null {
  const words = description.toLowerCase().replace(/[^a-z0-9\s\-]/g, '').split(/\s+/).filter((w) => w.length > 3).slice(0, 3);
  return words.length > 0 ? words.join('-') : null;
}

export function createEmptyMemory(department: string, subType?: string): BobbetjeMemory {
  return { department: department as BobbetjeMemory['department'], subType, projectCount: 0, expertise: [], learnedPatterns: [], level: 1, totalXP: 0 };
}
