'use client';

import { useState } from 'react';
import { GitHubFileChange } from '@/lib/types';

interface FeedbackPanelProps {
  changes: GitHubFileChange[];
  projectName: string;
  onSubmitFeedback: (feedback: string) => void;
  onClose: () => void;
  isProcessing: boolean;
}

export default function FeedbackPanel({
  changes,
  projectName,
  onSubmitFeedback,
  onClose,
  isProcessing,
}: FeedbackPanelProps) {
  const [generalFeedback, setGeneralFeedback] = useState('');
  const [fileFeedback, setFileFeedback] = useState<Record<string, string>>({});
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>({});

  function toggleFile(filePath: string) {
    setExpandedFiles((prev) => ({ ...prev, [filePath]: !prev[filePath] }));
  }

  function setFileNote(filePath: string, value: string) {
    setFileFeedback((prev) => ({ ...prev, [filePath]: value }));
  }

  function buildCombinedFeedback(): string {
    const parts: string[] = [];

    if (generalFeedback.trim()) {
      parts.push(`Algemene feedback: ${generalFeedback.trim()}`);
    }

    for (const change of changes) {
      const note = fileFeedback[change.filePath]?.trim();
      if (note) {
        parts.push(`Feedback voor ${change.filePath}: ${note}`);
      }
    }

    return parts.join('\n\n');
  }

  const combined = buildCombinedFeedback();
  const hasContent = combined.length > 0;

  function handleSubmit() {
    if (!hasContent || isProcessing) return;
    onSubmitFeedback(combined);
  }

  return (
    <div
      className="flex flex-col gap-4 p-4 rounded-[8px] border-2"
      style={{ borderColor: '#E5E7EB', backgroundColor: '#FFFCF5' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <h2
          className="text-lg font-bold"
          style={{ fontFamily: 'var(--font-game)', color: '#7C3AED' }}
        >
          ★ Feedback — {projectName}
        </h2>
        <button
          onClick={onClose}
          disabled={isProcessing}
          aria-label="Sluiten"
          className="flex items-center justify-center w-7 h-7 rounded-[8px] border-2 text-sm font-bold transition-colors disabled:opacity-40"
          style={{
            fontFamily: 'var(--font-game)',
            borderColor: '#E5E7EB',
            color: '#6B7280',
            backgroundColor: 'transparent',
          }}
        >
          ✕
        </button>
      </div>

      {/* General feedback */}
      <div className="flex flex-col gap-1">
        <label
          className="text-sm font-medium"
          style={{ fontFamily: 'var(--font-body)', color: '#374151' }}
        >
          Algemene feedback
        </label>
        <textarea
          value={generalFeedback}
          onChange={(e) => setGeneralFeedback(e.target.value)}
          disabled={isProcessing}
          placeholder="Schrijf hier je algemene opmerkingen…"
          rows={4}
          className="w-full resize-y rounded-[8px] border-2 px-3 py-2 text-sm outline-none transition-colors disabled:opacity-50"
          style={{
            fontFamily: 'var(--font-body)',
            borderColor: '#E5E7EB',
            backgroundColor: '#FFFFFF',
            color: '#374151',
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = '#7C3AED')}
          onBlur={(e) => (e.currentTarget.style.borderColor = '#E5E7EB')}
        />
      </div>

      {/* Per-file annotations */}
      {changes.length > 0 && (
        <div className="flex flex-col gap-2">
          <span
            className="text-sm font-medium"
            style={{ fontFamily: 'var(--font-body)', color: '#374151' }}
          >
            Feedback per bestand
          </span>

          <div className="flex flex-col gap-2">
            {changes.map((change) => {
              const isExpanded = !!expandedFiles[change.filePath];
              const note = fileFeedback[change.filePath] ?? '';
              const hasNote = note.trim().length > 0;

              return (
                <div
                  key={change.filePath}
                  className="rounded-[8px] border-2 overflow-hidden"
                  style={{ borderColor: isExpanded ? '#7C3AED' : '#E5E7EB' }}
                >
                  {/* Clickable filename row */}
                  <button
                    onClick={() => toggleFile(change.filePath)}
                    disabled={isProcessing}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors disabled:opacity-50"
                    style={{
                      backgroundColor: isExpanded ? '#F5F0FF' : '#FFFFFF',
                    }}
                  >
                    <span
                      className="text-xs font-medium truncate"
                      style={{
                        fontFamily: 'var(--font-code)',
                        color: isExpanded ? '#7C3AED' : '#374151',
                      }}
                    >
                      {change.filePath}
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                      {hasNote && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-[8px] border-2"
                          style={{
                            fontFamily: 'var(--font-game)',
                            borderColor: '#FF6B9D',
                            color: '#FF6B9D',
                            backgroundColor: '#FFF0F6',
                          }}
                        >
                          ★
                        </span>
                      )}
                      <span
                        className="text-xs"
                        style={{
                          fontFamily: 'var(--font-game)',
                          color: '#6B7280',
                        }}
                      >
                        {isExpanded ? '▲' : '▼'}
                      </span>
                    </span>
                  </button>

                  {/* Expandable textarea */}
                  {isExpanded && (
                    <div className="px-3 pb-3 pt-1" style={{ backgroundColor: '#F5F0FF' }}>
                      <textarea
                        value={note}
                        onChange={(e) => setFileNote(change.filePath, e.target.value)}
                        disabled={isProcessing}
                        placeholder={`Feedback voor ${change.filePath}…`}
                        rows={3}
                        className="w-full resize-y rounded-[8px] border-2 px-3 py-2 text-sm outline-none transition-colors disabled:opacity-50"
                        style={{
                          fontFamily: 'var(--font-body)',
                          borderColor: '#E5E7EB',
                          backgroundColor: '#FFFFFF',
                          color: '#374151',
                        }}
                        onFocus={(e) => (e.currentTarget.style.borderColor = '#7C3AED')}
                        onBlur={(e) => (e.currentTarget.style.borderColor = '#E5E7EB')}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 pt-2 border-t-2" style={{ borderColor: '#E5E7EB' }}>
        <button
          onClick={handleSubmit}
          disabled={!hasContent || isProcessing}
          className="px-4 py-2 rounded-[8px] border-2 text-sm font-bold transition-colors disabled:opacity-40"
          style={{
            fontFamily: 'var(--font-game)',
            backgroundColor: '#7C3AED',
            borderColor: '#7C3AED',
            color: '#FFFFFF',
          }}
        >
          {isProcessing ? '★ Verwerken…' : '★ Wijzigingen Doorvoeren'}
        </button>

        <button
          onClick={onClose}
          disabled={isProcessing}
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
