import { describe, it, expect } from 'vitest';
import {
  buildArchitecturePrompt,
  buildFileSummaryBatch,
  filesToEnrich,
  mergeArchitectureResult,
  mergeFileSummaries,
} from '@/lib/repoIndexEnricher';
import type { CodebaseIndex, FileEntry, DirectoryEntry } from '@/lib/repoIndexTypes';

function makeEntry(overrides: Partial<FileEntry> & { path: string }): FileEntry {
  return {
    lines: 50, bytes: 1000, exports: [], jsDoc: null,
    imports: [], importedBy: [], pattern: null, summary: null,
    ...overrides,
  };
}

function makeIndex(files: FileEntry[], dirs: DirectoryEntry[] = []): CodebaseIndex {
  const fileMap: Record<string, FileEntry> = {};
  for (const f of files) fileMap[f.path] = f;
  const dirMap: Record<string, DirectoryEntry> = {};
  for (const d of dirs) dirMap[d.path] = d;
  return {
    meta: { owner: 'test', repo: 'test', branch: 'main', commitSha: 'abc', indexedAt: '', enrichmentStatus: 'static' },
    files: fileMap, directories: dirMap, graph: { edges: [] },
  };
}

describe('filesToEnrich', () => {
  it('excludes files with jsDoc', () => {
    const index = makeIndex([
      makeEntry({ path: 'lib/a.ts', jsDoc: 'Already documented' }),
      makeEntry({ path: 'lib/b.ts', jsDoc: null }),
    ]);
    const result = filesToEnrich(index);
    expect(result.map(f => f.path)).toEqual(['lib/b.ts']);
  });

  it('excludes self-explanatory patterns', () => {
    const index = makeIndex([
      makeEntry({ path: 'tests/a.test.ts', pattern: 'test' }),
      makeEntry({ path: 'tailwind.config.ts', pattern: 'config' }),
      makeEntry({ path: 'styles/global.css', pattern: 'style' }),
      makeEntry({ path: 'prisma/migrations/001.sql', pattern: 'migration' }),
      makeEntry({ path: 'prisma/seed.ts', pattern: 'seed' }),
      makeEntry({ path: 'lib/auth.ts', pattern: 'util' }),
    ]);
    const result = filesToEnrich(index);
    expect(result.map(f => f.path)).toEqual(['lib/auth.ts']);
  });

  it('excludes files with meaningful exports', () => {
    const index = makeIndex([
      makeEntry({ path: 'lib/a.ts', exports: ['createToken', 'verifyToken'] }),
      makeEntry({ path: 'lib/b.ts', exports: [] }),
      makeEntry({ path: 'lib/c.ts', exports: ['default'] }),
    ]);
    const result = filesToEnrich(index);
    expect(result.map(f => f.path)).toContain('lib/b.ts');
    expect(result.map(f => f.path)).toContain('lib/c.ts');
    expect(result.map(f => f.path)).not.toContain('lib/a.ts');
  });
});

describe('buildArchitecturePrompt', () => {
  it('includes directory info and tech stack', () => {
    const index = makeIndex(
      [makeEntry({ path: 'lib/auth.ts', exports: ['verifyToken'], pattern: 'util' })],
      [{ path: 'lib', fileCount: 5, patterns: { util: 5 }, summary: null }],
    );
    const prompt = buildArchitecturePrompt(index, ['TypeScript', 'Next.js']);
    expect(prompt).toContain('lib');
    expect(prompt).toContain('TypeScript');
    expect(prompt).toContain('Next.js');
  });
});

describe('buildFileSummaryBatch', () => {
  it('creates batch of file representations', () => {
    const entries = [
      makeEntry({ path: 'lib/auth.ts', lines: 100, exports: ['createToken'], imports: ['lib/db.ts'], pattern: 'util' }),
      makeEntry({ path: 'lib/db.ts', lines: 30, exports: ['prisma'], pattern: 'util' }),
    ];
    const result = buildFileSummaryBatch(entries);
    expect(result).toContain('lib/auth.ts');
    expect(result).toContain('100 lines');
    expect(result).toContain('createToken');
    expect(result).toContain('lib/db.ts');
  });
});

describe('mergeArchitectureResult', () => {
  it('merges overview and directory summaries into index', () => {
    const index = makeIndex(
      [makeEntry({ path: 'lib/auth.ts' })],
      [{ path: 'lib', fileCount: 1, patterns: {}, summary: null }],
    );
    const result = {
      overview: 'A Next.js authentication app',
      directories: { lib: 'Core business logic' },
      keyFiles: ['lib/auth.ts'],
    };
    mergeArchitectureResult(index, result);
    expect(index.directories['lib'].summary).toBe('Core business logic');
  });
});

describe('mergeFileSummaries', () => {
  it('merges file summaries into index', () => {
    const index = makeIndex([
      makeEntry({ path: 'lib/auth.ts' }),
      makeEntry({ path: 'lib/db.ts' }),
    ]);
    const summaries = {
      'lib/auth.ts': 'JWT authentication and token management',
      'lib/db.ts': 'Prisma client singleton',
    };
    mergeFileSummaries(index, summaries);
    expect(index.files['lib/auth.ts'].summary).toBe('JWT authentication and token management');
    expect(index.files['lib/db.ts'].summary).toBe('Prisma client singleton');
  });
});
