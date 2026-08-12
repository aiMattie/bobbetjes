'use client';

import { useState } from 'react';
import type { Project, ProjectStatus } from '@/lib/types';
import StatBar from '@/components/ui/StatBar';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  intake: 'Intake',
  planning: 'Planning',
  in_progress: 'In uitvoering',
  review: 'Review',
  deploying: 'Deploying',
  delivered: 'Opgeleverd',
  support: 'Support',
  completed: 'Voltooid',
  cancelled: 'Geannuleerd',
};

const STATUS_COLORS: Record<ProjectStatus, string> = {
  intake: '#FF6B9D',
  planning: '#60A5FA',
  in_progress: '#FB923C',
  review: '#7C3AED',
  deploying: '#FBBF24',
  delivered: '#34D399',
  support: '#3498DB',
  completed: '#2ECC71',
  cancelled: '#F87171',
};

interface ProjectCardProps {
  project: Project;
  isSelected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}

export default function ProjectCard({ project, isSelected, onSelect, onOpen }: ProjectCardProps) {
  const totalTasks = project.tasks.length;
  const doneTasks = project.tasks.filter((t) => t.status === 'done').length;
  const statusColor = STATUS_COLORS[project.status] ?? '#9CA3AF';
  const [channelStatus, setChannelStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [exportStatus, setExportStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [exportPath, setExportPath] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const canExport = project.id.startsWith('proj-');

  const handleExportToProjects = async (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setExportStatus('loading');
    setExportError(null);
    try {
      const token = localStorage.getItem('bobbetjes_token') ?? '';
      const res = await fetch('/api/orchestrate/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ projectId: project.id, name: project.name }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setExportError(data.error ?? `HTTP ${res.status}`);
        setExportStatus('error');
        return;
      }
      const data = (await res.json()) as { slug: string; targetPath: string };
      setExportPath(data.targetPath);
      setExportStatus('done');
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Onbekende fout');
      setExportStatus('error');
    }
  };

  const isDbProject = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(project.id);

  const handleCreateChannels = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setChannelStatus('loading');
    try {
      const token = localStorage.getItem('bobbetjes_token') ?? '';
      if (!token) {
        setChannelStatus('error');
        return;
      }
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };

      if (isDbProject) {
        // Project already in DB — just trigger channel creation
        const res = await fetch(`/api/projects/${project.id}/channels`, {
          method: 'POST',
          headers,
        });
        if (!res.ok) {
          console.error('Channel creation failed:', await res.text());
          setChannelStatus('error');
          return;
        }
      } else {
        // Client-side project — persist to DB first (triggers channel creation)
        const res = await fetch('/api/projects', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: project.name,
            description: project.description,
            sourceType: project.sourceType ?? 'intake',
            clonePath: project.clonePath,
            githubUrl: project.githubUrl,
            githubOwner: project.githubOwner,
            githubRepo: project.githubRepo,
            githubBranch: project.githubBranch,
          }),
        });
        if (!res.ok) {
          console.error('Project creation failed:', await res.text());
          setChannelStatus('error');
          return;
        }
      }
      setChannelStatus('done');
    } catch (err) {
      console.error('Channel creation failed:', err);
      setChannelStatus('error');
    }
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      onDoubleClick={onOpen}
      className={`
        w-full text-left rounded-[8px] border-2 p-4 space-y-3
        bg-wit cursor-pointer transition-colors duration-150
        ${isSelected ? 'border-paars bg-paars/5' : 'border-paars/30 hover:border-paars/60'}
      `}
    >
      {/* Name + status badge */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-[family-name:var(--font-game)] text-xl text-foreground truncate">
          {isSelected && <span className="text-paars mr-1">★</span>}
          {project.name}
        </h3>
        <span
          className="font-[family-name:var(--font-title)] text-[8px] px-2 py-0.5 rounded-[4px] text-white shrink-0"
          style={{ backgroundColor: statusColor }}
        >
          {STATUS_LABELS[project.status]}
        </span>
      </div>

      {/* Description */}
      {project.description && (
        <p className="font-[family-name:var(--font-game)] text-base text-foreground/60 line-clamp-2">
          {project.description}
        </p>
      )}

      {/* Progress bar */}
      {totalTasks > 0 && (
        <StatBar
          value={doneTasks}
          max={totalTasks}
          label={`${doneTasks}/${totalTasks} taken`}
          color="var(--bobbetjes-groen)"
        />
      )}

      {/* Source + activity indicator */}
      <div className="flex items-center justify-between">
        <span className="font-[family-name:var(--font-game)] text-base text-foreground/40">
          {project.sourceType === 'github' ? '⌥ GitHub' : '💬 Intake'}
        </span>
        <span className="font-[family-name:var(--font-game)] text-base text-foreground/40">
          {totalTasks === 0 ? 'Geen taken' : `${totalTasks} taken`}
        </span>
      </div>

      {/* Actions when selected */}
      {isSelected && (
        <div className="flex items-center gap-3 flex-wrap">
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => { e.stopPropagation(); onOpen(); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onOpen(); } }}
            className="inline-block font-[family-name:var(--font-game)] text-base text-paars hover:text-roze cursor-pointer transition-colors"
          >
            ★ Open Project ★
          </span>
          <span
            role="button"
            tabIndex={0}
            onClick={handleCreateChannels}
            onKeyDown={(e) => { if (e.key === 'Enter') handleCreateChannels(e as unknown as React.MouseEvent); }}
            className={`inline-block font-[family-name:var(--font-game)] text-base cursor-pointer transition-colors ${
              channelStatus === 'done'
                ? 'text-green-600'
                : channelStatus === 'error'
                  ? 'text-red-500'
                  : channelStatus === 'loading'
                    ? 'text-foreground/40 pointer-events-none'
                    : 'text-paars hover:text-roze'
            }`}
          >
            {channelStatus === 'loading'
              ? 'Aanmaken...'
              : channelStatus === 'done'
                ? '★ Kanalen aangemaakt'
                : channelStatus === 'error'
                  ? '★ Mislukt - probeer opnieuw'
                  : '★ Slack / Telegram ★'}
          </span>
          {canExport && (
            <span
              role="button"
              tabIndex={0}
              onClick={handleExportToProjects}
              onKeyDown={(e) => { if (e.key === 'Enter') handleExportToProjects(e); }}
              className={`inline-block font-[family-name:var(--font-game)] text-base cursor-pointer transition-colors ${
                exportStatus === 'done'
                  ? 'text-green-600'
                  : exportStatus === 'error'
                    ? 'text-red-500'
                    : exportStatus === 'loading'
                      ? 'text-foreground/40 pointer-events-none'
                      : 'text-paars hover:text-roze'
              }`}
              title={exportStatus === 'done' && exportPath ? exportPath : exportError ?? ''}
            >
              {exportStatus === 'loading'
                ? 'Kopiëren...'
                : exportStatus === 'done'
                  ? `★ Gekopieerd naar ${exportPath?.split('/').pop()} ★`
                  : exportStatus === 'error'
                    ? `★ Mislukt: ${exportError ?? 'fout'}`
                    : '★ Kopieer naar projects ★'}
            </span>
          )}
        </div>
      )}
    </button>
  );
}
