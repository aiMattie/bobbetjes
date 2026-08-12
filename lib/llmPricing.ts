/** Prices per 1M tokens in USD */
interface ModelPricing {
  input: number;
  output: number;
}

const PRICING: Record<string, ModelPricing> = {
  // Claude
  'claude-sonnet-4-20250514': { input: 3.0, output: 15.0 },
  'claude-haiku-4-20250414': { input: 0.8, output: 4.0 },
  'claude-opus-4-20250514': { input: 15.0, output: 75.0 },
  // OpenAI
  'gpt-4o': { input: 2.5, output: 10.0 },
  'gpt-4o-mini': { input: 0.15, output: 0.6 },
  // Gemini
  'gemini-2.0-flash': { input: 0.1, output: 0.4 },
  // Grok
  'grok-3-mini': { input: 0.3, output: 0.5 },
  // Ollama (free / local)
  'llama3': { input: 0, output: 0 },
};

/** Get pricing for a model. Tries exact match first, then prefix match. */
export function getModelPricing(model: string): ModelPricing {
  if (PRICING[model]) return PRICING[model];

  for (const key of Object.keys(PRICING)) {
    if (model.startsWith(key)) return PRICING[key];
  }

  return { input: 0, output: 0 };
}

/** Calculate cost in USD for a given model and token counts. */
export function calculateCost(model: string, tokensInput: number, tokensOutput: number): number {
  const pricing = getModelPricing(model);
  return (tokensInput / 1_000_000) * pricing.input + (tokensOutput / 1_000_000) * pricing.output;
}
