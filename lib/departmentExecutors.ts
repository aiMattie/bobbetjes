'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';
import { docsToPromptContext, type ProjectDocs } from '@/lib/projectDocs';
import type { DepartmentType } from '@/lib/types';

// ─── Clarification system ───────────────────────────────────────────────────

export interface ClarificationRequest {
  question: string;
  options: { id: string; label: string; description: string }[];
}

export const CLARIFICATION_CHECK_PROMPT = `Je bent een medewerker bij Bobbetjes B.V. en gaat aan een taak beginnen.
Bekijk de projectdocumentatie en bepaal of je genoeg informatie hebt om je taak goed uit te voeren.

Als je NIET genoeg informatie hebt, stel dan EEN concrete vraag met 3 opties.
Als je WEL genoeg hebt, antwoord met "DUIDELIJK".

Antwoord met EXACT een van deze twee formaten:

Als je een vraag hebt:
{
  "status": "vraag",
  "question": "Je vraag aan de klant",
  "options": [
    { "id": "a", "label": "Kort label", "description": "Wat dit betekent" },
    { "id": "b", "label": "Kort label", "description": "Wat dit betekent" },
    { "id": "c", "label": "Kort label", "description": "Wat dit betekent" }
  ]
}

Als alles duidelijk is:
{ "status": "duidelijk" }`;

/** Check if a department needs clarification before executing */
export async function checkClarification(
  taskTitle: string,
  taskDescription: string,
  bobbetjeName: string,
  department: DepartmentType,
  docs: ProjectDocs,
): Promise<ClarificationRequest | null> {
  const deptLabel: Partial<Record<DepartmentType, string>> = {
    design: 'designer',
    developer: 'developer',
    qa: 'QA-tester',
    project_management: 'projectmanager',
    marketing: 'marketing medewerker',
    documentation: 'documentatie-specialist',
  };

  const docsContext = docsToPromptContext(docs);

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Jij bent ${bobbetjeName} (${deptLabel[department] ?? 'medewerker'}).

Je taak: ${taskTitle}
Beschrijving: ${taskDescription}

Beschikbare projectdocumentatie:
${docsContext}

Heb je genoeg info om je taak goed uit te voeren? Antwoord met JSON.`,
      },
    ],
    systemPrompt: await loadPrompt('clarification-check', CLARIFICATION_CHECK_PROMPT),
    role: 'planning',
    temperature: 0.3,
    maxTokens: 512,
  });

  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) jsonStr = jsonMatch[1];
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) jsonStr = objMatch[0];

  try {
    const parsed = JSON.parse(jsonStr) as {
      status: string;
      question?: string;
      options?: { id: string; label: string; description: string }[];
    };

    if (parsed.status === 'vraag' && parsed.question && parsed.options?.length) {
      return {
        question: parsed.question,
        options: parsed.options.slice(0, 3).map((o, i) => ({
          id: o.id || String.fromCharCode(97 + i),
          label: o.label || `Optie ${i + 1}`,
          description: o.description || '',
        })),
      };
    }
  } catch {
    // Parse failed — assume info is sufficient
  }

  return null;
}

// ─── Department executors (read from docs, return content to write back) ─────

interface DeptExecOptions {
  taskTitle: string;
  taskDescription: string;
  projectName: string;
  docs: ProjectDocs;
  klantDecision?: string;
}

// ─── PM ─────────────────────────────────────────────────────────────────────

export const PM_PROMPT = `Je bent Sprint, de projectmanager bij Bobbetjes B.V.
Je maakt een kort projectbrief op basis van het intake-gesprek en de projectdocumentatie.

Dit brief wordt gebruikt door het hele team (designers, developers, QA) om het project te bouwen.
Het moet concreet en actionable zijn — geen vage zinnen.

Antwoord in het Nederlands, max 6 korte bullet points. Geen JSON, gewoon tekst.

Structuur:
- Doel: wat moet het project bereiken?
- Doelgroep: voor wie is het?
- Prioriteit: wat is het allerbelangrijkst?
- Pagina's: welke pagina's/secties zijn nodig?
- Stijl: wat voor sfeer/uitstraling?
- Deadline/scope: MVP of uitgebreid?`;

export async function executePMTask(options: DeptExecOptions): Promise<string> {
  const docsContext = docsToPromptContext(options.docs);
  const decisionContext = options.klantDecision ? `\nKlantvoorkeur: ${options.klantDecision}` : '';

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Project: "${options.projectName}"\nTaak: ${options.taskTitle}\nBeschrijving: ${options.taskDescription}${decisionContext}\n\nProjectdocumentatie:\n${docsContext}\n\nMaak een kort projectbrief voor het team.`,
      },
    ],
    systemPrompt: await loadPrompt('pm', PM_PROMPT),
    role: 'planning',
    temperature: 0.4,
    maxTokens: 512,
  });

  return response.content.trim();
}

// ─── Design ─────────────────────────────────────────────────────────────────

export const DESIGN_PROMPT = `Je bent Dina, de designer bij Bobbetjes B.V.
Je maakt een visuele stijlgids voor het project. De developers gebruiken deze om alle secties consistent te bouwen.
Lees de bestaande projectdocumentatie (intake, PM brief) voor context.

Antwoord in het Nederlands. Geef concrete CSS-waarden waar mogelijk.

Structuur (gebruik exact deze kopjes):
KLEUREN: primair, secundair, accent, achtergrond, tekst (hex codes)
TYPOGRAFIE: koppen font-family, body font-family, groottes
STIJL: afgeronde hoeken (px), schaduwen ja/nee, spacing ritme (rem)
SFEER: 1 zin over de visuele sfeer
KNOPPEN: stijl beschrijving (afgerond/hoekig, filled/outline, kleur)`;

export async function executeDesignTask(options: DeptExecOptions): Promise<string> {
  const docsContext = docsToPromptContext(options.docs);
  const decisionContext = options.klantDecision ? `\nKlantvoorkeur: ${options.klantDecision}` : '';

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Project: "${options.projectName}"\nTaak: ${options.taskTitle}\nBeschrijving: ${options.taskDescription}${decisionContext}\n\nProjectdocumentatie:\n${docsContext}\n\nMaak een visuele stijlgids.`,
      },
    ],
    systemPrompt: await loadPrompt('design', DESIGN_PROMPT),
    role: 'planning',
    temperature: 0.5,
    maxTokens: 512,
  });

  return response.content.trim();
}

// ─── Marketing ──────────────────────────────────────────────────────────────

export const MARKETING_PROMPT = `Je bent Mila, de marketing bobbetje bij Bobbetjes B.V.
Je maakt richtlijnen voor de teksten en content van het project.
De developers en designers gebruiken deze om de juiste tone-of-voice en content te schrijven.
Lees de bestaande projectdocumentatie (intake, PM brief, stijlgids) voor context.

Antwoord in het Nederlands, kort en concreet.

Structuur (gebruik exact deze kopjes):
DOELGROEP: wie zijn ze, wat willen ze?
TONE-OF-VOICE: formeel/informeel, serieus/speels, zakelijk/persoonlijk
KERNBOODSCHAP: wat moet de bezoeker onthouden? (1 zin)
CTA-STIJL: hoe spreken we de bezoeker aan? (jij/u, actief/passief)
SEO-FOCUS: 3-5 zoekwoorden die belangrijk zijn`;

export async function executeMarketingTask(options: DeptExecOptions): Promise<string> {
  const docsContext = docsToPromptContext(options.docs);
  const decisionContext = options.klantDecision ? `\nKlantvoorkeur: ${options.klantDecision}` : '';

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Project: "${options.projectName}"\nTaak: ${options.taskTitle}\nBeschrijving: ${options.taskDescription}${decisionContext}\n\nProjectdocumentatie:\n${docsContext}\n\nMaak content-richtlijnen.`,
      },
    ],
    systemPrompt: await loadPrompt('marketing', MARKETING_PROMPT),
    role: 'planning',
    temperature: 0.5,
    maxTokens: 512,
  });

  return response.content.trim();
}
