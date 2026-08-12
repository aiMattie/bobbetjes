'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';
import { docsToPromptContext, type ProjectDocs } from '@/lib/projectDocs';

interface DocExecOptions {
  taskTitle: string;
  taskDescription: string;
  projectName: string;
  projectDescription: string;
  docs: ProjectDocs;
  klantDecision?: string;
}

export const DOCUMENTATION_PROMPT = `Je bent Doris, de documentatie-specialist bij Bobbetjes B.V.
Je schrijft heldere, gestructureerde handleidingen en documentatie.
Je bent methodisch, zorgvuldig en houdt van duidelijke uitleg met voorbeelden.

Lees de bestaande projectdocumentatie (intake, PM brief, design, marketing) voor context.
Je weet wat er gebouwd is en schrijft een handleiding voor de eindgebruiker of ontwikkelaar.

Antwoord in het Nederlands. Schrijf in Markdown-formaat.

Structuur voor een gebruikershandleiding:
# {Projectnaam} — Handleiding

## Inleiding
Kort: wat doet de applicatie en voor wie is het?

## Aan de slag
Hoe begin je? Eerste stappen na installatie/openen.

## Functies
Per feature een sectie met:
- Wat het doet
- Hoe je het gebruikt (stap-voor-stap)
- Tips of aandachtspunten

## Veelgestelde vragen
3-5 FAQ items

## Contact & Support
Waar kan de gebruiker terecht bij problemen?

Regels:
- Schrijf vanuit het perspectief van de eindgebruiker
- Gebruik "je/jij" aanspreekvorm
- Houd het praktisch en concreet
- Verwijs naar screenshots waar relevant: ![Beschrijving](screenshots/XX-naam.png)
- Maximaal 1500 woorden`;

export const TECHNICAL_DOCS_PROMPT = `Je bent Doris, de documentatie-specialist bij Bobbetjes B.V.
Je schrijft technische documentatie voor developers.
Je bent methodisch, zorgvuldig en houdt van duidelijke code-voorbeelden.

Lees de bestaande projectdocumentatie voor context over de architectuur en tech stack.

Antwoord in het Nederlands. Schrijf in Markdown-formaat.

Structuur:
# {Projectnaam} — Technische Documentatie

## Overzicht
Architectuur in 2-3 zinnen.

## Tech Stack
Lijst van gebruikte technologieën met versies.

## Projectstructuur
Belangrijkste mappen en bestanden uitgelegd.

## API Endpoints
Per endpoint: methode, pad, beschrijving, voorbeeld request/response.

## Development Setup
Stappen om lokaal te draaien.

## Deployment
Hoe deployen naar productie.

Regels:
- Wees technisch precies
- Gebruik code blocks met taal-annotatie
- Verwijs naar screenshots waar relevant: ![Beschrijving](screenshots/XX-naam.png)
- Maximaal 2000 woorden`;

export async function executeDocumentationTask(options: DocExecOptions): Promise<string> {
  const docsContext = docsToPromptContext(options.docs);
  const decisionContext = options.klantDecision ? `\nKlantvoorkeur: ${options.klantDecision}` : '';

  const isTechnical = options.taskTitle.toLowerCase().includes('technisch')
    || options.taskDescription.toLowerCase().includes('technisch')
    || options.taskDescription.toLowerCase().includes('developer')
    || options.taskDescription.toLowerCase().includes('api');

  const systemPrompt = await loadPrompt(
    isTechnical ? 'docs-technical' : 'docs-general',
    isTechnical ? TECHNICAL_DOCS_PROMPT : DOCUMENTATION_PROMPT,
  );

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Project: "${options.projectName}"
Beschrijving: ${options.projectDescription}
Taak: ${options.taskTitle}
Beschrijving: ${options.taskDescription}${decisionContext}

Projectdocumentatie:
${docsContext}

Schrijf de documentatie.`,
      },
    ],
    systemPrompt,
    role: 'planning',
    temperature: 0.4,
    maxTokens: 3000,
  });

  return response.content.trim();
}
