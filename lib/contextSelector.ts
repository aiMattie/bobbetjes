'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';

export const CONTEXT_SELECTOR_PROMPT =
  'Je bent een code-analist. Analyseer de taak en bestandsstructuur en selecteer de meest relevante bestanden. Antwoord alleen met een JSON array van strings.';

export async function selectRelevantFiles(
  taskDescription: string,
  fileTree: string[],
): Promise<string[]> {
  const treeSample = fileTree.filter(f => !f.endsWith('/')).slice(0, 200).join('\n');

  const response = await chatWithLLM({
    messages: [{
      role: 'user',
      content: `Taak: ${taskDescription}\n\nBestandsstructuur:\n${treeSample}\n\nWelke bestanden zijn het meest relevant voor deze taak? Geef een JSON array van bestandspaden. Maximaal 10 bestanden. Antwoord ALLEEN met de JSON array.`,
    }],
    systemPrompt: await loadPrompt('context-selector', CONTEXT_SELECTOR_PROMPT),
    role: 'planning',
    temperature: 0.1,
    maxTokens: 512,
  });

  let jsonStr = response.content.trim();
  const arrayMatch = jsonStr.match(/\[[\s\S]*\]/);
  if (arrayMatch) jsonStr = arrayMatch[0];

  try {
    const parsed = JSON.parse(jsonStr) as string[];
    return parsed.filter(f => fileTree.includes(f)).slice(0, 10);
  } catch {
    return [];
  }
}
