'use client';

import { useState, useCallback } from 'react';
import TaskCard from '@/components/kanban/TaskCard';
import type { Task, TaskStatus, Bobbetje } from '@/lib/types';

interface KanbanBoardProps {
  tasks: Task[];
  bobbetjes: Bobbetje[];
  onTaskMove?: (taskId: string, newStatus: TaskStatus) => void;
}

const COLUMNS: { status: TaskStatus; label: string; color: string }[] = [
  { status: 'backlog', label: 'Backlog', color: '#9CA3AF' },
  { status: 'todo', label: 'Te Doen', color: '#60A5FA' },
  { status: 'in_progress', label: 'Bezig', color: '#FB923C' },
  { status: 'review', label: 'Review', color: '#7C3AED' },
  { status: 'done', label: 'Klaar', color: '#34D399' },
];

const STATUS_ORDER: TaskStatus[] = ['backlog', 'todo', 'in_progress', 'review', 'done'];

export default function KanbanBoard({
  tasks,
  bobbetjes,
  onTaskMove,
}: KanbanBoardProps) {
  const getBobbetje = useCallback(
    (id: string | null) => (id ? bobbetjes.find((b) => b.id === id) ?? null : null),
    [bobbetjes],
  );

  const moveTask = useCallback(
    (taskId: string, direction: -1 | 1) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task) return;
      const idx = STATUS_ORDER.indexOf(task.status);
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= STATUS_ORDER.length) return;
      onTaskMove?.(taskId, STATUS_ORDER[newIdx]);
    },
    [tasks, onTaskMove],
  );

  return (
    <div className="flex gap-3 h-full overflow-x-auto p-4">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.status);
        const colIdx = STATUS_ORDER.indexOf(col.status);

        return (
          <div
            key={col.status}
            className="flex flex-col min-w-[240px] flex-1 rounded-[8px] border-2 bg-foreground/[0.02] overflow-hidden"
            style={{ borderColor: `${col.color}60` }}
          >
            {/* Column header */}
            <div
              className="flex items-center justify-between px-3 py-2"
              style={{ backgroundColor: `${col.color}15` }}
            >
              <span className="font-[family-name:var(--font-game)] text-xl text-foreground">
                {col.label}
              </span>
              <span
                className="font-[family-name:var(--font-title)] text-[8px] px-2 py-0.5 rounded-[4px] text-white"
                style={{ backgroundColor: col.color }}
              >
                {columnTasks.length}
              </span>
            </div>

            {/* Tasks */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {columnTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  assignee={getBobbetje(task.bobbetjeId)}
                  canMoveLeft={colIdx > 0}
                  canMoveRight={colIdx < STATUS_ORDER.length - 1}
                  onMoveLeft={() => moveTask(task.id, -1)}
                  onMoveRight={() => moveTask(task.id, 1)}
                />
              ))}
              {columnTasks.length === 0 && (
                <div className="text-center py-8 font-[family-name:var(--font-game)] text-lg text-foreground/30">
                  Geen taken
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
