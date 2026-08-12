import { describe, it, expect } from 'vitest';

type EffortLevel = 'low' | 'medium' | 'high' | 'max';

// Inline the logic for testing without imports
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

function determineEffort(department: string, message: string): EffortLevel {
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

describe('determineEffort', () => {
  it('returns medium for general sales chat', () => {
    expect(determineEffort('sales', 'Hoe gaat het met het project?')).toBe('medium');
  });

  it('returns high for product_owner by default', () => {
    expect(determineEffort('product_owner', 'Hoe gaat het?')).toBe('high');
  });

  it('bumps to max for design keywords', () => {
    expect(determineEffort('sales', 'Ontwerp een nieuw logo')).toBe('max');
  });

  it('returns medium for simple task execution (dept floor applies)', () => {
    expect(determineEffort('developer', 'Maak de button rood')).toBe('medium');
  });

  it('bumps to high when review keyword in developer context', () => {
    expect(determineEffort('developer', 'Review deze code')).toBe('high');
  });

  it('takes max of dept and intent (product_owner + low keyword still high)', () => {
    expect(determineEffort('product_owner', 'Fix deze typo')).toBe('high');
  });

  it('returns max for architecture keywords', () => {
    expect(determineEffort('developer', 'Bedenk een oplossing voor de database')).toBe('max');
  });

  it('returns medium for unknown department', () => {
    expect(determineEffort('unknown_dept', 'Hello')).toBe('medium');
  });
});
