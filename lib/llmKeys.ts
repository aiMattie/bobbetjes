'use client';

import { STORAGE_KEYS } from '@/lib/localGameState';
import type { LLMProvider, ModelRole, ModelAssignment } from '@/lib/types';
import { DEFAULT_MODELS } from '@/lib/types';

// Re-export for convenience
export type { LLMProvider };

// ─── Storage shape ──────────────────────────────────────────────────────────

interface StoredKeys {
  claude?: string;
  openai?: string;
  gemini?: string;
  grok?: string;
  ollama?: string; // Ollama base URL (e.g. http://localhost:11434)
  preferred: LLMProvider | null;
}

const MODEL_ASSIGNMENTS_KEY = 'bobbetjes_model_assignments';

const ALL_PROVIDERS: LLMProvider[] = ['claude', 'openai', 'gemini', 'grok', 'ollama'];

/** When true, server-side CLI profiles handle LLM auth — no client-side API keys needed */
const SERVER_PROFILES_ACTIVE = process.env.NEXT_PUBLIC_REQUIRE_LOGIN === 'true';

// ─── Key management ─────────────────────────────────────────────────────────

function loadKeys(): StoredKeys {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.API_KEYS);
    if (!raw) return { preferred: null };
    return JSON.parse(raw) as StoredKeys;
  } catch {
    return { preferred: null };
  }
}

function persistKeys(keys: StoredKeys): void {
  try {
    localStorage.setItem(STORAGE_KEYS.API_KEYS, JSON.stringify(keys));
  } catch (e) {
    console.error('Kan API keys niet opslaan:', e);
  }
}

export function saveApiKey(provider: LLMProvider, key: string): void {
  const keys = loadKeys();
  keys[provider] = key;
  if (!keys.preferred) {
    keys.preferred = provider;
  }
  persistKeys(keys);
}

export function getApiKey(provider: LLMProvider): string | null {
  const keys = loadKeys();
  return keys[provider] ?? null;
}

export function getPreferredProvider(): LLMProvider | null {
  const keys = loadKeys();
  return keys.preferred;
}

export function setPreferredProvider(provider: LLMProvider): void {
  const keys = loadKeys();
  keys.preferred = provider;
  persistKeys(keys);
}

export function removeApiKey(provider: LLMProvider): void {
  const keys = loadKeys();
  delete keys[provider];
  if (keys.preferred === provider) {
    const remaining = ALL_PROVIDERS.find((p) => p !== provider && keys[p]);
    keys.preferred = remaining ?? null;
  }
  persistKeys(keys);
}

export function hasAnyKey(): boolean {
  if (SERVER_PROFILES_ACTIVE) return true;
  const keys = loadKeys();
  return ALL_PROVIDERS.some((p) => !!keys[p]);
}

export function getAllConfiguredProviders(): LLMProvider[] {
  const keys = loadKeys();
  return ALL_PROVIDERS.filter((p) => !!keys[p]);
}

// ─── Model assignments per role ─────────────────────────────────────────────

function loadAssignments(): Partial<Record<ModelRole, ModelAssignment>> {
  try {
    const raw = localStorage.getItem(MODEL_ASSIGNMENTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<ModelRole, ModelAssignment>>;
  } catch {
    return {};
  }
}

function persistAssignments(a: Partial<Record<ModelRole, ModelAssignment>>): void {
  try {
    localStorage.setItem(MODEL_ASSIGNMENTS_KEY, JSON.stringify(a));
  } catch (e) {
    console.error('Kan model assignments niet opslaan:', e);
  }
}

export function getModelAssignment(role: ModelRole): ModelAssignment | null {
  const assignments = loadAssignments();
  return assignments[role] ?? null;
}

export function setModelAssignment(role: ModelRole, assignment: ModelAssignment): void {
  const assignments = loadAssignments();
  assignments[role] = assignment;
  persistAssignments(assignments);
}

export function getAllModelAssignments(): Partial<Record<ModelRole, ModelAssignment>> {
  return loadAssignments();
}

/**
 * Resolve which provider + model + apiKey to use for a given role.
 * Falls back to preferred provider with its default model.
 */
export function resolveForRole(role?: ModelRole): {
  provider: LLMProvider;
  model: string;
  apiKey: string;
} {
  // Check role-specific assignment first
  if (role) {
    const assignment = getModelAssignment(role);
    if (assignment) {
      const key = getApiKey(assignment.provider);
      if (key) {
        return {
          provider: assignment.provider,
          model: assignment.model,
          apiKey: key,
        };
      }
    }
  }

  // Fall back to preferred provider
  const provider = getPreferredProvider() || 'claude';
  const apiKey = getApiKey(provider);

  // Server-side profiles: send 'oauth' so the proxy reads from CLI profile dir
  if (!apiKey && SERVER_PROFILES_ACTIVE) {
    return {
      provider,
      model: DEFAULT_MODELS[provider],
      apiKey: 'oauth',
    };
  }

  if (!apiKey) {
    throw new Error('Geen API key geconfigureerd voor ' + provider);
  }

  return {
    provider,
    model: DEFAULT_MODELS[provider],
    apiKey,
  };
}

/** Whether server-side CLI profiles handle LLM auth (hides API key UI) */
export function useServerProfiles(): boolean {
  return SERVER_PROFILES_ACTIVE;
}
