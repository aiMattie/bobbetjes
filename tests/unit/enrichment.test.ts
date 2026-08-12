import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import type { CandidateSubType, TaskScore } from '@/lib/enrichment/types';
import { registryKey } from '@/lib/enrichment/types';

// Use a temp directory so tests are not blocked by root-owned data/
const TEMP_ENRICHMENT = path.join(os.tmpdir(), 'bobbetjes-test-enrichment');
const TEST_DIR = path.join(TEMP_ENRICHMENT, 'candidates');

// Set env var before any module import
process.env.ENRICHMENT_DATA_DIR = TEMP_ENRICHMENT;

// Import after env var is set
import {
  loadCandidate,
  saveCandidate,
  loadAllCandidates,
} from '@/lib/enrichment/candidateStore';
import { buildGeneratorPrompt } from '@/lib/enrichment/promptGenerator';
import {
  appendScore,
  getRecentScores,
  getAverageScore,
} from '@/lib/enrichment/scoreStore';
import {
  shouldEvolvePrompt,
  buildEvolutionPrompt,
} from '@/lib/enrichment/promptEvolution';
import {
  calculateLevel,
  updateMemoryAfterTask,
  buildMemoryContext,
  createEmptyMemory,
} from '@/lib/enrichment/memoryStore';
import { detectPatterns } from '@/lib/enrichment/patternDetector';
import type { UnmatchedEntry } from '@/lib/enrichment/patternDetector';

beforeAll(async () => {
  await fs.mkdir(TEST_DIR, { recursive: true });
});

afterAll(async () => {
  await fs.rm(TEMP_ENRICHMENT, { recursive: true, force: true });
  delete process.env.ENRICHMENT_DATA_DIR;
});

describe('registryKey', () => {
  it('should return department without subType', () => {
    expect(registryKey('sales')).toBe('sales');
  });
  it('should return department:subType with subType', () => {
    expect(registryKey('developer', 'frontend')).toBe('developer:frontend');
  });
});

describe('candidateStore', () => {
  beforeEach(async () => {
    try {
      const files = await fs.readdir(TEST_DIR);
      for (const f of files) {
        if (f.startsWith('developer:__test_')) await fs.unlink(path.join(TEST_DIR, f));
      }
    } catch { /* dir may not exist yet */ }
  });

  it('should save and load a candidate', async () => {
    const candidate: CandidateSubType = {
      department: 'developer',
      subType: '__test_mobile',
      systemPrompt: 'Test prompt for {naam}',
      titleColor: '#6366F1',
      avatarEmoji: '📱',
      initialGreeting: '★ Hey {naam}!',
      evidence: ['task 1'],
      count: 1,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    await saveCandidate(candidate);
    const loaded = await loadCandidate('developer', '__test_mobile');
    expect(loaded).not.toBeNull();
    expect(loaded!.subType).toBe('__test_mobile');
    expect(loaded!.count).toBe(1);

    // Cleanup (afterAll handles full dir removal, but clean up immediately too)
    await fs.unlink(path.join(TEST_DIR, 'developer:__test_mobile.json')).catch(() => {});
  });

  it('should return null for non-existent candidate', async () => {
    const loaded = await loadCandidate('developer', '__test_nonexistent');
    expect(loaded).toBeNull();
  });

  it('should load all non-rejected candidates', async () => {
    const all = await loadAllCandidates();
    expect(Array.isArray(all)).toBe(true);
  });
});

describe('promptGenerator', () => {
  it('should build a generator prompt with department context', () => {
    const prompt = buildGeneratorPrompt(
      'developer',
      'mobile',
      { title: 'Build mobile nav', description: 'Bottom tabs navigation' },
      'Je bent {naam}, een frontend developer...',
    );
    expect(prompt).toContain('developer');
    expect(prompt).toContain('mobile');
    expect(prompt).toContain('Build mobile nav');
    expect(prompt).toContain('frontend developer');
  });
});

describe('scoreStore', () => {
  const testKey = 'developer:__test_scores';

  beforeEach(async () => {
    // Clean up test scores file
    const scoresFile = path.join(TEMP_ENRICHMENT, testKey, 'scores.jsonl');
    await fs.unlink(scoresFile).catch(() => {});
  });

  it('should return empty array for non-existent scores', async () => {
    const scores = await getRecentScores('developer:__nonexistent', 10);
    expect(scores).toEqual([]);
  });

  it('should return null average for non-existent key', async () => {
    const avg = await getAverageScore('developer:__nonexistent', 10);
    expect(avg).toBeNull();
  });

  it('should append and retrieve scores', async () => {
    const score1: TaskScore = { taskId: 'task-1', score: 7, feedback: 'Good work', timestamp: new Date().toISOString() };
    const score2: TaskScore = { taskId: 'task-2', score: 9, feedback: 'Excellent', timestamp: new Date().toISOString() };

    await appendScore(testKey, score1);
    await appendScore(testKey, score2);

    const scores = await getRecentScores(testKey, 10);
    expect(scores.length).toBe(2);
    expect(scores[0].taskId).toBe('task-1');
    expect(scores[1].taskId).toBe('task-2');
  });

  it('should respect the limit in getRecentScores', async () => {
    for (let i = 0; i < 5; i++) {
      await appendScore(testKey, {
        taskId: `task-${i}`,
        score: i + 1,
        feedback: `Feedback ${i}`,
        timestamp: new Date().toISOString(),
      });
    }

    const scores = await getRecentScores(testKey, 3);
    expect(scores.length).toBe(3);
    expect(scores[0].taskId).toBe('task-2'); // last 3: 2, 3, 4
    expect(scores[2].taskId).toBe('task-4');
  });

  it('should calculate average score correctly', async () => {
    await appendScore(testKey, { taskId: 't1', score: 6, feedback: '', timestamp: new Date().toISOString() });
    await appendScore(testKey, { taskId: 't2', score: 8, feedback: '', timestamp: new Date().toISOString() });
    await appendScore(testKey, { taskId: 't3', score: 10, feedback: '', timestamp: new Date().toISOString() });

    const avg = await getAverageScore(testKey, 10);
    expect(avg).toBeCloseTo(8.0);
  });
});

describe('promptEvolution', () => {
  describe('shouldEvolvePrompt', () => {
    it('should return false when sample count is below minimum', () => {
      expect(shouldEvolvePrompt(4.0, 5)).toBe(false);
    });

    it('should return false when average score meets threshold', () => {
      expect(shouldEvolvePrompt(7.0, 15)).toBe(false);
    });

    it('should return true when enough samples and avg below threshold', () => {
      expect(shouldEvolvePrompt(4.5, 10)).toBe(true);
    });

    it('should use custom threshold when provided', () => {
      expect(shouldEvolvePrompt(6.5, 10, 7)).toBe(true);
      expect(shouldEvolvePrompt(7.5, 10, 7)).toBe(false);
    });

    it('should return false exactly at threshold', () => {
      expect(shouldEvolvePrompt(6.0, 10)).toBe(false);
    });
  });

  describe('buildEvolutionPrompt', () => {
    it('should include current prompt in output', () => {
      const currentPrompt = 'Je bent {naam}, een developer.';
      const result = buildEvolutionPrompt(currentPrompt, []);
      expect(result).toContain(currentPrompt);
    });

    it('should include low score feedback', () => {
      const scores: TaskScore[] = [
        { taskId: 'a', score: 3, feedback: 'Code was not working', timestamp: '' },
        { taskId: 'b', score: 4, feedback: 'Missing error handling', timestamp: '' },
      ];
      const result = buildEvolutionPrompt('prompt', scores);
      expect(result).toContain('Score 3/10: Code was not working');
      expect(result).toContain('Score 4/10: Missing error handling');
    });

    it('should contain instructions to preserve {naam} placeholder', () => {
      const result = buildEvolutionPrompt('prompt', []);
      expect(result).toContain('{naam}');
    });
  });
});

describe('memoryStore', () => {
  describe('calculateLevel', () => {
    it('should return level 1 for 0 XP', () => {
      expect(calculateLevel(0)).toBe(1);
    });

    it('should return level 2 at 100 XP', () => {
      expect(calculateLevel(100)).toBe(2);
    });

    it('should return level 3 at 300 XP', () => {
      expect(calculateLevel(300)).toBe(3);
    });

    it('should return level 4 at 600 XP', () => {
      expect(calculateLevel(600)).toBe(4);
    });

    it('should return level 5 at 1000 XP', () => {
      expect(calculateLevel(1000)).toBe(5);
    });

    it('should return correct level for intermediate XP values', () => {
      expect(calculateLevel(50)).toBe(1);
      expect(calculateLevel(150)).toBe(2);
      expect(calculateLevel(500)).toBe(3);
      expect(calculateLevel(999)).toBe(4);
    });
  });

  describe('createEmptyMemory', () => {
    it('should create memory with default values', () => {
      const mem = createEmptyMemory('developer');
      expect(mem.department).toBe('developer');
      expect(mem.subType).toBeUndefined();
      expect(mem.projectCount).toBe(0);
      expect(mem.expertise).toEqual([]);
      expect(mem.learnedPatterns).toEqual([]);
      expect(mem.level).toBe(1);
      expect(mem.totalXP).toBe(0);
    });

    it('should include subType when provided', () => {
      const mem = createEmptyMemory('developer', 'frontend');
      expect(mem.subType).toBe('frontend');
    });
  });

  describe('updateMemoryAfterTask', () => {
    it('should increment projectCount', () => {
      const mem = createEmptyMemory('developer');
      const updated = updateMemoryAfterTask(mem, 'Build a hero section');
      expect(updated.projectCount).toBe(1);
    });

    it('should gain base XP per task', () => {
      const mem = createEmptyMemory('developer');
      const updated = updateMemoryAfterTask(mem, 'Build a hero section');
      expect(updated.totalXP).toBeGreaterThan(0);
    });

    it('should gain bonus XP for high score', () => {
      const mem = createEmptyMemory('developer');
      const normalUpdated = updateMemoryAfterTask(mem, 'Build hero', 5);
      const highScoreUpdated = updateMemoryAfterTask(mem, 'Build hero', 9);
      expect(highScoreUpdated.totalXP).toBeGreaterThan(normalUpdated.totalXP);
    });

    it('should add expertise topic on first encounter', () => {
      const mem = createEmptyMemory('developer');
      const updated = updateMemoryAfterTask(mem, 'Build mobile navigation');
      expect(updated.expertise.length).toBeGreaterThan(0);
    });

    it('should increment expertise count on repeated topic', () => {
      const mem = createEmptyMemory('developer');
      const first = updateMemoryAfterTask(mem, 'Build mobile navigation');
      const second = updateMemoryAfterTask(first, 'Build mobile navigation');
      const topic = second.expertise.find((e) => e.topic === first.expertise[0].topic);
      expect(topic?.count).toBe(2);
    });

    it('should add learned patterns', () => {
      const mem = createEmptyMemory('developer');
      const updated = updateMemoryAfterTask(mem, 'task', undefined, 'Always use semantic HTML');
      expect(updated.learnedPatterns).toContain('Always use semantic HTML');
    });

    it('should not duplicate learned patterns', () => {
      const mem = createEmptyMemory('developer');
      const first = updateMemoryAfterTask(mem, 'task', undefined, 'Use semantic HTML');
      const second = updateMemoryAfterTask(first, 'task', undefined, 'Use semantic HTML');
      const count = second.learnedPatterns.filter((p) => p === 'Use semantic HTML').length;
      expect(count).toBe(1);
    });

    it('should update level when XP threshold is crossed', () => {
      let mem = createEmptyMemory('developer');
      // Need 100 XP to reach level 2; each task gives ~35 XP with new topic bonus (25 + 10)
      for (let i = 0; i < 5; i++) {
        mem = updateMemoryAfterTask(mem, `task topic ${i}`, 9);
      }
      expect(mem.level).toBeGreaterThan(1);
    });

    it('should not mutate original memory', () => {
      const mem = createEmptyMemory('developer');
      const updated = updateMemoryAfterTask(mem, 'task');
      expect(mem.projectCount).toBe(0);
      expect(updated.projectCount).toBe(1);
    });
  });

  describe('buildMemoryContext', () => {
    it('should return empty string for level 1', () => {
      const mem = createEmptyMemory('developer');
      expect(buildMemoryContext(mem)).toBe('');
    });

    it('should include project count for level 2+', () => {
      const mem = { ...createEmptyMemory('developer'), level: 2, projectCount: 5 };
      const ctx = buildMemoryContext(mem);
      expect(ctx).toContain('5 projecten');
    });

    it('should include top expertise topics for level 2+', () => {
      const mem = {
        ...createEmptyMemory('developer'),
        level: 2,
        projectCount: 3,
        expertise: [
          { topic: 'react', count: 5, lastSeen: '2026-01-01' },
          { topic: 'css', count: 3, lastSeen: '2026-01-01' },
        ],
      };
      const ctx = buildMemoryContext(mem);
      expect(ctx).toContain('react');
    });

    it('should include learned patterns for level 3+', () => {
      const mem = {
        ...createEmptyMemory('developer'),
        level: 3,
        projectCount: 10,
        expertise: [],
        learnedPatterns: ['Use semantic HTML'],
      };
      const ctx = buildMemoryContext(mem);
      expect(ctx).toContain('Use semantic HTML');
    });

    it('should not include patterns for level 2', () => {
      const mem = {
        ...createEmptyMemory('developer'),
        level: 2,
        projectCount: 5,
        expertise: [],
        learnedPatterns: ['Use semantic HTML'],
      };
      const ctx = buildMemoryContext(mem);
      expect(ctx).not.toContain('Use semantic HTML');
    });
  });
});

describe('patternDetector', () => {
  it('should detect patterns from unmatched tasks', () => {
    const entries: UnmatchedEntry[] = [
      { department: 'developer', taskTitle: 'Build mobile nav', taskDescription: '', timestamp: '' },
      { department: 'developer', taskTitle: 'Mobile product list', taskDescription: '', timestamp: '' },
      { department: 'developer', taskTitle: 'Mobile checkout', taskDescription: '', timestamp: '' },
      { department: 'developer', taskTitle: 'Mobile settings', taskDescription: '', timestamp: '' },
      { department: 'developer', taskTitle: 'Mobile push', taskDescription: '', timestamp: '' },
    ];
    const patterns = detectPatterns(entries, 3);
    expect(patterns.length).toBeGreaterThan(0);
  });

  it('should not detect patterns with too few entries', () => {
    const entries: UnmatchedEntry[] = [{ department: 'developer', taskTitle: 'Mobile nav', taskDescription: '', timestamp: '' }];
    const patterns = detectPatterns(entries, 3);
    expect(patterns.length).toBe(0);
  });

  it('should group patterns by department', () => {
    const entries: UnmatchedEntry[] = [
      { department: 'design', taskTitle: 'Dark theme palette', taskDescription: '', timestamp: '' },
      { department: 'design', taskTitle: 'Dark theme icons', taskDescription: '', timestamp: '' },
      { department: 'design', taskTitle: 'Dark theme components', taskDescription: '', timestamp: '' },
      { department: 'developer', taskTitle: 'Dark theme implementation', taskDescription: '', timestamp: '' },
    ];
    const patterns = detectPatterns(entries, 2);
    const designPattern = patterns.find((p) => p.department === 'design' && p.suggestedSubType === 'dark');
    expect(designPattern).toBeDefined();
    expect(designPattern!.count).toBe(3);
  });

  it('should use default minCount of 5', () => {
    const entries: UnmatchedEntry[] = Array.from({ length: 4 }, (_, i) => ({
      department: 'developer',
      taskTitle: `Mobile task ${i}`,
      taskDescription: '',
      timestamp: '',
    }));
    const patterns = detectPatterns(entries); // default minCount = 5
    expect(patterns.length).toBe(0);
  });

  it('should include evidence titles (deduplicated)', () => {
    const entries: UnmatchedEntry[] = [
      { department: 'qa', taskTitle: 'Test mobile form', taskDescription: '', timestamp: '' },
      { department: 'qa', taskTitle: 'Test mobile form', taskDescription: '', timestamp: '' },
      { department: 'qa', taskTitle: 'Test mobile nav', taskDescription: '', timestamp: '' },
      { department: 'qa', taskTitle: 'Test mobile checkout', taskDescription: '', timestamp: '' },
      { department: 'qa', taskTitle: 'Test mobile layout', taskDescription: '', timestamp: '' },
    ];
    const patterns = detectPatterns(entries, 3);
    const mobilePattern = patterns.find((p) => p.suggestedSubType === 'mobile');
    if (mobilePattern) {
      // Evidence should be deduplicated
      const uniqueEvidence = new Set(mobilePattern.evidence);
      expect(uniqueEvidence.size).toBe(mobilePattern.evidence.length);
    }
  });
});
