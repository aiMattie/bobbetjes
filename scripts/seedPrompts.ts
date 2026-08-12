/**
 * scripts/seedPrompts.ts — push the in-code prompts to the shared brain store
 * (department `bobbetjes`, category `prompts`). Run once to seed, and again
 * whenever an in-code default changes, so brain stays the editable source of
 * truth that BOTH bobbetjes instances read at runtime.
 *
 * Orchestrator prompts are stored as TEMPLATES containing {{DEPARTMENTS}} and
 * {{TECH_STACK}} placeholders — the app interpolates them after loading.
 *
 *   BRAIN_URL=http://localhost:3048 BRAIN_API_TOKEN=... npx tsx scripts/seedPrompts.ts
 */
import { BOBBETTE_INTAKE_PROMPT, SOPHIE_SALES_PROMPT } from '../lib/promptRegistry';
import { buildOrchestratorPrompt, buildGitHubOrchestratorPrompt } from '../lib/orchestrator';
import { TASK_EXECUTOR_PROMPT } from '../lib/taskExecutor';
import { GITHUB_TASK_PROMPT } from '../lib/githubTaskExecutor';
import { QA_REVIEW_PROMPT } from '../lib/qaReviewer';
import { DECISION_PROMPT } from '../lib/decisionGenerator';
import {
  CLARIFICATION_CHECK_PROMPT,
  PM_PROMPT,
  DESIGN_PROMPT,
  MARKETING_PROMPT,
} from '../lib/departmentExecutors';
import { DOCUMENTATION_PROMPT, TECHNICAL_DOCS_PROMPT } from '../lib/documentationExecutor';
import { CONTEXT_SELECTOR_PROMPT } from '../lib/contextSelector';

const BRAIN_URL = process.env.BRAIN_URL || 'http://localhost:3048';
const TOKEN = process.env.BRAIN_API_TOKEN;

if (!TOKEN) {
  console.error('BRAIN_API_TOKEN not set');
  process.exit(1);
}

const PROMPTS: Record<string, { title: string; content: string }> = {
  // visitor-facing chat
  'bobbette-intake': { title: 'Bobbette — intake/sales chat', content: BOBBETTE_INTAKE_PROMPT },
  'sophie-sales': { title: 'Sophie Sales — sales chat', content: SOPHIE_SALES_PROMPT },
  // orchestration (templates with {{DEPARTMENTS}} / {{TECH_STACK}})
  'orchestrator-intake': { title: 'Orchestrator — intake (template)', content: buildOrchestratorPrompt() },
  'orchestrator-github': { title: 'Orchestrator — GitHub (template)', content: buildGitHubOrchestratorPrompt() },
  // executors / departments (static)
  'task-executor': { title: 'Task executor — HTML/CSS section', content: TASK_EXECUTOR_PROMPT },
  'github-task': { title: 'GitHub task executor', content: GITHUB_TASK_PROMPT },
  'qa-review': { title: 'QA reviewer (Dotje)', content: QA_REVIEW_PROMPT },
  'decision': { title: 'Decision/clarification question generator', content: DECISION_PROMPT },
  'clarification-check': { title: 'Clarification check', content: CLARIFICATION_CHECK_PROMPT },
  'pm': { title: 'Project manager (Sprint)', content: PM_PROMPT },
  'design': { title: 'Designer (Dina)', content: DESIGN_PROMPT },
  'marketing': { title: 'Marketing (Mila)', content: MARKETING_PROMPT },
  'docs-general': { title: 'Documentation — user manual (Doris)', content: DOCUMENTATION_PROMPT },
  'docs-technical': { title: 'Documentation — technical (Doris)', content: TECHNICAL_DOCS_PROMPT },
  'context-selector': { title: 'Context selector — relevant files', content: CONTEXT_SELECTOR_PROMPT },
};

async function upsert(key: string, title: string, content: string): Promise<void> {
  const url = `${BRAIN_URL}/api/departments/bobbetjes/prompts/${key}`;
  const headers = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
  const body = JSON.stringify({ title, description: title, content });

  let res = await fetch(url, { method: 'POST', headers, body });
  if (res.status === 409) {
    res = await fetch(url, { method: 'PUT', headers, body });
  }
  console.log(`${key}: ${res.status} ${res.ok ? 'OK' : 'FAILED'}`);
  if (!res.ok) console.error('  ' + (await res.text()));
}

async function main(): Promise<void> {
  for (const [key, { title, content }] of Object.entries(PROMPTS)) {
    await upsert(key, title, content);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
