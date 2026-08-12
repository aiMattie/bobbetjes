import { describe, it, expect } from 'vitest';
import { selectFilesFromIndex, scoreFile } from '@/lib/repoIndexSelector';
import type { CodebaseIndex, FileEntry } from '@/lib/repoIndexTypes';

function makeEntry(overrides: Partial<FileEntry> & { path: string }): FileEntry {
  return {
    lines: 100,
    bytes: 2000,
    exports: [],
    jsDoc: null,
    imports: [],
    importedBy: [],
    pattern: null,
    summary: null,
    ...overrides,
  };
}

function makeIndex(files: FileEntry[]): CodebaseIndex {
  const fileMap: Record<string, FileEntry> = {};
  for (const f of files) fileMap[f.path] = f;
  return {
    meta: {
      owner: 'test',
      repo: 'test',
      branch: 'main',
      commitSha: 'abc',
      indexedAt: '',
      enrichmentStatus: 'complete',
    },
    files: fileMap,
    directories: {},
    graph: { edges: [] },
  };
}

describe('scoreFile', () => {
  it('scores +3 for export name keyword match', () => {
    const entry = makeEntry({
      path: 'lib/auth.ts',
      exports: ['createToken', 'verifyToken'],
    });
    const score = scoreFile(entry, ['token', 'auth']);
    expect(score).toBeGreaterThanOrEqual(3);
  });

  it('scores +2 for summary keyword match', () => {
    const entry = makeEntry({
      path: 'lib/foo.ts',
      summary: 'Handles JWT authentication and token refresh',
    });
    const score = scoreFile(entry, ['authentication']);
    expect(score).toBeGreaterThanOrEqual(2);
  });

  it('scores +1 for path keyword match', () => {
    const entry = makeEntry({ path: 'lib/auth.ts' });
    const score = scoreFile(entry, ['auth']);
    expect(score).toBeGreaterThanOrEqual(1);
  });

  it('scores +1 for matching pattern', () => {
    const entry = makeEntry({
      path: 'app/api/foo/route.ts',
      pattern: 'route',
    });
    const score = scoreFile(entry, ['api', 'endpoint']);
    expect(score).toBeGreaterThanOrEqual(1);
  });

  it('returns 0 for no match', () => {
    const entry = makeEntry({ path: 'lib/unrelated.ts' });
    const score = scoreFile(entry, ['authentication', 'token']);
    expect(score).toBe(0);
  });
});

describe('selectFilesFromIndex', () => {
  it('returns top scoring files', () => {
    const index = makeIndex([
      makeEntry({
        path: 'lib/auth.ts',
        exports: ['createToken', 'verifyToken'],
        summary: 'JWT auth',
      }),
      makeEntry({
        path: 'lib/db.ts',
        exports: ['prisma'],
        summary: 'Database client',
      }),
      makeEntry({
        path: 'lib/unrelated.ts',
        exports: ['foo'],
        summary: 'Does something else',
      }),
    ]);
    const result = selectFilesFromIndex(index, 'Fix the token authentication bug');
    expect(result[0]).toBe('lib/auth.ts');
  });

  it('includes dependency neighbors', () => {
    const index = makeIndex([
      makeEntry({
        path: 'lib/auth.ts',
        exports: ['verifyToken'],
        imports: ['lib/db.ts'],
      }),
      makeEntry({
        path: 'lib/db.ts',
        exports: ['prisma'],
        importedBy: ['lib/auth.ts'],
      }),
      makeEntry({ path: 'lib/unrelated.ts', exports: ['bar'] }),
    ]);
    const result = selectFilesFromIndex(index, 'Fix token verification');
    expect(result).toContain('lib/auth.ts');
    expect(result).toContain('lib/db.ts');
  });

  it('respects max 15 files limit', () => {
    const files = Array.from({ length: 30 }, (_, i) =>
      makeEntry({
        path: `lib/file${i}.ts`,
        exports: ['auth'],
        summary: 'auth related',
      })
    );
    const index = makeIndex(files);
    const result = selectFilesFromIndex(index, 'auth');
    expect(result.length).toBeLessThanOrEqual(15);
  });

  it('returns empty array when no matches', () => {
    const index = makeIndex([makeEntry({ path: 'lib/foo.ts', exports: ['bar'] })]);
    const result = selectFilesFromIndex(index, 'quantum physics calculations');
    expect(result).toEqual([]);
  });
});
