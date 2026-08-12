import { describe, it, expect } from 'vitest';
import { parseImports, traceImports } from '@/lib/importTracer';
import path from 'path';

describe('parseImports', () => {
  describe('ES import statements', () => {
    it('resolves default import relative to file dir', () => {
      const content = `import { foo } from './utils'`;
      const result = parseImports(content, '/project/src/app.ts');
      expect(result).toContain(path.normalize('/project/src/utils'));
    });

    it('resolves named import from subdirectory', () => {
      const content = `import { bar } from './helpers/format'`;
      const result = parseImports(content, '/project/src/app.ts');
      expect(result).toContain(path.normalize('/project/src/helpers/format'));
    });

    it('resolves parent-directory import', () => {
      const content = `import { baz } from '../shared'`;
      const result = parseImports(content, '/project/src/components/Button.tsx');
      expect(result).toContain(path.normalize('/project/src/shared'));
    });

    it('resolves side-effect import', () => {
      const content = `import './styles.css'`;
      const result = parseImports(content, '/project/src/app.ts');
      expect(result).toContain(path.normalize('/project/src/styles.css'));
    });
  });

  describe('require statements', () => {
    it('resolves require of relative path', () => {
      const content = `const x = require('./helpers')`;
      const result = parseImports(content, '/project/src/index.ts');
      expect(result).toContain(path.normalize('/project/src/helpers'));
    });

    it('resolves require with double quotes', () => {
      const content = `const y = require("./config")`;
      const result = parseImports(content, '/project/src/index.ts');
      expect(result).toContain(path.normalize('/project/src/config'));
    });
  });

  describe('Python from-import statements', () => {
    it('resolves single-dot relative import', () => {
      const content = `from .utils import helper`;
      const result = parseImports(content, '/project/src/module.py');
      expect(result).toContain(path.normalize('/project/src/utils'));
    });

    it('resolves double-dot parent import', () => {
      const content = `from ..base import BaseClass`;
      const result = parseImports(content, '/project/src/sub/module.py');
      expect(result).toContain(path.normalize('/project/src/base'));
    });

    it('resolves dotted module path', () => {
      const content = `from .helpers.format import fmt`;
      const result = parseImports(content, '/project/src/module.py');
      expect(result).toContain(path.normalize('/project/src/helpers/format'));
    });
  });

  describe('skips non-relative (package) imports', () => {
    it('does not include bare package names', () => {
      const content = `import React from 'react'`;
      const result = parseImports(content, '/project/src/app.tsx');
      expect(result).not.toContain('react');
      expect(result.length).toBe(0);
    });

    it('does not include scoped packages', () => {
      const content = `import { something } from '@my-org/package'`;
      const result = parseImports(content, '/project/src/app.ts');
      expect(result.length).toBe(0);
    });

    it('does not include node builtins', () => {
      const content = `import path from 'path'\nimport fs from 'fs'`;
      const result = parseImports(content, '/project/src/app.ts');
      expect(result.length).toBe(0);
    });

    it('only returns relative imports when mixed with packages', () => {
      const content = [
        `import React from 'react'`,
        `import { foo } from './utils'`,
        `import path from 'path'`,
      ].join('\n');
      const result = parseImports(content, '/project/src/app.ts');
      expect(result).toHaveLength(1);
      expect(result[0]).toBe(path.normalize('/project/src/utils'));
    });
  });

  describe('empty input', () => {
    it('returns empty array for empty string', () => {
      expect(parseImports('', '/project/src/app.ts')).toEqual([]);
    });

    it('returns empty array for content with no imports', () => {
      const content = `const x = 1;\nconsole.log(x);`;
      expect(parseImports(content, '/project/src/app.ts')).toEqual([]);
    });
  });

  describe('deduplication', () => {
    it('does not return the same path twice', () => {
      const content = [
        `import { a } from './utils'`,
        `import { b } from './utils'`,
      ].join('\n');
      const result = parseImports(content, '/project/src/app.ts');
      const unique = new Set(result);
      expect(unique.size).toBe(result.length);
      expect(result).toHaveLength(1);
    });
  });
});

describe('traceImports', () => {
  const makeReadFile = (files: Record<string, string>) =>
    async (p: string): Promise<string | null> => files[p] ?? null;

  it('returns files imported by the target', async () => {
    const files: Record<string, string> = {
      '/src/app.ts': `import { helper } from './utils'`,
      '/src/utils.ts': `export const helper = () => {}`,
    };
    const result = await traceImports('/src/app.ts', [], makeReadFile(files));
    expect(result).toContain('/src/utils.ts');
  });

  it('returns files that import the target (reverse lookup)', async () => {
    const files: Record<string, string> = {
      '/src/app.ts': `import { helper } from './utils'`,
      '/src/utils.ts': `export const helper = () => {}`,
    };
    const result = await traceImports('/src/utils.ts', ['/src/app.ts'], makeReadFile(files));
    expect(result).toContain('/src/app.ts');
  });

  it('respects the 50-file scan limit for reverse lookup', async () => {
    const files: Record<string, string> = {};
    // 60 files, all importing the target
    for (let i = 0; i < 60; i++) {
      files[`/src/module${i}.ts`] = `import { x } from './target'`;
    }
    files['/src/target.ts'] = `export const x = 1`;

    const fileTree = Array.from({ length: 60 }, (_, i) => `/src/module${i}.ts`);
    const result = await traceImports('/src/target.ts', fileTree, makeReadFile(files));

    // Only first 50 files are scanned
    expect(result.length).toBeLessThanOrEqual(50);
  });

  it('returns empty array when target has no imports and nothing imports it', async () => {
    const files: Record<string, string> = {
      '/src/standalone.ts': `export const x = 1`,
    };
    const result = await traceImports('/src/standalone.ts', [], makeReadFile(files));
    expect(result).toEqual([]);
  });

  it('handles unreadable target file gracefully', async () => {
    const files: Record<string, string> = {};
    const result = await traceImports('/src/missing.ts', [], makeReadFile(files));
    expect(result).toEqual([]);
  });

  it('resolves imports using extension fallback', async () => {
    // Target imports './utils' without extension; actual file is 'utils.ts'
    const files: Record<string, string> = {
      '/src/app.ts': `import { helper } from './utils'`,
      '/src/utils.ts': `export const helper = () => {}`,
    };
    const result = await traceImports('/src/app.ts', [], makeReadFile(files));
    expect(result).toContain('/src/utils.ts');
  });

  it('resolves index file imports', async () => {
    // Target imports './components' which resolves to './components/index.ts'
    const files: Record<string, string> = {
      '/src/app.ts': `import { Button } from './components'`,
      '/src/components/index.ts': `export { Button } from './Button'`,
    };
    const result = await traceImports('/src/app.ts', [], makeReadFile(files));
    expect(result).toContain('/src/components/index.ts');
  });

  it('does not include target file itself in results', async () => {
    const files: Record<string, string> = {
      '/src/app.ts': `import { x } from './app'`,
    };
    const result = await traceImports('/src/app.ts', ['/src/app.ts'], makeReadFile(files));
    expect(result).not.toContain('/src/app.ts');
  });
});
