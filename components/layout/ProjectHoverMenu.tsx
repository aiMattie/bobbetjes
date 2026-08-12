'use client';

import { useGameStore } from '@/stores/gameStore';
import type { Project, ProjectStatus } from '@/lib/types';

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

const INACTIVE_STATUSES: ProjectStatus[] = ['completed', 'cancelled'];

function getProgress(project: Project): number {
  if (project.tasks.length === 0) return 0;
  const done = project.tasks.filter((t) => t.status === 'done').length;
  return Math.round((done / project.tasks.length) * 100);
}

export default function ProjectHoverMenu() {
  const projects = useGameStore((s) => s.projects);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const setActiveProjectId = useGameStore((s) => s.setActiveProjectId);

  if (projects.length === 0) return null;

  const byName = (a: Project, b: Project) =>
    a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' });
  const active = projects.filter((p) => !INACTIVE_STATUSES.includes(p.status)).sort(byName);
  const inactive = projects.filter((p) => INACTIVE_STATUSES.includes(p.status)).sort(byName);
  const sorted = [...active, ...inactive];

  return (
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 max-h-64 overflow-y-auto rounded-[8px] border-2 border-paars bg-wit shadow-lg z-50">
      <div className="p-2 border-b-2 border-paars/20">
        <span className="font-[family-name:var(--font-game)] text-sm text-paars font-bold">
          Projecten
        </span>
      </div>
      <ul className="py-1">
        {sorted.map((project) => {
          const isActive = project.id === activeProjectId;
          const isInactive = INACTIVE_STATUSES.includes(project.status);
          const progress = getProgress(project);

          return (
            <li key={project.id}>
              <button
                type="button"
                onClick={() => setActiveProjectId(project.id)}
                className={`
                  w-full text-left px-3 py-2 cursor-pointer
                  font-[family-name:var(--font-game)] text-sm
                  transition-colors duration-100
                  hover:bg-paars/10
                  ${isInactive ? 'opacity-50' : ''}
                  ${isActive ? 'bg-paars/5' : ''}
                `}
              >
                <div className="flex items-center gap-1.5">
                  {isActive && (
                    <span className="text-paars text-base leading-none">★</span>
                  )}
                  <span className={`truncate font-bold ${isActive ? 'text-paars' : 'text-foreground'}`}>
                    {project.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-foreground/60">
                    {STATUS_LABELS[project.status]}
                  </span>
                  <span className="text-xs text-foreground/40">·</span>
                  <span className="text-xs text-foreground/60">
                    {progress}% klaar
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
