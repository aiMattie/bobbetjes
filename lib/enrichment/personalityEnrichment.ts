/**
 * Server-side enrichment wrapper for getBobbetjePersonality.
 * Adds steps 2 & 3 of the full 6-step fallback chain:
 *   2. Candidate store lookup (requires fs access)
 *   3. On-the-fly generation (requires LLM + fs access)
 *
 * Import this only from server components, API routes, or server actions.
 * Client components should use getBobbetjePersonality from promptRegistry directly.
 */
import { getBobbetjePersonality, buildPersonality } from '@/lib/promptRegistry';
import { loadCandidate, saveCandidate, loadAllCandidates } from '@/lib/enrichment/candidateStore';
import { generatePromptOnTheFly } from '@/lib/enrichment/promptGenerator';
import type { DepartmentType } from '@/lib/types';
import type { BobbetjePersonality } from '@/lib/promptRegistry';

export async function getBobbetjePersonalityWithEnrichment(
  bobbetjeId: string,
  bobbetjeName: string,
  departmentType: DepartmentType,
  subType?: string,
  taskContext?: { title: string; description: string },
): Promise<BobbetjePersonality> {
  // 1. Exact match in hardcoded registry (handled by base function)
  // Fast path: delegate to base function first for exact match
  if (!subType) {
    return getBobbetjePersonality(bobbetjeId, bobbetjeName, departmentType, subType, taskContext);
  }

  // 2. Check candidate store for previously generated sub-type
  try {
    const candidate = await loadCandidate(departmentType, subType);
    if (candidate && candidate.status !== 'rejected') {
      candidate.count++;
      if (candidate.count >= 5 && candidate.status === 'active') {
        candidate.status = 'promoted';
      }
      await saveCandidate(candidate);
      return buildPersonality(candidate, bobbetjeName, bobbetjeId);
    }
  } catch {
    // Candidate store unavailable
  }

  // 3. On-the-fly generation for unknown sub-type (only with taskContext)
  if (taskContext) {
    try {
      const generated = await generatePromptOnTheFly(departmentType, subType, taskContext);
      return buildPersonality(generated, bobbetjeName, bobbetjeId);
    } catch {
      // Generation failed
    }
  }

  // Fall through to base function (steps 4-6)
  return getBobbetjePersonality(bobbetjeId, bobbetjeName, departmentType, subType, taskContext);
}

/**
 * Async buildAvailableDepartmentsList that includes promoted candidates.
 * Server-side only.
 */
export async function buildAvailableDepartmentsListWithCandidates(): Promise<string> {
  const { buildAvailableDepartmentsListSync } = await import('@/lib/promptRegistry');
  const base = buildAvailableDepartmentsListSync();
  const grouped: Record<string, string[]> = {};

  // Parse existing lines back into grouped structure
  for (const line of base.split('\n')) {
    const match = line.match(/^- (\w+)(?: \((.+)\))?$/);
    if (match) {
      const dept = match[1];
      const subs = match[2] ? match[2].split(', ') : [];
      grouped[dept] = subs;
    }
  }

  try {
    const candidates = await loadAllCandidates();
    for (const c of candidates) {
      if (c.status === 'promoted' && c.subType) {
        const dept = c.department;
        if (!grouped[dept]) grouped[dept] = [];
        if (!grouped[dept].includes(c.subType)) {
          grouped[dept].push(`${c.subType}★`);
        }
      }
    }
  } catch { /* unavailable */ }

  return Object.entries(grouped)
    .map(([dept, subs]) =>
      subs.length > 0 ? `- ${dept} (${subs.join(', ')})` : `- ${dept}`,
    )
    .join('\n');
}
