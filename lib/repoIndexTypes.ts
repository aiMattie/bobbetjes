export type FilePattern =
  | 'route'
  | 'page'
  | 'component'
  | 'hook'
  | 'model'
  | 'config'
  | 'test'
  | 'middleware'
  | 'migration'
  | 'seed'
  | 'util'
  | 'style'
  | 'type';

export interface FileEntry {
  path: string;
  lines: number;
  bytes: number;
  exports: string[];
  jsDoc: string | null;
  imports: string[];
  importedBy: string[];
  pattern: FilePattern | null;
  summary: string | null;
}

export interface DirectoryEntry {
  path: string;
  fileCount: number;
  patterns: Partial<Record<FilePattern, number>>;
  summary: string | null;
}

export interface DependencyGraph {
  edges: [string, string][];
}

export interface CodebaseIndex {
  meta: {
    owner: string;
    repo: string;
    branch: string;
    commitSha: string;
    indexedAt: string;
    enrichmentStatus: 'static' | 'enriching' | 'complete';
  };
  files: Record<string, FileEntry>;
  directories: Record<string, DirectoryEntry>;
  graph: DependencyGraph;
}

/** Cheapest model per provider for index enrichment */
export const CHEAP_MODELS: Record<string, string> = {
  claude: 'claude-haiku-4-5-20251001',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-2.0-flash',
  grok: 'grok-3-mini',
  ollama: 'llama3',
};
