'use client';

import MoodIndicator from '@/components/ui/MoodIndicator';
import type { Task, Bobbetje, TaskStatus } from '@/lib/types';

interface TaskCardProps {
  task: Task;
  assignee?: Bobbetje | null;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
  canMoveLeft?: boolean;
  canMoveRight?: boolean;
}

const priorityConfig: Record<number, { label: string; color: string; borderColor: string }> = {
  1: { label: 'P1', color: '#F87171', borderColor: '#DC2626' },
  2: { label: 'P2', color: '#FB923C', borderColor: '#EA580C' },
  3: { label: 'P3', color: '#FBBF24', borderColor: '#D97706' },
  4: { label: 'P4', color: '#9CA3AF', borderColor: '#6B7280' },
};

export default function TaskCard({
  task,
  assignee,
  onMoveLeft,
  onMoveRight,
  canMoveLeft = false,
  canMoveRight = false,
}: TaskCardProps) {
  const priority = priorityConfig[task.priority] ?? priorityConfig[4];

  return (
    <div
      className="rounded-[8px] border-2 bg-wit p-3 space-y-2"
      style={{ borderColor: priority.borderColor }}
    >
      {/* Header: title + priority */}
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-[family-name:var(--font-game)] text-xl text-foreground leading-tight">
          {task.title}
        </h4>
        <span
          className="font-[family-name:var(--font-title)] text-[8px] px-1.5 py-0.5 rounded-[4px] text-white flex-shrink-0"
          style={{ backgroundColor: priority.color }}
        >
          {priority.label}
        </span>
      </div>

      {/* Description preview */}
      {task.description && (
        <p className="font-[family-name:var(--font-game)] text-base text-foreground/60 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Assignee */}
      {assignee && (
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-[6px] border border-foreground/20 bg-paars/10 flex items-center justify-center text-sm">
            {'\u{1F464}'}
          </div>
          <span className="font-[family-name:var(--font-game)] text-base text-foreground/80">
            {assignee.name}
          </span>
          <MoodIndicator mood={assignee.mood} size="sm" />
        </div>
      )}

      {/* Footer: story points + move buttons */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          {task.storyPoints !== null && (
            <span className="font-[family-name:var(--font-title)] text-[8px] px-2 py-0.5 rounded-[4px] border border-paars/30 bg-paars/10 text-paars">
              {task.storyPoints} SP
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {canMoveLeft && (
            <button
              onClick={onMoveLeft}
              className="w-6 h-6 rounded-[4px] border border-foreground/20 bg-foreground/5 text-foreground/60 hover:bg-foreground/10 text-sm flex items-center justify-center cursor-pointer"
            >
              ←
            </button>
          )}
          {canMoveRight && (
            <button
              onClick={onMoveRight}
              className="w-6 h-6 rounded-[4px] border border-foreground/20 bg-foreground/5 text-foreground/60 hover:bg-foreground/10 text-sm flex items-center justify-center cursor-pointer"
            >
              →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
