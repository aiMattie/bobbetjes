import type { DepartmentType } from '@/lib/types';
import type { DepartmentPromptConfig } from '@/lib/promptRegistry';

/** Score entry appended after each task execution */
export interface TaskScore {
  taskId: string;
  score: number;
  feedback: string;
  timestamp: string;
}

/** Candidate sub-type discovered by pattern detection or on-the-fly generation */
export interface CandidateSubType extends DepartmentPromptConfig {
  evidence: string[];
  count: number;
  status: 'active' | 'promoted' | 'rejected';
  createdAt: string;
  generatedFrom?: string;
}

/** Bobbetje memory (per department:subType, per user) */
export interface BobbetjeMemory {
  department: DepartmentType;
  subType?: string;
  projectCount: number;
  expertise: { topic: string; count: number; lastSeen: string }[];
  learnedPatterns: string[];
  level: number;
  totalXP: number;
}

/** Prompt history entry (append-only) */
export interface PromptHistoryEntry {
  version: number;
  prompt: string;
  timestamp: string;
  reason: string;
}

/** Registry key format */
export function registryKey(department: string, subType?: string): string {
  return subType ? `${department}:${subType}` : department;
}
