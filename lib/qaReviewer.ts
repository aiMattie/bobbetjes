'use client';

import { chatWithLLM } from '@/lib/llmClient';
import { loadPrompt } from '@/lib/promptSource';

export const QA_REVIEW_PROMPT = `Je bent Dotje, de QA-tester bij Bobbetjes B.V.
Je reviewt een compleet geassembleerde HTML-pagina die door meerdere developers (bobbetjes) is gebouwd.
Elke developer heeft een eigen sectie gemaakt, dus er zijn vaak inconsistenties.

Je taak: review de volledige HTML en CSS, en geef een VERBETERDE versie terug.

CHECK OP:
1. Kleurconsistentie — gebruiken alle secties dezelfde CSS-variabelen (--primary, --accent, --bg, --text)?
   Fix secties die hardcoded kleuren gebruiken in plaats van variabelen.
2. Typografie — is het font consistent? Alle tekst moet Inter gebruiken (tenzij bewust anders).
3. Spacing — is de padding/margin consistent tussen secties? Gebruik een consistent ritme (bijv. 4rem sectie-padding).
4. Responsive — werken alle secties op mobiel (320px), tablet (768px) en desktop (1024px+)?
   Fix overflow, te kleine tekst, of kapotte layouts.
5. Visuele samenhang — passen de secties bij elkaar als één geheel? Fix grote stijlbreuken.
6. Lege of kapotte secties — verwijder of repareer secties zonder inhoud.

REGELS:
- Verander NOOIT de inhoud/tekst (dat is wat de klant wilde)
- Verander NOOIT de structuur of volgorde van secties
- Fix ALLEEN visuele inconsistenties en bugs
- Behoud de <style> en <body> structuur exact zoals die is
- Als alles er goed uitziet, geef de originele HTML ongewijzigd terug

ANTWOORD MET EXACT DIT JSON-FORMAAT:
{
  "issues": [
    "Korte beschrijving van probleem 1",
    "Korte beschrijving van probleem 2"
  ],
  "fixedCss": "de volledige gecorrigeerde CSS (alles binnen <style>)",
  "verdict": "goedgekeurd" | "aangepast"
}

Als er geen issues zijn:
{
  "issues": [],
  "fixedCss": "",
  "verdict": "goedgekeurd"
}`;

export interface QAReviewResult {
  issues: string[];
  fixedCss: string;
  verdict: 'goedgekeurd' | 'aangepast';
}

export async function reviewAssembledHtml(
  assembledHtml: string,
): Promise<QAReviewResult> {
  // Extract CSS and HTML body for the review
  const cssMatch = assembledHtml.match(/<style>([\s\S]*?)<\/style>/);
  const bodyMatch = assembledHtml.match(/<body>([\s\S]*?)<\/body>/);

  if (!cssMatch || !bodyMatch) {
    return { issues: [], fixedCss: '', verdict: 'goedgekeurd' };
  }

  const response = await chatWithLLM({
    messages: [
      {
        role: 'user',
        content: `Review deze pagina en fix visuele inconsistenties.\n\nCSS:\n\`\`\`css\n${cssMatch[1]}\n\`\`\`\n\nHTML body:\n\`\`\`html\n${bodyMatch[1]}\n\`\`\`\n\nAntwoord ALLEEN met het JSON object.`,
      },
    ],
    systemPrompt: await loadPrompt('qa-review', QA_REVIEW_PROMPT),
    role: 'coding',
    temperature: 0.2,
    maxTokens: 8192,
  });

  // Parse JSON from response
  let jsonStr = response.content.trim();
  const jsonMatch2 = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (jsonMatch2) {
    jsonStr = jsonMatch2[1];
  }
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) {
    jsonStr = objMatch[0];
  }

  const parsed = JSON.parse(jsonStr) as QAReviewResult;

  return {
    issues: parsed.issues ?? [],
    fixedCss: parsed.fixedCss ?? '',
    verdict: parsed.verdict === 'aangepast' ? 'aangepast' : 'goedgekeurd',
  };
}

/** Apply QA fixes to assembled HTML by replacing CSS */
export function applyQAFixes(
  assembledHtml: string,
  fixedCss: string,
): string {
  if (!fixedCss) return assembledHtml;
  return assembledHtml.replace(
    /<style>([\s\S]*?)<\/style>/,
    `<style>\n${fixedCss}\n</style>`,
  );
}
