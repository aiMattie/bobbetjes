'use client';

import { GitHubFileChange } from '@/lib/types';

const TRUNCATE_LIMIT = 3000;

function truncate(content: string): string {
  if (content.length <= TRUNCATE_LIMIT) return content;
  return content.slice(0, TRUNCATE_LIMIT) + '\n… (ingekort)';
}

const actionLabels: Record<GitHubFileChange['action'], string> = {
  modify: 'Gewijzigd',
  create: 'Nieuw',
  delete: 'Verwijderd',
};

const actionColors: Record<GitHubFileChange['action'], string> = {
  modify: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
  create: 'bg-green-100 text-green-800 border border-green-300',
  delete: 'bg-red-100 text-red-800 border border-red-300',
};

interface DiffViewerProps {
  change: GitHubFileChange;
}

export default function DiffViewer({ change }: DiffViewerProps) {
  const { filePath, action, content, originalContent } = change;

  return (
    <div
      className="rounded-[8px] border-2 overflow-hidden"
      style={{ borderColor: '#E5E7EB', backgroundColor: '#FFFCF5' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b-2"
        style={{ borderColor: '#E5E7EB', backgroundColor: '#F9FAFB' }}
      >
        <span
          className="text-sm truncate"
          style={{ fontFamily: 'var(--font-mono)', color: '#374151' }}
        >
          {filePath}
        </span>
        <span
          className={`ml-3 shrink-0 text-xs px-2 py-0.5 rounded-[4px] font-medium ${actionColors[action]}`}
          style={{ fontFamily: 'var(--font-game)' }}
        >
          {actionLabels[action]}
        </span>
      </div>

      {/* Body */}
      {action === 'delete' ? (
        <div
          className="px-3 py-4 text-sm"
          style={{ fontFamily: 'var(--font-game)', color: '#9CA3AF' }}
        >
          (bestand verwijderd)
        </div>
      ) : action === 'create' ? (
        <div className="overflow-auto" style={{ maxHeight: '256px' }}>
          <pre
            className="p-3 text-xs leading-relaxed whitespace-pre-wrap break-all"
            style={{ fontFamily: 'var(--font-mono)', color: '#374151' }}
          >
            {truncate(content)}
          </pre>
        </div>
      ) : (
        /* modify: side-by-side */
        <div className="grid grid-cols-2 divide-x-2" style={{ borderColor: '#E5E7EB' }}>
          {/* Origineel */}
          <div className="overflow-auto" style={{ maxHeight: '256px' }}>
            <div
              className="px-3 pt-2 pb-1 text-xs font-semibold sticky top-0"
              style={{
                fontFamily: 'var(--font-game)',
                color: '#DC2626',
                backgroundColor: '#FFFCF5',
                borderBottom: '1px solid #E5E7EB',
              }}
            >
              Origineel
            </div>
            <pre
              className="p-3 text-xs leading-relaxed whitespace-pre-wrap break-all"
              style={{ fontFamily: 'var(--font-mono)', color: '#9CA3AF' }}
            >
              {originalContent ? truncate(originalContent) : ''}
            </pre>
          </div>

          {/* Nieuw */}
          <div className="overflow-auto" style={{ maxHeight: '256px' }}>
            <div
              className="px-3 pt-2 pb-1 text-xs font-semibold sticky top-0"
              style={{
                fontFamily: 'var(--font-game)',
                color: '#16A34A',
                backgroundColor: '#FFFCF5',
                borderBottom: '1px solid #E5E7EB',
              }}
            >
              Nieuw
            </div>
            <pre
              className="p-3 text-xs leading-relaxed whitespace-pre-wrap break-all"
              style={{ fontFamily: 'var(--font-mono)', color: '#374151' }}
            >
              {truncate(content)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
