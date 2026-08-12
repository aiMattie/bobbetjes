import { describe, it, expect } from 'vitest';
import { extractExports, detectPattern, extractLeadingComment } from '@/lib/repoIndexer';

describe('extractExports', () => {
  it('extracts named function exports', () => {
    const code = `export function analyzeRepo(path: string) { }`;
    expect(extractExports(code)).toEqual(['analyzeRepo']);
  });
  it('extracts named const exports', () => {
    const code = `export const MAX_FILES = 15;\nexport const SKIP_DIRS = new Set();`;
    expect(extractExports(code)).toEqual(['MAX_FILES', 'SKIP_DIRS']);
  });
  it('extracts class exports', () => {
    const code = `export class GameManager { }`;
    expect(extractExports(code)).toEqual(['GameManager']);
  });
  it('extracts type and interface exports', () => {
    const code = `export type FilePattern = 'route' | 'page';\nexport interface RepoContext { }`;
    expect(extractExports(code)).toEqual(['FilePattern', 'RepoContext']);
  });
  it('extracts default export with name', () => {
    const code = `export default function HomePage() { }`;
    expect(extractExports(code)).toEqual(['HomePage']);
  });
  it('returns ["default"] for anonymous default export', () => {
    const code = `export default { key: 'value' };`;
    expect(extractExports(code)).toEqual(['default']);
  });
  it('extracts module.exports', () => {
    const code = `module.exports = { cloneRepo, buildFileTree };`;
    expect(extractExports(code)).toEqual(['cloneRepo', 'buildFileTree']);
  });
  it('returns empty array for no exports', () => {
    const code = `const x = 1;\nfunction internal() { }`;
    expect(extractExports(code)).toEqual([]);
  });
  it('extracts export enum', () => {
    const code = `export enum Status { Active, Inactive }`;
    expect(extractExports(code)).toEqual(['Status']);
  });
});

describe('detectPattern', () => {
  it('detects Next.js API route', () => { expect(detectPattern('app/api/github/clone/route.ts')).toBe('route'); });
  it('detects pages/api route', () => { expect(detectPattern('pages/api/auth.ts')).toBe('route'); });
  it('detects Next.js page', () => { expect(detectPattern('app/(shop)/products/page.tsx')).toBe('page'); });
  it('detects test file', () => { expect(detectPattern('tests/unit/repoIndexer.test.ts')).toBe('test'); });
  it('detects spec file', () => { expect(detectPattern('src/__tests__/auth.spec.ts')).toBe('test'); });
  it('detects config file', () => { expect(detectPattern('tailwind.config.ts')).toBe('config'); });
  it('detects tsconfig', () => { expect(detectPattern('tsconfig.json')).toBe('config'); });
  it('detects .env files', () => { expect(detectPattern('.env.example')).toBe('config'); });
  it('detects component', () => { expect(detectPattern('components/github/DiffViewer.tsx')).toBe('component'); });
  it('detects hook', () => {
    expect(detectPattern('hooks/useGameState.ts')).toBe('hook');
    expect(detectPattern('lib/useAuth.ts')).toBe('hook');
  });
  it('detects model', () => { expect(detectPattern('prisma/schema.prisma')).toBe('model'); });
  it('detects migration', () => { expect(detectPattern('prisma/migrations/001_init/migration.sql')).toBe('migration'); });
  it('detects seed', () => { expect(detectPattern('prisma/seed.ts')).toBe('seed'); });
  it('detects middleware', () => { expect(detectPattern('middleware.ts')).toBe('middleware'); });
  it('detects util', () => {
    expect(detectPattern('lib/auth.ts')).toBe('util');
    expect(detectPattern('utils/helpers.ts')).toBe('util');
  });
  it('detects style', () => {
    expect(detectPattern('styles/globals.css')).toBe('style');
    expect(detectPattern('components/Button.module.css')).toBe('style');
  });
  it('detects type definition', () => { expect(detectPattern('types/global.d.ts')).toBe('type'); });
  it('returns null for unknown pattern', () => {
    expect(detectPattern('README.md')).toBeNull();
    expect(detectPattern('package.json')).toBe('config');
  });
});

describe('extractLeadingComment', () => {
  it('extracts JSDoc comment', () => {
    const code = `/**\n * GitHub API client for cloning repos.\n */\nimport { foo } from 'bar';`;
    expect(extractLeadingComment(code)).toBe('GitHub API client for cloning repos.');
  });
  it('extracts single-line leading comment', () => {
    const code = `// Authentication helpers for JWT tokens\nimport jwt from 'jose';`;
    expect(extractLeadingComment(code)).toBe('Authentication helpers for JWT tokens');
  });
  it('returns null for no leading comment', () => {
    const code = `import { foo } from 'bar';\n\nconst x = 1;`;
    expect(extractLeadingComment(code)).toBeNull();
  });
  it('truncates long comments to 200 chars', () => {
    const longComment = 'A'.repeat(250);
    const code = `// ${longComment}\nimport foo from 'bar';`;
    const result = extractLeadingComment(code);
    expect(result!.length).toBeLessThanOrEqual(200);
  });
});
