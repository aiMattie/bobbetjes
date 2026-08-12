// lib/promptTemplates.ts
// Builds system prompts from department/bobbetje base + add-on layers.
// Used by cliSession.ts when starting new CLI conversations.

import { PROMPT_REGISTRY } from '@/lib/promptRegistry';
import type { DepartmentType } from '@/lib/types';

export interface PromptAddon {
  id: string;
  content: string;
  priority: number; // Lower = earlier in prompt
}

/**
 * Get the base system prompt for a department (with optional sub-type).
 * Falls back to the department default if no exact match.
 */
export function getDepartmentBasePrompt(
  department: DepartmentType,
  subType?: string,
  bobbetjeNaam?: string,
): string {
  // Try exact match with sub-type
  if (subType) {
    const exact = PROMPT_REGISTRY[`${department}:${subType}`];
    if (exact) {
      return bobbetjeNaam
        ? exact.systemPrompt.replaceAll('{naam}', bobbetjeNaam)
        : exact.systemPrompt;
    }
  }

  // Try department without sub-type
  const dept = PROMPT_REGISTRY[department];
  if (dept) {
    return bobbetjeNaam
      ? dept.systemPrompt.replaceAll('{naam}', bobbetjeNaam)
      : dept.systemPrompt;
  }

  // Try default sub-type for department
  const defaultEntry = Object.values(PROMPT_REGISTRY).find(
    (p) => p.department === department && p.isDefault,
  );
  if (defaultEntry) {
    return bobbetjeNaam
      ? defaultEntry.systemPrompt.replaceAll('{naam}', bobbetjeNaam)
      : defaultEntry.systemPrompt;
  }

  // Generic fallback
  const name = bobbetjeNaam || 'een medewerker';
  return `Je bent ${name}, een medewerker bij Bobbetjes B.V.
Je bent vriendelijk en behulpzaam. Je praat altijd Nederlands.`;
}

/**
 * Build a full system prompt from base department prompt + stacked add-ons.
 * Add-ons are sorted by priority (lower first) and appended after the base.
 */
export function buildSystemPrompt(
  department: DepartmentType,
  options?: {
    subType?: string;
    bobbetjeNaam?: string;
    addons?: PromptAddon[];
  },
): string {
  const base = getDepartmentBasePrompt(
    department,
    options?.subType,
    options?.bobbetjeNaam,
  );

  if (!options?.addons || options.addons.length === 0) {
    return base;
  }

  const sorted = [...options.addons].sort((a, b) => a.priority - b.priority);
  const addonText = sorted.map((a) => a.content).join('\n\n');

  return `${base}\n\n★ EXTRA INSTRUCTIES:\n${addonText}`;
}
