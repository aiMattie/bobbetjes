import path from 'path';

/**
 * Parse import/require/Python-from statements from file content.
 * Resolves relative paths based on the file's directory.
 * Skips node builtins and package imports (non-relative).
 */
export function parseImports(fileContent: string, filePath: string): string[] {
  const dir = path.dirname(filePath);
  const results: string[] = [];

  // Match ES import statements: import ... from '...'
  const esImportRegex = /import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  // Match require statements: require('...')
  const requireRegex = /require\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  // Match Python from-import: from .something import ...
  const pythonImportRegex = /^from\s+(\.+\S*)\s+import\s+/gm;

  const extractRelative = (specifier: string): string | null => {
    if (!specifier.startsWith('.')) return null;
    return path.normalize(path.join(dir, specifier));
  };

  let match: RegExpExecArray | null;

  while ((match = esImportRegex.exec(fileContent)) !== null) {
    const resolved = extractRelative(match[1]);
    if (resolved !== null && !results.includes(resolved)) {
      results.push(resolved);
    }
  }

  while ((match = requireRegex.exec(fileContent)) !== null) {
    const resolved = extractRelative(match[1]);
    if (resolved !== null && !results.includes(resolved)) {
      results.push(resolved);
    }
  }

  while ((match = pythonImportRegex.exec(fileContent)) !== null) {
    // Python relative imports: . means current dir, .. means parent, etc.
    const specifier = match[1];
    // Convert Python relative import to path: leading dots become ../
    let dotCount = 0;
    let i = 0;
    while (i < specifier.length && specifier[i] === '.') {
      dotCount++;
      i++;
    }
    const modulePart = specifier.slice(i).replace(/\./g, '/');
    // One dot = current dir (same as ./), two dots = parent (../), etc.
    const prefix = dotCount === 1 ? './' : '../'.repeat(dotCount - 1);
    const pathSpecifier = modulePart ? `${prefix}${modulePart}` : prefix.slice(0, -1) || '.';
    const resolved = path.normalize(path.join(dir, pathSpecifier));
    if (!results.includes(resolved)) {
      results.push(resolved);
    }
  }

  return results;
}

const EXTENSIONS_TO_TRY = ['.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '.py'];

/**
 * Resolve a bare path (no extension) to an actual file by trying known extensions.
 */
async function resolveFile(
  basePath: string,
  readFile: (p: string) => Promise<string | null>,
): Promise<string | null> {
  // If the path already has a known extension, try it directly first
  const knownExts = ['.ts', '.tsx', '.js', '.jsx', '.py'];
  const hasExt = knownExts.some((ext) => basePath.endsWith(ext));
  if (hasExt) {
    const content = await readFile(basePath);
    if (content !== null) return basePath;
  }

  for (const ext of EXTENSIONS_TO_TRY) {
    const candidate = ext.startsWith('/') ? basePath + ext : basePath + ext;
    const content = await readFile(candidate);
    if (content !== null) return candidate;
  }
  return null;
}

/**
 * Given a target file, find:
 * 1. Files it imports (by parsing its content)
 * 2. Files that import it (by scanning up to 50 files from the file tree)
 *
 * @param targetFile - Absolute path to the file to trace
 * @param fileTree   - List of file paths to scan for reverse imports
 * @param readFile   - Async function to read a file; returns null if not found
 * @returns Array of unique absolute file paths related to the target
 */
export async function traceImports(
  targetFile: string,
  fileTree: string[],
  readFile: (p: string) => Promise<string | null>,
): Promise<string[]> {
  const related = new Set<string>();

  // 1. Parse imports made by targetFile
  const targetContent = await readFile(targetFile);
  if (targetContent !== null) {
    const imported = parseImports(targetContent, targetFile);
    for (const rawPath of imported) {
      const resolved = await resolveFile(rawPath, readFile);
      if (resolved !== null && resolved !== targetFile) {
        related.add(resolved);
      }
    }
  }

  // 2. Find files that import targetFile (scan up to 50 from tree)
  const filesToScan = fileTree.slice(0, 50);
  await Promise.all(
    filesToScan.map(async (filePath) => {
      if (filePath === targetFile) return;
      const content = await readFile(filePath);
      if (content === null) return;
      const imports = parseImports(content, filePath);
      for (const rawPath of imports) {
        const resolved = await resolveFile(rawPath, readFile);
        if (resolved === targetFile) {
          related.add(filePath);
          break;
        }
      }
    }),
  );

  return Array.from(related);
}
