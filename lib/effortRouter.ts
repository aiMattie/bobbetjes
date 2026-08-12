// lib/effortRouter.ts
export type EffortLevel = 'low' | 'medium' | 'high' | 'max';

const DEPT_DEFAULTS: Record<string, EffortLevel> = {
  sales: 'medium',
  support: 'medium',
  hr: 'medium',
  finance: 'medium',
  legal: 'medium',
  developer: 'medium',
  devops: 'medium',
  product_owner: 'high',
  qa: 'high',
  data_analytics: 'high',
  design: 'high',
  rd: 'high',
  project_management: 'high',
  marketing: 'medium',
  scrum_master: 'medium',
  directie: 'medium',
};

const MAX_KEYWORDS = ['ontwerp', 'architectuur', 'bedenk', 'plan een', 'strategie'];
const HIGH_KEYWORDS = ['check', 'review', 'test', 'analyseer', 'evalueer', 'vergelijk'];
const LOW_KEYWORDS = ['maak', 'fix', 'verander', 'update', 'zet', 'pas aan'];

export function determineEffort(department: string, message: string): EffortLevel {
  const lower = message.toLowerCase();

  let intentEffort: EffortLevel = 'medium';
  if (MAX_KEYWORDS.some(k => lower.includes(k))) {
    intentEffort = 'max';
  } else if (HIGH_KEYWORDS.some(k => lower.includes(k))) {
    intentEffort = 'high';
  } else if (LOW_KEYWORDS.some(k => lower.includes(k))) {
    intentEffort = 'low';
  }

  const deptEffort = DEPT_DEFAULTS[department] || 'medium';

  const levels: EffortLevel[] = ['low', 'medium', 'high', 'max'];
  const deptIdx = levels.indexOf(deptEffort);
  const intentIdx = levels.indexOf(intentEffort);
  return levels[Math.max(deptIdx, intentIdx)];
}
