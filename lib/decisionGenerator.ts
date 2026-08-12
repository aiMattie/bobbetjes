'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';
import type { DepartmentType } from '@/lib/types';

export const DECISION_PROMPT = `Je bent een bobbetje (medewerker) bij Bobbetjes B.V. en je gaat aan een taak beginnen.
Voordat je begint, wil je de klant EEN concrete vraag stellen zodat je het resultaat kunt afstemmen op hun wensen.

Genereer een korte, concrete vraag met precies 3 keuze-opties.
De vraag moet DIRECT gerelateerd zijn aan de taak en het visuele resultaat beïnvloeden.

REGELS:
- De vraag moet in het Nederlands
- Max 1 zin voor de vraag
- Elke optie: kort label (2-4 woorden) + beschrijving (1 zin)
- De opties moeten echt verschillende visuele uitkomsten opleveren
- Geen technische jargon — de klant is geen developer
- Gebruik af en toe een ster (★)

Antwoord ALLEEN met dit JSON-formaat:
{
  "question": "De vraag aan de klant",
  "options": [
    { "id": "a", "label": "Kort label", "description": "Wat dit betekent voor het resultaat" },
    { "id": "b", "label": "Kort label", "description": "Wat dit betekent voor het resultaat" },
    { "id": "c", "label": "Kort label", "description": "Wat dit betekent voor het resultaat" }
  ]
}`;

export interface GeneratedDecision {
  question: string;
  options: { id: string; label: string; description: string }[];
}

/** Which tasks should trigger a decision point */
export function shouldAskDecision(
  _taskTitle: string,
  _taskDescription: string,
  department: DepartmentType,
  taskIndex: number,
): boolean {
  // PM: ask on first task (project priorities/scope)
  if (department === 'project_management' && taskIndex === 0) return true;

  // Design: always ask (visual preferences matter)
  if (department === 'design') return true;

  // Developer: ask for key visual sections (first 3)
  if (department === 'developer' && taskIndex < 3) return true;

  // Marketing: ask on first task (tone/audience)
  if (department === 'marketing' && taskIndex === 0) return true;

  // QA, DevOps, HR: no decision needed — they work autonomously
  return false;
}

/** Generate a decision question for a task */
export async function generateDecision(
  taskTitle: string,
  taskDescription: string,
  projectName: string,
  bobbetjeName: string,
  department: DepartmentType,
): Promise<GeneratedDecision> {
  const deptLabel: Partial<Record<DepartmentType, string>> = {
    design: 'designer',
    developer: 'developer',
    qa: 'QA-tester',
    project_management: 'projectmanager',
  };

  const response = await chatWithLLM({
    role: 'planning',
    messages: [
      {
        role: 'user',
        content: `Project: "${projectName}"
Jouw rol: ${bobbetjeName} (${deptLabel[department] ?? 'medewerker'})
Taak: ${taskTitle}
Beschrijving: ${taskDescription}

Genereer EEN vraag met 3 opties voor de klant. Antwoord ALLEEN met JSON.`,
      },
    ],
    systemPrompt: await loadPrompt('decision', DECISION_PROMPT),
    temperature: 0.7,
    maxTokens: 512,
  });

  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) {
    jsonStr = objMatch[0];
  }

  const parsed = JSON.parse(jsonStr) as GeneratedDecision;

  return {
    question: parsed.question || 'Hoe wil je dit het liefst?',
    options: (parsed.options || []).slice(0, 3).map((o, i) => ({
      id: o.id || String.fromCharCode(97 + i),
      label: o.label || `Optie ${i + 1}`,
      description: o.description || '',
    })),
  };
}
