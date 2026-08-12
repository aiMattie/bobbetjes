'use client';

import StatBar from '@/components/ui/StatBar';
import type { Project, Bobbetje } from '@/lib/types';

interface ProjectProgressProps {
  project: Project;
  teamMembers?: Bobbetje[];
}

const statusLabels: Record<string, string> = {
  intake: 'Intake',
  planning: 'Planning',
  in_progress: 'In Uitvoering',
  review: 'Review',
  deploying: 'Deploying',
  delivered: 'Opgeleverd',
  support: 'Support',
  completed: 'Afgerond',
  cancelled: 'Geannuleerd',
};

const statusColors: Record<string, string> = {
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

export default function ProjectProgress({
  project,
  teamMembers = [],
}: ProjectProgressProps) {
  const totalTasks = project.tasks.length;
  const doneTasks = project.tasks.filter((t) => t.status === 'done').length;
  const completionPct = totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;
  const statusColor = statusColors[project.status] ?? '#9CA3AF';

  return (
    <div className="rounded-[8px] border-2 border-paars/30 bg-wit p-4 space-y-4">
      {/* Project name + status */}
      <div className="flex items-center justify-between">
        <h3 className="font-[family-name:var(--font-game)] text-2xl text-foreground">
          {project.name}
        </h3>
        <span
          className="font-[family-name:var(--font-title)] text-[8px] px-2 py-0.5 rounded-[4px] text-white"
          style={{ backgroundColor: statusColor }}
        >
          {statusLabels[project.status] ?? project.status}
        </span>
      </div>

      {/* Sprint progress */}
      {project.totalSprints && (
        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
            Sprint:
          </span>
          <span className="font-[family-name:var(--font-game)] text-xl text-paars">
            {project.currentSprint} / {project.totalSprints}
          </span>
        </div>
      )}

      {/* Task completion */}
      <StatBar
        value={doneTasks}
        max={Math.max(totalTasks, 1)}
        label={`Taken voltooid (${doneTasks}/${totalTasks})`}
        color="var(--bobbetjes-groen)"
      />

      {/* Description */}
      {project.description && (
        <p className="font-[family-name:var(--font-game)] text-lg text-foreground/60 line-clamp-2">
          {project.description}
        </p>
      )}

      {/* Team members */}
      {teamMembers.length > 0 && (
        <div className="space-y-1">
          <span className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
            Team:
          </span>
          <div className="flex flex-wrap gap-1">
            {teamMembers.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-1 px-2 py-0.5 rounded-[6px] border border-paars/20 bg-paars/5"
              >
                <span className="text-sm">{'\u{1F464}'}</span>
                <span className="font-[family-name:var(--font-game)] text-base text-foreground/80">
                  {b.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bug tracker */}
      {project.bugsTotal > 0 && (
        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
            Bugs:
          </span>
          <span className="font-[family-name:var(--font-game)] text-lg text-groen">
            {project.bugsResolved}
          </span>
          <span className="font-[family-name:var(--font-game)] text-lg text-foreground/40">
            /
          </span>
          <span className="font-[family-name:var(--font-game)] text-lg text-rood">
            {project.bugsTotal}
          </span>
          <span className="font-[family-name:var(--font-game)] text-base text-foreground/40">
            opgelost
          </span>
        </div>
      )}
    </div>
  );
}
