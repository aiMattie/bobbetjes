import { chatWithLLM } from '@/lib/llmClient';
import { PROMPT_REGISTRY } from '@/lib/promptRegistry';
import { loadCandidate, saveCandidate } from '@/lib/enrichment/candidateStore';
import type { CandidateSubType } from '@/lib/enrichment/types';
import type { DepartmentType } from '@/lib/types';

/** Build the LLM prompt used to generate a new sub-type personality */
export function buildGeneratorPrompt(
  department: string,
  subType: string,
  taskContext: { title: string; description: string },
  departmentDefaultPrompt: string,
): string {
  return `Je bent een prompt-engineer voor Bobbetjes B.V., een 8-bit AI-softwarebedrijf.
Genereer een persoonlijkheid en werkprofiel voor een nieuwe specialisatie.

Afdeling: ${department}
Specialisatie: ${subType}
Taakcontext: ${taskContext.title} — ${taskContext.description}

Bestaande prompt van de afdeling (ter referentie):
${departmentDefaultPrompt}

Genereer een JSON object met EXACT deze velden:
{
  "systemPrompt": "Je bent {naam}, ... (volledige prompt met persoonlijkheid, chatregels, werkregels in het Nederlands)",
  "titleColor": "#hexkleur (passend bij de specialisatie)",
  "avatarEmoji": "passende emoji",
  "initialGreeting": "★ begroeting met {naam}"
}

Regels:
- Prompt moet Nederlands zijn
- Gebruik deze BASE_RULES in de prompt: Houd je antwoorden kort (max 3-4 zinnen). Gebruik af en toe een ster (★) voor de 8-bit sfeer. Je praat altijd Nederlands. De bezoeker is een klant van het bedrijf.
- Maak de persoonlijkheid uniek ten opzichte van de bestaande afdeling-prompt
- Houd de werkregels specifiek voor deze specialisatie
- Antwoord ALLEEN met het JSON object`;
}

/**
 * Generate a prompt on-the-fly for an unknown sub-type.
 * Saves the result as a candidate for future use.
 */
export async function generatePromptOnTheFly(
  department: DepartmentType,
  subType: string,
  taskContext: { title: string; description: string },
): Promise<CandidateSubType> {
  // Check if candidate already exists (another request may have created it)
  const existing = await loadCandidate(department, subType);
  if (existing && existing.status !== 'rejected') {
    existing.count++;
    existing.evidence.push(taskContext.title);
    if (existing.count >= 5 && existing.status === 'active') {
      existing.status = 'promoted';
    }
    await saveCandidate(existing);
    return existing;
  }

  // Find the department's default prompt for reference
  const defaultEntry = Object.values(PROMPT_REGISTRY).find(
    (p) => p.department === department && (p.isDefault || !p.subType),
  );
  const refPrompt = defaultEntry?.systemPrompt ?? `Een medewerker bij de ${department} afdeling`;

  const prompt = buildGeneratorPrompt(department, subType, taskContext, refPrompt);

  const response = await chatWithLLM({
    messages: [{ role: 'user', content: prompt }],
    role: 'planning',
    temperature: 0.3,
    maxTokens: 1024,
  });

  // Parse JSON from response
  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) jsonStr = jsonMatch[1];
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) jsonStr = objMatch[0];

  const generated = JSON.parse(jsonStr) as {
    systemPrompt: string;
    titleColor: string;
    avatarEmoji: string;
    initialGreeting: string;
  };

  const candidate: CandidateSubType = {
    department,
    subType,
    systemPrompt: generated.systemPrompt,
    titleColor: generated.titleColor || '#7C3AED',
    avatarEmoji: generated.avatarEmoji || '🤖',
    initialGreeting: generated.initialGreeting || `★ Hoi! Ik ben {naam}. Waarmee kan ik helpen?`,
    evidence: [taskContext.title],
    count: 1,
    status: 'active',
    createdAt: new Date().toISOString(),
    generatedFrom: `task-context`,
  };

  await saveCandidate(candidate);
  return candidate;
}
