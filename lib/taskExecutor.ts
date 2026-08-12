'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';
import type { TaskOutput } from '@/lib/types';
import { docsToPromptContext, type ProjectDocs } from '@/lib/projectDocs';

export const TASK_EXECUTOR_PROMPT = `Je bent een senior frontend developer bij Bobbetjes B.V.
Je bouwt stap voor stap een website op basis van klantwensen.
Voor elke taak genereer je één HTML-sectie met bijbehorende CSS.

BELANGRIJK:
- Genereer ALLEEN een JSON object, geen markdown of uitleg
- HTML moet zelfstandig werken (geen externe dependencies zoals Bootstrap of Tailwind)
- Gebruik moderne CSS (flexbox/grid, custom properties)
- Mobile-first responsive design met media queries voor tablet (768px) en desktop (1024px)
- Gebruik placeholder afbeeldingen van https://placehold.co (bijv. https://placehold.co/400x300/7C3AED/white?text=Product)
- Content moet realistisch zijn in het Nederlands, passend bij het projecttype
- Maak het visueel aantrekkelijk en professioneel
- Alle secties moeten visueel samenhangen — gebruik consistente spacing, kleuren en typografie
- Gebruik deze kleurvariabelen (definieer ze in :root als dit de eerste sectie is):
  --primary: #7C3AED; --accent: #FF6B9D; --bg: #FFFCF5; --text: #1E293B;

JSON formaat:
{
  "section": "naam-van-sectie",
  "html": "<section>...</section>",
  "css": "section { ... }",
  "description": "Korte beschrijving van wat er gebouwd is"
}`;

interface ExecuteTaskOptions {
  taskTitle: string;
  taskDescription: string;
  projectName: string;
  projectDescription: string;
  completedSections: { section: string; description: string }[];
  sectionIndex: number;
  totalSections: number;
  klantDecision?: string;
  docs?: ProjectDocs;
}

export async function executeTask(options: ExecuteTaskOptions): Promise<TaskOutput> {
  const {
    taskTitle,
    taskDescription,
    projectName,
    projectDescription,
    completedSections,
    sectionIndex,
    totalSections,
    klantDecision,
    docs,
  } = options;

  const completedContext =
    completedSections.length > 0
      ? `\nAl gebouwde secties:\n${completedSections.map((s) => `- ${s.section}: ${s.description}`).join('\n')}`
      : '\nDit is de eerste sectie die gebouwd wordt.';

  const decisionContext = klantDecision
    ? `\nKlantvoorkeur: ${klantDecision}`
    : '';

  // Build context from shared project documentation
  const teamContext = docs && docs.entries.length > 0
    ? `\n\n--- Projectdocumentatie (van het team) ---\n${docsToPromptContext(docs)}\n--- Einde documentatie ---`
    : '';

  const userMessage = `Project: "${projectName}" — ${projectDescription}

Huidige taak (${sectionIndex + 1}/${totalSections}): ${taskTitle}
Beschrijving: ${taskDescription}
${completedContext}${decisionContext}${teamContext}

Genereer de HTML en CSS voor deze taak. Volg de stijlgids als die er is. Antwoord ALLEEN met het JSON object.`;

  const response = await chatWithLLM({
    messages: [{ role: 'user', content: userMessage }],
    systemPrompt: await loadPrompt('task-executor', TASK_EXECUTOR_PROMPT),
    role: 'coding',
    temperature: 0.4,
    maxTokens: 4096,
  });

  // Parse JSON from response
  let jsonStr = response.content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  // Try to extract JSON object if there's extra text
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) {
    jsonStr = objMatch[0];
  }

  const parsed = JSON.parse(jsonStr) as TaskOutput;

  return {
    section: parsed.section || `section-${sectionIndex}`,
    html: parsed.html || '',
    css: parsed.css || '',
    description: parsed.description || taskTitle,
  };
}
