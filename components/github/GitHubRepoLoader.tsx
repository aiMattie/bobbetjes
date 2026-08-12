'use client';

import { useState, useEffect } from 'react';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';

interface RepoContext {
  summary: string;
  techStack: string[];
  fileTree: string[];
  readme: string | null;
}

interface RepoLoadedData {
  projectId: string;
  clonePath: string;
  owner: string;
  repo: string;
  branch: string;
  repoContext: RepoContext;
  codebaseIndex?: CodebaseIndex | null;
}

interface GitHubRepoLoaderProps {
  onRepoLoaded: (data: RepoLoadedData) => void;
  onClose: () => void;
  hasGitHubToken?: boolean;
  onGitHubLogin?: () => void;
}

export default function GitHubRepoLoader({
  onRepoLoaded,
  onClose,
}: GitHubRepoLoaderProps) {
  const [url, setUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [branches, setBranches] = useState<string[]>([]);
  const [isFetchingBranches, setIsFetchingBranches] = useState(false);

  useEffect(() => {
    const match = url.match(/github\.com\/([^/]+)\/([^/\s.]+)/);
    if (!match) {
      setBranches([]);
      return;
    }

    const [, owner, repo] = match;
    const controller = new AbortController();

    const fetchBranches = async () => {
      setIsFetchingBranches(true);
      try {
        const res = await fetch(
          `/api/github/branches?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`,
          { signal: controller.signal }
        );

        if (!res.ok) throw new Error(`Status ${res.status}`);

        const data = await res.json();
        const branchNames: string[] = data.branches ?? [];
        const defaultBranch: string = data.defaultBranch ?? branchNames[0] ?? 'main';
        setBranches(branchNames);
        setBranch(defaultBranch);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setBranches([]);
        }
      } finally {
        setIsFetchingBranches(false);
      }
    };

    fetchBranches();

    return () => {
      controller.abort();
    };
  }, [url]);

  const handleLoad = async () => {
    if (!url.trim()) {
      setError('Voer een GitHub repository URL in.');
      return;
    }

    setError('');
    setIsLoading(true);
    setStatusMessage('Repository klonen...');

    try {
      const response = await fetch('/api/github/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repoUrl: url.trim(), branch: branch.trim() || 'main' }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body?.error ?? `Server error: ${response.status}`);
      }

      const data: RepoLoadedData = await response.json();
      setStatusMessage('Repository geladen! ★');
      onRepoLoaded(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er is een fout opgetreden.');
      setStatusMessage('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-md mx-4 rounded-[8px] border-2 p-6"
        style={{
          backgroundColor: '#FFFCF5',
          borderColor: '#7C3AED',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2
            className="text-lg font-[family-name:var(--font-title)]"
            style={{ color: '#7C3AED' }}
          >
            ★ GitHub Repository Laden
          </h2>
          <button
            onClick={onClose}
            className="rounded-[8px] border-2 px-2 py-1 font-[family-name:var(--font-game)] text-sm transition-opacity hover:opacity-70"
            style={{ borderColor: '#7C3AED', color: '#7C3AED' }}
            aria-label="Sluiten"
          >
            ✕
          </button>
        </div>

        {/* SSH clone — no token needed */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="repo-url"
                className="font-[family-name:var(--font-game)] text-xs"
                style={{ color: '#7C3AED' }}
              >
                Repository URL
              </label>
              <input
                id="repo-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/eigenaar/repo"
                disabled={isLoading}
                className="rounded-[8px] border-2 px-3 py-2 font-[family-name:var(--font-code)] text-sm outline-none transition-colors"
                style={{
                  borderColor: '#7C3AED',
                  backgroundColor: '#FFFCF5',
                  color: '#1a1a1a',
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="repo-branch"
                className="font-[family-name:var(--font-game)] text-xs"
                style={{ color: '#7C3AED' }}
              >
                Branch{isFetchingBranches ? ' (laden...)' : ''}
              </label>
              {branches.length > 0 ? (
                <select
                  id="repo-branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  disabled={isLoading}
                  className="rounded-[8px] border-2 px-3 py-2 font-[family-name:var(--font-code)] text-sm outline-none transition-colors"
                  style={{
                    borderColor: '#7C3AED',
                    backgroundColor: '#FFFCF5',
                    color: '#1a1a1a',
                  }}
                >
                  {branches.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              ) : (
                <input
                  id="repo-branch"
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                  disabled={isLoading}
                  className="rounded-[8px] border-2 px-3 py-2 font-[family-name:var(--font-code)] text-sm outline-none transition-colors"
                  style={{
                    borderColor: '#7C3AED',
                    backgroundColor: '#FFFCF5',
                    color: '#1a1a1a',
                  }}
                />
              )}
            </div>

            {/* Status message */}
            {isLoading && statusMessage && (
              <p
                className="font-[family-name:var(--font-game)] text-sm"
                style={{ color: '#7C3AED' }}
              >
                {statusMessage}
              </p>
            )}

            {/* Error message */}
            {error && (
              <p
                className="font-[family-name:var(--font-game)] text-sm"
                style={{ color: '#dc2626' }}
              >
                {error}
              </p>
            )}

            <button
              onClick={handleLoad}
              disabled={isLoading}
              className="rounded-[8px] border-2 px-4 py-2 font-[family-name:var(--font-game)] text-sm font-semibold transition-opacity"
              style={{
                backgroundColor: '#7C3AED',
                borderColor: '#7C3AED',
                color: '#FFFCF5',
                opacity: isLoading ? 0.6 : 1,
                cursor: isLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {isLoading ? 'Bezig...' : '★ Repository Laden'}
            </button>
          </div>
      </div>
    </div>
  );
}
