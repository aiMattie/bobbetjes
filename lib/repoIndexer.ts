import fs from 'fs';
import path from 'path';
import { parseImports } from '@/lib/importTracer';
import type { CodebaseIndex, FileEntry, DirectoryEntry, FilePattern } from '@/lib/repoIndexTypes';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SKIP_DIRS = new Set([
  'node_modules', '.git', '.next', '.nuxt', 'dist', 'build',
  '.turbo', '.cache', 'coverage', '__pycache__', '.venv', 'venv',
  '.mypy_cache', 'target', 'vendor', '.bundle',
]);

const TEXT_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py', '.rs', '.go', '.rb', '.java', '.kt',
  '.json', '.yaml', '.yml', '.toml', '.md', '.txt',
  '.css', '.scss', '.less', '.html', '.svg', '.sql',
  '.prisma', '.graphql', '.gql', '.sh', '.bash', '.zsh',
  '.env', '.example', '.local',
]);

const MAX_FILE_BYTES = 100 * 1024; // 100 KB

// ---------------------------------------------------------------------------
// extractExports
// ---------------------------------------------------------------------------

/**
 * Regex-based extraction of exported names from JS/TS source code.
 */
export function extractExports(content: string): string[] {
  const results: string[] = [];

  // Named exports: export function/const/let/var/class/type/interface/enum Name
  const namedExportRegex =
    /^export\s+(?:async\s+)?(?:function|const|let|var|class|type|interface|enum)\s+(\w+)/gm;
  let match: RegExpExecArray | null;
  while ((match = namedExportRegex.exec(content)) !== null) {
    results.push(match[1]);
  }

  // Default export with a name: export default function/class Name
  const defaultNamedRegex = /^export\s+default\s+(?:async\s+)?(?:function|class)\s+(\w+)/gm;
  while ((match = defaultNamedRegex.exec(content)) !== null) {
    if (!results.includes(match[1])) results.push(match[1]);
  }

  // Anonymous default export: export default <anything not function/class with name>
  // Only add 'default' if there's a default export that we haven't already captured as named
  const defaultAnonRegex = /^export\s+default\s+(?!(?:async\s+)?(?:function|class)\s+\w)/gm;
  if (defaultAnonRegex.test(content)) {
    if (!results.includes('default')) results.push('default');
  }

  // module.exports = { name1, name2 }
  const moduleExportsRegex = /module\.exports\s*=\s*\{([^}]+)\}/g;
  while ((match = moduleExportsRegex.exec(content)) !== null) {
    const names = match[1].split(',').map((s) => s.trim().split(':')[0].trim()).filter(Boolean);
    for (const name of names) {
      if (name && /^\w+$/.test(name) && !results.includes(name)) {
        results.push(name);
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// detectPattern
// ---------------------------------------------------------------------------

/**
 * Detect the file's role based on its path. Order matters — more specific
 * checks must come first.
 */
export function detectPattern(filePath: string): FilePattern | null {
  const normalized = filePath.replace(/\\/g, '/');
  const basename = path.basename(normalized);
  const ext = path.extname(basename).toLowerCase();

  // Test
  if (/\.(test|spec)\.[jt]sx?$/.test(basename) || /\/__tests__\//.test(normalized)) {
    return 'test';
  }

  // Route (Next.js app router or pages/api)
  if (basename === 'route.ts' || basename === 'route.js') return 'route';
  if (/^pages\/api\//.test(normalized) || /\/pages\/api\//.test(normalized)) return 'route';

  // Page (Next.js app router)
  if (basename === 'page.tsx' || basename === 'page.ts' || basename === 'page.jsx' || basename === 'page.js') {
    return 'page';
  }

  // Seed
  if (/prisma\/seed\.[jt]sx?$/.test(normalized)) return 'seed';

  // Migration
  if (/prisma\/migrations\//.test(normalized)) return 'migration';

  // Model (Prisma schema)
  if (ext === '.prisma') return 'model';

  // Middleware
  if (basename === 'middleware.ts' || basename === 'middleware.js') return 'middleware';

  // Config
  if (
    /\.(config|rc)\.[jt]sx?$/.test(basename) ||
    /\.(config|rc)\.json$/.test(basename) ||
    basename === 'tsconfig.json' ||
    basename === 'package.json' ||
    basename === 'package-lock.json' ||
    basename === 'yarn.lock' ||
    basename === 'pnpm-lock.yaml' ||
    basename === 'bun.lockb' ||
    /^\.env/.test(basename) ||
    ext === '.toml' ||
    basename === 'Makefile' ||
    basename === 'Dockerfile' ||
    basename === 'docker-compose.yml' ||
    basename === 'docker-compose.yaml'
  ) {
    return 'config';
  }

  // Hook — check BEFORE component/util so lib/useAuth.ts -> hook
  if (/(^|\/)hooks\//.test(normalized) || /^use[A-Z]/.test(basename)) {
    return 'hook';
  }

  // Component
  if (/(^|\/)components\//.test(normalized) && (ext === '.tsx' || ext === '.jsx')) {
    return 'component';
  }

  // Style
  if (['.css', '.scss', '.less'].includes(ext)) return 'style';

  // Type definition
  if (ext === '.d.ts' || /(^|\/)types\//.test(normalized)) return 'type';

  // Util (lib/, utils/, helpers/)
  if (/(^|\/)(?:lib|utils|helpers)\//.test(normalized)) return 'util';

  return null;
}

// ---------------------------------------------------------------------------
// extractLeadingComment
// ---------------------------------------------------------------------------

/**
 * Extract the first JSDoc or single-line comment at the top of a file.
 * Returns cleaned text, max 200 characters.
 */
export function extractLeadingComment(content: string): string | null {
  const trimmed = content.trimStart();

  // JSDoc: /** ... */
  const jsdocMatch = trimmed.match(/^\/\*\*\s*([\s\S]*?)\s*\*\//);
  if (jsdocMatch) {
    const inner = jsdocMatch[1]
      .split('\n')
      .map((line) => line.replace(/^\s*\*\s?/, '').trim())
      .filter(Boolean)
      .join(' ');
    return inner.slice(0, 200) || null;
  }

  // Single-line: // ...
  const singleMatch = trimmed.match(/^\/\/\s*(.+)/);
  if (singleMatch) {
    return singleMatch[1].trim().slice(0, 200);
  }

  return null;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function listFilesRecursive(dir: string, baseDir: string, results: string[] = []): string[] {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }

  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listFilesRecursive(fullPath, baseDir, results);
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, fullPath));
    }
  }
  return results;
}

function isTextFile(filePath: string): boolean {
  const base = path.basename(filePath).toLowerCase();
  const ext = path.extname(base).toLowerCase();

  if (TEXT_EXTENSIONS.has(ext)) return true;

  // Handle dotfiles like .env, .env.example, .env.local
  if (base.startsWith('.env')) return true;

  // Extensionless or compound extensions
  if (ext === '') return false;

  return false;
}

function resolveImportPath(
  importedPath: string,
  allFilePaths: Set<string>
): string | null {
  // Direct match
  if (allFilePaths.has(importedPath)) return importedPath;

  // Try adding extensions
  const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
  for (const ext of extensions) {
    const candidate = importedPath + ext;
    if (allFilePaths.has(candidate)) return candidate;
  }

  // Try index files
  const indexFiles = ['/index.ts', '/index.tsx', '/index.js'];
  for (const idx of indexFiles) {
    const candidate = importedPath + idx;
    if (allFilePaths.has(candidate)) return candidate;
  }

  return null;
}

// ---------------------------------------------------------------------------
// buildCodebaseIndex
// ---------------------------------------------------------------------------

export async function buildCodebaseIndex(
  clonePath: string,
  meta: {
    owner: string;
    repo: string;
    branch: string;
    commitSha: string;
  }
): Promise<CodebaseIndex> {
  const allRelativePaths = listFilesRecursive(clonePath, clonePath);
  const allPathsSet = new Set(allRelativePaths);

  const files: Record<string, FileEntry> = {};
  const directories: Record<string, DirectoryEntry> = {};
  const importedByMap: Record<string, Set<string>> = {};

  // First pass: parse each file
  for (const relPath of allRelativePaths) {
    if (!isTextFile(relPath)) continue;

    const absPath = path.join(clonePath, relPath);

    let stat: fs.Stats;
    try {
      stat = fs.statSync(absPath);
    } catch {
      continue;
    }

    if (stat.size > MAX_FILE_BYTES) {
      // Still register but with empty content data
      files[relPath] = {
        path: relPath,
        lines: 0,
        bytes: stat.size,
        exports: [],
        jsDoc: null,
        imports: [],
        importedBy: [],
        pattern: detectPattern(relPath),
        summary: null,
      };
      continue;
    }

    let content: string;
    try {
      content = fs.readFileSync(absPath, 'utf-8');
    } catch {
      continue;
    }

    const lines = content.split('\n').length;
    const exports = extractExports(content);
    const jsDoc = extractLeadingComment(content);
    const pattern = detectPattern(relPath);

    // Parse imports (resolves relative paths based on file's dir inside clonePath)
    const absImports = parseImports(content, absPath);
    const resolvedImports: string[] = [];
    for (const absImport of absImports) {
      const rel = path.relative(clonePath, absImport);
      const resolved = resolveImportPath(rel, allPathsSet);
      if (resolved && !resolvedImports.includes(resolved)) {
        resolvedImports.push(resolved);
      }
    }

    files[relPath] = {
      path: relPath,
      lines,
      bytes: stat.size,
      exports,
      jsDoc,
      imports: resolvedImports,
      importedBy: [],
      pattern,
      summary: null,
    };

    // Build reverse map
    for (const imp of resolvedImports) {
      if (!importedByMap[imp]) importedByMap[imp] = new Set();
      importedByMap[imp].add(relPath);
    }
  }

  // Second pass: fill importedBy
  for (const [filePath, importers] of Object.entries(importedByMap)) {
    if (files[filePath]) {
      files[filePath].importedBy = Array.from(importers);
    }
  }

  // Build directory entries
  for (const relPath of Object.keys(files)) {
    const dirPath = path.dirname(relPath);
    if (!directories[dirPath]) {
      directories[dirPath] = { path: dirPath, fileCount: 0, patterns: {}, summary: null };
    }
    const dirEntry = directories[dirPath];
    dirEntry.fileCount++;
    const pattern = files[relPath].pattern;
    if (pattern) {
      dirEntry.patterns[pattern] = (dirEntry.patterns[pattern] ?? 0) + 1;
    }
  }

  // Build dependency graph edges
  const edges: [string, string][] = [];
  for (const [filePath, entry] of Object.entries(files)) {
    for (const imp of entry.imports) {
      edges.push([filePath, imp]);
    }
  }

  return {
    meta: {
      owner: meta.owner,
      repo: meta.repo,
      branch: meta.branch,
      commitSha: meta.commitSha,
      indexedAt: new Date().toISOString(),
      enrichmentStatus: 'static',
    },
    files,
    directories,
    graph: { edges },
  };
}
