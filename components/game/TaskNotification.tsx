'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { DepartmentType } from '@/lib/types';
import { DEPARTMENT_INFO } from '@/lib/types';
import type { OrchestratorTask } from '@/lib/orchestrator';

interface TaskNotificationProps {
  departmentType: DepartmentType;
  tasks: OrchestratorTask[];
  /** Delay in ms before auto-collapsing (0 = don't auto-collapse) */
  autoCollapseDelay?: number;
  onDismiss?: () => void;
}

const PRIORITY_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: 'Kritiek', color: '#EF4444' },
  2: { label: 'Belangrijk', color: '#F59E0B' },
  3: { label: 'Nice-to-have', color: '#10B981' },
};

export default function TaskNotification({
  departmentType,
  tasks,
  autoCollapseDelay = 4000,
  onDismiss,
}: TaskNotificationProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [hasAutoCollapsed, setHasAutoCollapsed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const deptInfo = DEPARTMENT_INFO[departmentType];
  const totalPoints = tasks.reduce((sum, t) => sum + t.storyPoints, 0);

  // Auto-collapse after delay
  useEffect(() => {
    if (autoCollapseDelay > 0 && !hasAutoCollapsed) {
      timerRef.current = setTimeout(() => {
        setIsExpanded(false);
        setHasAutoCollapsed(true);
      }, autoCollapseDelay);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [autoCollapseDelay, hasAutoCollapsed]);

  return (
    <motion.div
      layout
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className="relative"
    >
      <AnimatePresence mode="wait">
        {isExpanded ? (
          /* ── Expanded card ── */
          <motion.div
            key="expanded"
            layout
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            className="rounded-[8px] border-2 bg-wit overflow-hidden w-[320px] max-h-[400px] flex flex-col"
            style={{ borderColor: deptInfo.color }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer select-none"
              style={{ backgroundColor: deptInfo.color }}
              onClick={() => setIsExpanded(false)}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{deptInfo.emoji}</span>
                <span className="font-[family-name:var(--font-title)] text-[10px] text-white">
                  {deptInfo.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-[family-name:var(--font-game)] text-base text-white/80">
                  {tasks.length} taken | {totalPoints} SP
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(false);
                  }}
                  className="w-5 h-5 rounded-[4px] border border-white/40 bg-white/20 text-white text-xs flex items-center justify-center hover:bg-white/30 cursor-pointer"
                >
                  _
                </button>
              </div>
            </div>

            {/* Task list — scrollable */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5 max-h-[300px]">
              {tasks.map((task) => {
                const prio = PRIORITY_LABELS[task.priority] ?? PRIORITY_LABELS[3];
                return (
                  <div
                    key={task.id}
                    className="rounded-[6px] border-2 border-foreground/10 bg-foreground/[0.02] p-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-[family-name:var(--font-game)] text-base text-foreground font-medium leading-tight">
                        {task.title}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <span
                          className="font-[family-name:var(--font-game)] text-xs px-1.5 py-0.5 rounded-[4px] text-white"
                          style={{ backgroundColor: prio.color }}
                        >
                          {prio.label}
                        </span>
                        <span className="font-[family-name:var(--font-game)] text-xs text-foreground/50 bg-foreground/5 px-1.5 py-0.5 rounded-[4px]">
                          {task.storyPoints} SP
                        </span>
                      </div>
                    </div>
                    {task.description && (
                      <p className="font-[family-name:var(--font-game)] text-sm text-foreground/60 mt-1 leading-snug">
                        {task.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          /* ── Collapsed badge ── */
          <motion.div
            key="collapsed"
            layout
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="rounded-[8px] border-2 px-3 py-1.5 cursor-pointer select-none flex items-center gap-2 hover:scale-105 transition-transform"
            style={{
              borderColor: deptInfo.color,
              backgroundColor: `${deptInfo.color}15`,
            }}
            onClick={() => setIsExpanded(true)}
          >
            <span className="text-lg">{deptInfo.emoji}</span>
            <span
              className="font-[family-name:var(--font-game)] text-base font-bold"
              style={{ color: deptInfo.color }}
            >
              {tasks.length}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
