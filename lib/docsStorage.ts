import fs from 'fs/promises';
import path from 'path';
import { safeJoin } from '@/lib/security';

const DOCS_ROOT = process.env.DOCS_ROOT || '/data/projects';

/** Slugify a project name and append today's date */
export function slugifyProjectName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/[^a-z0-9\s-]/g, '')   // remove special chars
    .trim()
    .replace(/\s+/g, '-')           // spaces to hyphens
    .replace(/-+/g, '-');           // collapse multiple hyphens
  const date = new Date().toISOString().slice(0, 10);
  return `${slug}-${date}`;
}

/**
 * Builds a path inside the docs root from caller-supplied segments.
 *
 * The user folder comes from a JWT email or a session id, and the project slug
 * and department come straight from a request body — all three are joined via
 * safeJoin so none of them can climb out of the root with '..'.
 */
function docPath(root: string, ...segments: string[]): string {
  let current = path.resolve(root);
  for (const segment of segments) {
    current = safeJoin(current, segment);
  }
  return current;
}

/** Write a single department markdown file for a project */
export async function writeProjectDoc(
  baseDir: string | undefined,
  userFolder: string,
  projectSlug: string,
  department: string,
  content: string,
): Promise<void> {
  const root = baseDir ?? DOCS_ROOT;
  const dir = docPath(root, userFolder, projectSlug);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(safeJoin(dir, `${department}.md`), content, 'utf-8');
}

/** Read all department markdown files for a project and build prompt context */
export async function readProjectDocs(
  baseDir: string | undefined,
  userFolder: string,
  projectSlug: string,
): Promise<{ slug: string; documents: Record<string, string>; promptContext: string }> {
  const root = baseDir ?? DOCS_ROOT;
  const dir = docPath(root, userFolder, projectSlug);

  let files: string[];
  try {
    files = await fs.readdir(dir);
  } catch {
    return { slug: projectSlug, documents: {}, promptContext: '' };
  }

  const mdFiles = files.filter((f) => f.endsWith('.md'));
  const documents: Record<string, string> = {};

  for (const file of mdFiles) {
    const dept = file.replace('.md', '');
    documents[dept] = await fs.readFile(path.join(dir, file), 'utf-8');
  }

  // Build prompt context matching docsToPromptContext() format
  const parts: string[] = [];
  if (documents['intake']) {
    parts.push(`INTAKE-GESPREK:\n${documents['intake']}`);
  }

  const deptEntries = Object.entries(documents).filter(([k]) => k !== 'intake');
  if (deptEntries.length > 0) {
    parts.push('PROJECTDOCUMENTATIE:');
    for (const [dept, content] of deptEntries) {
      parts.push(`[${dept}]\n${content}`);
    }
  }

  return { slug: projectSlug, documents, promptContext: parts.join('\n\n') };
}

/** List all project folders for a user with their department files */
export async function listUserProjects(
  baseDir: string | undefined,
  userFolder: string,
): Promise<Array<{ slug: string; departments: string[] }>> {
  const root = baseDir ?? DOCS_ROOT;
  const userDir = docPath(root, userFolder);

  let dirNames: string[];
  try {
    const entries = await fs.readdir(userDir, { withFileTypes: true });
    dirNames = entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    return [];
  }

  const projects: Array<{ slug: string; departments: string[] }> = [];

  for (const slug of dirNames) {
    const files = await fs.readdir(path.join(userDir, slug));
    const departments = files
      .filter((f) => f.endsWith('.md'))
      .map((f) => f.replace('.md', ''));
    projects.push({ slug, departments });
  }

  return projects;
}

/** Write/overwrite user-info.md */
export async function writeUserInfo(
  baseDir: string | undefined,
  userFolder: string,
  info: { ip: string; userAgent: string; authMode: string },
): Promise<void> {
  const root = baseDir ?? DOCS_ROOT;
  const dir = docPath(root, userFolder);
  await fs.mkdir(dir, { recursive: true });

  const content = `# User Info
- **IP:** ${info.ip}
- **Browser:** ${info.userAgent}
- **Last visit:** ${new Date().toISOString()}
- **Auth mode:** ${info.authMode}
`;
  await fs.writeFile(path.join(dir, 'user-info.md'), content, 'utf-8');
}
