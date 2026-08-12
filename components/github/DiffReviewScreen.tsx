'use client';

import { useState } from 'react';
import { GitHubFileChange } from '@/lib/types';
import DiffViewer from './DiffViewer';

interface DiffReviewScreenProps {
  changes: GitHubFileChange[];
  projectName: string;
  onCreatePR: (approvedChanges: GitHubFileChange[]) => void;
  onCancel: () => void;
  isCreatingPR: boolean;
}

export default function DiffReviewScreen({
  changes,
  projectName,
  onCreatePR,
  onCancel,
  isCreatingPR,
}: DiffReviewScreenProps) {
  const [checked, setChecked] = useState<boolean[]>(() => changes.map(() => true));

  const selectedCount = checked.filter(Boolean).length;
  const allSelected = selectedCount === changes.length;
  const noneSelected = selectedCount === 0;

  function toggleFile(index: number) {
    setChecked((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  }

  function selectAll() {
    setChecked(changes.map(() => true));
  }

  function deselectAll() {
    setChecked(changes.map(() => false));
  }

  function handleCreatePR() {
    const approved = changes.filter((_, i) => checked[i]);
    onCreatePR(approved);
  }

  return (
    <div
      className="flex flex-col gap-4 p-4 rounded-[8px] border-2"
      style={{ borderColor: '#E5E7EB', backgroundColor: '#FFFCF5' }}
    >
      {/* Title */}
      <h2
        className="text-lg font-bold"
        style={{ fontFamily: 'var(--font-game)', color: '#7C3AED' }}
      >
        ★ Wijzigingen Review — {projectName}
      </h2>

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          className="text-sm"
          style={{ fontFamily: 'var(--font-game)', color: '#6B7280' }}
        >
          {selectedCount} van {changes.length} bestanden geselecteerd
        </span>

        <button
          onClick={selectAll}
          disabled={allSelected}
          className="text-xs px-3 py-1 rounded-[8px] border-2 font-medium transition-colors disabled:opacity-40"
          style={{
            fontFamily: 'var(--font-game)',
            borderColor: '#7C3AED',
            color: '#7C3AED',
            backgroundColor: 'transparent',
          }}
        >
          Alles goedkeuren
        </button>

        <button
          onClick={deselectAll}
          disabled={noneSelected}
          className="text-xs px-3 py-1 rounded-[8px] border-2 font-medium transition-colors disabled:opacity-40"
          style={{
            fontFamily: 'var(--font-game)',
            borderColor: '#FF6B9D',
            color: '#FF6B9D',
            backgroundColor: 'transparent',
          }}
        >
          Alles afwijzen
        </button>
      </div>

      {/* File list */}
      <div className="flex flex-col gap-4">
        {changes.map((change, index) => (
          <div key={`${change.filePath}-${index}`} className="flex flex-col gap-2">
            {/* Checkbox row */}
            <label
              className="flex items-center gap-2 cursor-pointer select-none"
              style={{ fontFamily: 'var(--font-game)', fontSize: '0.8rem', color: '#374151' }}
            >
              <input
                type="checkbox"
                checked={checked[index]}
                onChange={() => toggleFile(index)}
                className="w-4 h-4 accent-[#7C3AED] cursor-pointer"
              />
              <span className="truncate">{change.filePath}</span>
            </label>

            {/* Show diff only when checked */}
            {checked[index] && <DiffViewer change={change} />}
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 pt-2 border-t-2" style={{ borderColor: '#E5E7EB' }}>
        <button
          onClick={handleCreatePR}
          disabled={noneSelected || isCreatingPR}
          className="px-4 py-2 rounded-[8px] border-2 text-sm font-bold transition-colors disabled:opacity-40"
          style={{
            fontFamily: 'var(--font-game)',
            backgroundColor: '#7C3AED',
            borderColor: '#7C3AED',
            color: '#FFFFFF',
          }}
        >
          {isCreatingPR
            ? '★ PR aanmaken…'
            : `★ PR Aanmaken (${selectedCount} bestand${selectedCount !== 1 ? 'en' : ''})`}
        </button>

        <button
          onClick={onCancel}
          disabled={isCreatingPR}
          className="px-4 py-2 rounded-[8px] border-2 text-sm font-medium transition-colors disabled:opacity-40"
          style={{
            fontFamily: 'var(--font-game)',
            borderColor: '#E5E7EB',
            color: '#6B7280',
            backgroundColor: 'transparent',
          }}
        >
          Annuleren
        </button>
      </div>
    </div>
  );
}
