import { describe, it, expect } from 'vitest';
import { calculateCost, getModelPricing } from '@/lib/llmPricing';

describe('llmPricing', () => {
  describe('getModelPricing', () => {
    it('returns pricing for known model', () => {
      const pricing = getModelPricing('claude-sonnet-4-20250514');
      expect(pricing).toEqual({ input: 3.0, output: 15.0 });
    });

    it('returns zero pricing for unknown model', () => {
      const pricing = getModelPricing('unknown-model-xyz');
      expect(pricing).toEqual({ input: 0, output: 0 });
    });

    it('matches model by prefix when exact match not found', () => {
      const pricing = getModelPricing('gpt-4o-2024-08-06');
      expect(pricing).toEqual({ input: 2.5, output: 10.0 });
    });
  });

  describe('calculateCost', () => {
    it('calculates cost for Claude Sonnet', () => {
      const cost = calculateCost('claude-sonnet-4-20250514', 1000, 500);
      // (1000/1M * 3.00) + (500/1M * 15.00) = 0.003 + 0.0075 = 0.0105
      expect(cost).toBeCloseTo(0.0105, 6);
    });

    it('returns 0 for zero tokens', () => {
      const cost = calculateCost('claude-sonnet-4-20250514', 0, 0);
      expect(cost).toBe(0);
    });

    it('returns 0 for unknown model', () => {
      const cost = calculateCost('unknown-model', 1000, 500);
      expect(cost).toBe(0);
    });
  });
});
