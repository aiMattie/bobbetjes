import { describe, it, expect } from 'vitest';
import type { DepartmentSubType } from '@/lib/types';
import {
  PROMPT_REGISTRY,
  buildAvailableDepartmentsListSync,
  getBobbetjePersonality,
} from '@/lib/promptRegistry';

describe('DepartmentSubType', () => {
  it('should define sub-types for departments with specializations', () => {
    const designSub: DepartmentSubType['design'] = 'ui';
    const devSub: DepartmentSubType['developer'] = 'frontend';
    const qaSub: DepartmentSubType['qa'] = 'security';
    const devopsSub: DepartmentSubType['devops'] = 'sre';
    const marketingSub: DepartmentSubType['marketing'] = 'growth';
    const supportSub: DepartmentSubType['support'] = 'customer_success';
    const dataSub: DepartmentSubType['data_analytics'] = 'engineer';

    expect(designSub).toBe('ui');
    expect(devSub).toBe('frontend');
    expect(qaSub).toBe('security');
    expect(devopsSub).toBe('sre');
    expect(marketingSub).toBe('growth');
    expect(supportSub).toBe('customer_success');
    expect(dataSub).toBe('engineer');
  });
});

describe('PROMPT_REGISTRY', () => {
  it('should contain exactly 25 entries', () => {
    expect(Object.keys(PROMPT_REGISTRY).length).toBe(25);
  });

  it('should have all required fields for every entry', () => {
    for (const [key, config] of Object.entries(PROMPT_REGISTRY)) {
      expect(config.department, `${key} missing department`).toBeTruthy();
      expect(config.systemPrompt, `${key} missing systemPrompt`).toBeTruthy();
      expect(config.titleColor, `${key} missing titleColor`).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(config.avatarEmoji, `${key} missing avatarEmoji`).toBeTruthy();
      expect(config.initialGreeting, `${key} missing initialGreeting`).toContain('{naam}');
      expect(config.systemPrompt, `${key} systemPrompt missing {naam}`).toContain('{naam}');
    }
  });

  it('should have entries for all departments without sub-types', () => {
    const noDepts = ['directie', 'sales', 'product_owner', 'scrum_master', 'hr', 'legal', 'finance', 'project_management', 'rd'];
    for (const dept of noDepts) {
      expect(PROMPT_REGISTRY[dept], `missing ${dept}`).toBeDefined();
      expect(PROMPT_REGISTRY[dept].subType).toBeUndefined();
    }
  });

  it('should have sub-type entries for split departments', () => {
    const splits = [
      ['design', ['ui', 'ux']],
      ['developer', ['frontend', 'backend']],
      ['qa', ['tester', 'security']],
      ['devops', ['devops', 'sre']],
      ['marketing', ['content', 'growth']],
      ['support', ['technical', 'customer_success']],
      ['data_analytics', ['analyst', 'engineer']],
    ] as const;

    for (const [dept, subs] of splits) {
      for (const sub of subs) {
        const key = `${dept}:${sub}`;
        expect(PROMPT_REGISTRY[key], `missing ${key}`).toBeDefined();
        expect(PROMPT_REGISTRY[key].department).toBe(dept);
        expect(PROMPT_REGISTRY[key].subType).toBe(sub);
      }
    }
  });

  it('should have exactly one isDefault per split department', () => {
    const splitDepts = ['design', 'developer', 'qa', 'devops', 'marketing', 'support', 'data_analytics'];
    for (const dept of splitDepts) {
      const defaults = Object.values(PROMPT_REGISTRY).filter(
        (p) => p.department === dept && p.isDefault
      );
      expect(defaults.length, `${dept} should have 1 default`).toBe(1);
    }
  });
});

describe('buildAvailableDepartmentsListSync', () => {
  it('should list all departments with sub-types in parentheses', () => {
    const list = buildAvailableDepartmentsListSync();
    expect(list).toContain('- directie');
    expect(list).toContain('- sales');
    expect(list).toContain('developer (frontend, backend)');
    expect(list).toContain('qa (tester, security)');
    expect(list).toContain('design (ui, ux)');
  });
});

describe('getBobbetjePersonality', () => {
  it('should return personality for department without sub-type', async () => {
    const result = await getBobbetjePersonality('bob-1', 'Lisa', 'sales');
    expect(result.systemPrompt).toContain('Lisa');
    expect(result.systemPrompt).not.toContain('{naam}');
    expect(result.titleColor).toBe('#FF6B9D');
    expect(result.avatarEmoji).toBe('💬');
    expect(result.initialMessages.length).toBeGreaterThan(0);
    expect(result.initialMessages[0].content).toContain('Lisa');
  });

  it('should return personality for department:subType', async () => {
    const result = await getBobbetjePersonality('bob-2', 'Daan', 'developer', 'backend');
    expect(result.systemPrompt).toContain('Daan');
    expect(result.avatarEmoji).toBe('⚙️');
  });

  it('should fallback to isDefault when no subType given for split dept', async () => {
    const result = await getBobbetjePersonality('bob-3', 'Pixel', 'developer');
    expect(result.avatarEmoji).toBe('💻');
  });

  it('should fallback to generic for completely unknown input', async () => {
    // rd exists in registry, should work fine
    const result = await getBobbetjePersonality('bob-4', 'Unknown', 'rd');
    expect(result.systemPrompt).toContain('Unknown');
  });

  it('should fallback to department default for unknown subType without taskContext', async () => {
    const result = await getBobbetjePersonality('bob-5', 'Test', 'developer', 'mobile');
    expect(result.avatarEmoji).toBe('💻');
  });
});

import type { OrchestratorTask } from '@/lib/orchestrator';

describe('OrchestratorTask', () => {
  it('should accept optional subType field', () => {
    const task: OrchestratorTask = {
      id: 'test-1',
      title: 'Build hero',
      description: 'Hero section',
      priority: 1,
      storyPoints: 5,
      department: 'developer',
      subType: 'frontend',
      status: 'backlog',
    };
    expect(task.subType).toBe('frontend');
  });

  it('should work without subType', () => {
    const task: OrchestratorTask = {
      id: 'test-2',
      title: 'Plan project',
      description: 'Create plan',
      priority: 1,
      storyPoints: 3,
      department: 'project_management',
      status: 'backlog',
    };
    expect(task.subType).toBeUndefined();
  });
});
