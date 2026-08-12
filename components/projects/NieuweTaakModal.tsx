'use client';

import { useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import type { Project, DepartmentType, Task } from '@/lib/types';
import { DEPARTMENT_INFO } from '@/lib/types';
import PixelButton from '@/components/ui/PixelButton';

type TabId = 'quick' | 'chat';

const DEPARTMENT_OPTIONS: { value: DepartmentType; label: string }[] = [
  { value: 'design', label: 'Design' },
  { value: 'developer', label: 'Developers' },
  { value: 'qa', label: 'QA / Testers' },
  { value: 'devops', label: 'DevOps' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'support', label: 'Support' },
];

interface NieuweTaakModalProps {
  project: Project;
  onClose: () => void;
}

export default function NieuweTaakModal({ project, onClose }: NieuweTaakModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>('quick');
  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [department, setDepartment] = useState<DepartmentType>('developer');

  const projects = useGameStore((s) => s.projects);
  const setProjects = useGameStore((s) => s.setProjects);
  const authMode = useGameStore((s) => s.authMode);

  const handleQuickAdd = () => {
    if (!taskName.trim()) return;

    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      projectId: project.id,
      bobbetjeId: null,
      title: taskName.trim(),
      description: taskDescription.trim() || null,
      status: 'todo',
      sprint: null,
      storyPoints: null,
      priority: 0,
      userStory: null,
    };

    const updatedProjects = projects.map((p) =>
      p.id === project.id ? { ...p, tasks: [...p.tasks, newTask] } : p
    );
    setProjects(updatedProjects);

    // Reset form
    setTaskName('');
    setTaskDescription('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-lg mx-4 rounded-[8px] border-2 border-paars bg-wit">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-paars/20">
          <h2 className="font-[family-name:var(--font-title)] text-xs text-paars">
            ★ Nieuwe Taak ★
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-[8px] border-2 border-foreground/20 bg-wit text-foreground/50 flex items-center justify-center hover:bg-rood/10 hover:border-rood/30 hover:text-rood cursor-pointer font-[family-name:var(--font-game)] text-lg"
          >
            ✕
          </button>
        </div>

        {/* Project context */}
        <div className="px-4 py-2 border-b border-paars/10">
          <span className="font-[family-name:var(--font-game)] text-base text-foreground/50">
            Project: <span className="text-paars">{project.name}</span>
          </span>
        </div>

        {/* Tabs */}
        <div className="flex border-b-2 border-paars/20">
          <button
            type="button"
            onClick={() => setActiveTab('quick')}
            className={`flex-1 px-4 py-2 font-[family-name:var(--font-game)] text-lg cursor-pointer transition-colors
              ${activeTab === 'quick' ? 'text-paars border-b-2 border-paars bg-paars/5' : 'text-foreground/50 hover:text-foreground/70'}
            `}
          >
            Snel Toevoegen
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex-1 px-4 py-2 font-[family-name:var(--font-game)] text-lg cursor-pointer transition-colors
              ${activeTab === 'chat' ? 'text-paars border-b-2 border-paars bg-paars/5' : 'text-foreground/50 hover:text-foreground/70'}
            `}
          >
            Chat met Bobbette
          </button>
        </div>

        {/* Tab content */}
        <div className="p-4">
          {activeTab === 'quick' && (
            <div className="space-y-4">
              {/* Task name */}
              <div className="space-y-1">
                <label className="font-[family-name:var(--font-game)] text-base text-foreground/60">
                  Taak naam *
                </label>
                <input
                  type="text"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="Bijv. Homepage header ontwerpen"
                  className="w-full rounded-[8px] border-2 border-paars/30 bg-wit px-3 py-2 font-[family-name:var(--font-game)] text-lg text-foreground placeholder:text-foreground/30 focus:border-paars focus:outline-none"
                />
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="font-[family-name:var(--font-game)] text-base text-foreground/60">
                  Beschrijving
                </label>
                <textarea
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Optioneel: beschrijf de taak in meer detail..."
                  rows={3}
                  className="w-full rounded-[8px] border-2 border-paars/30 bg-wit px-3 py-2 font-[family-name:var(--font-game)] text-lg text-foreground placeholder:text-foreground/30 focus:border-paars focus:outline-none resize-none"
                />
              </div>

              {/* Department */}
              <div className="space-y-1">
                <label className="font-[family-name:var(--font-game)] text-base text-foreground/60">
                  Afdeling
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as DepartmentType)}
                  className="w-full rounded-[8px] border-2 border-paars/30 bg-wit px-3 py-2 font-[family-name:var(--font-game)] text-lg text-foreground focus:border-paars focus:outline-none cursor-pointer"
                >
                  {DEPARTMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {DEPARTMENT_INFO[opt.value].emoji} {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Submit */}
              <div className="flex justify-end">
                <PixelButton
                  variant="primary"
                  size="sm"
                  disabled={!taskName.trim()}
                  onClick={handleQuickAdd}
                >
                  ★ Toevoegen ★
                </PixelButton>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <span className="font-[family-name:var(--font-game)] text-3xl text-foreground/30">
                💬
              </span>
              <p className="font-[family-name:var(--font-game)] text-lg text-foreground/40 text-center">
                Chat met Bobbette komt binnenkort...
              </p>
              <p className="font-[family-name:var(--font-game)] text-base text-foreground/30 text-center">
                Gebruik voor nu &quot;Snel Toevoegen&quot; of start een nieuw project via Bobbette.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
