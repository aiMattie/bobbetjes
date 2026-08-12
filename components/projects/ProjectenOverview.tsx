'use client';

import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import type { Project, ProjectStatus, Task } from '@/lib/types';
import PixelButton from '@/components/ui/PixelButton';
import ProjectCard from '@/components/projects/ProjectCard';
import NieuweTaakModal from '@/components/projects/NieuweTaakModal';

const INACTIVE_STATUSES: ProjectStatus[] = ['completed', 'cancelled'];

export default function ProjectenOverview() {
  const projects = useGameStore((s) => s.projects);
  const setProjects = useGameStore((s) => s.setProjects);
  const authMode = useGameStore((s) => s.authMode);
  const setActiveProjectId = useGameStore((s) => s.setActiveProjectId);
  const setShowSalesChat = useGameStore((s) => s.setShowSalesChat);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [showTaakModal, setShowTaakModal] = useState(false);
  const [showAfgerond, setShowAfgerond] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [recoveredIds, setRecoveredIds] = useState<Set<string>>(new Set());

  const sortByName = (a: Project, b: Project) =>
    a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' });
  const activeProjects = projects
    .filter((p) => !INACTIVE_STATUSES.includes(p.status))
    .sort(sortByName);
  const inactiveProjects = projects
    .filter((p) => INACTIVE_STATUSES.includes(p.status))
    .sort(sortByName);

  const handleOpenProject = (projectId: string) => {
    setActiveProjectId(projectId);
  };

  const handleNieuwProject = () => {
    setShowSalesChat(true);
  };

  const handleScanProjecten = async () => {
    setScanning(true);
    setScanResult(null);
    try {
      const token = localStorage.getItem('bobbetjes_token');
      const res = await fetch('/api/projects/scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ existingNames: projects.map((p) => p.name) }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setScanResult(data.error || 'Scannen mislukt');
        return;
      }

      const data = await res.json();
      const scanned: { name: string; description: string; folderPath: string }[] = data.projects;

      if (scanned.length === 0) {
        setScanResult('Geen nieuwe projecten gevonden');
        return;
      }

      // Create project entries for each scanned folder
      const newProjects: Project[] = scanned.map((p) => ({
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        companyId: 'guest-company',
        name: p.name,
        description: p.description,
        status: 'intake' as const,
        currentSprint: 0,
        totalSprints: null,
        budgetAllocated: null,
        budgetSpent: 0,
        clientRating: null,
        bugsTotal: 0,
        bugsResolved: 0,
        tasks: [],
        sourceType: 'github' as const,
        clonePath: p.folderPath,
      }));

      setProjects([...projects, ...newProjects]);

      // Persist to DB (logged-in only) — triggers Slack channel creation
      if (token) {
        for (const p of scanned) {
          fetch('/api/projects', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              name: p.name,
              description: p.description,
              sourceType: 'github',
              clonePath: p.folderPath,
            }),
          }).catch((err) => console.warn('[scan] DB persist failed:', err));
        }
      }

      setScanResult(`${scanned.length} projecten gevonden`);
    } catch {
      setScanResult('Scannen mislukt');
    } finally {
      setScanning(false);
    }
  };

  const handleRecoverWorkspaces = async () => {
    setRecovering(true);
    setScanResult(null);
    try {
      const token = localStorage.getItem('bobbetjes_token');
      const res = await fetch('/api/orchestrate/workspaces', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        setScanResult('Herstel mislukt');
        return;
      }
      const data = (await res.json()) as {
        workspaces: Array<{
          projectId: string;
          name: string;
          description: string;
          phase: string | null;
          totalTasks: number;
          completedTasks: number;
          hasOutput: boolean;
        }>;
      };

      if (data.workspaces.length === 0) {
        setScanResult('Geen workspaces gevonden');
        return;
      }

      // Build a fresh card from each workspace. If a project with the same ID
      // already exists in the store, overwrite it so stale names (like
      // "Nieuw Project") get refreshed from the plan.json.
      const buildCard = (w: (typeof data.workspaces)[number]): Project => ({
        id: w.projectId,
        companyId: 'guest-company',
        name: w.name,
        description: w.description,
        status: (w.phase === 'completed' ? 'completed' : 'in_progress') as ProjectStatus,
        currentSprint: 1,
        totalSprints: null,
        budgetAllocated: null,
        budgetSpent: 0,
        clientRating: null,
        bugsTotal: 0,
        bugsResolved: 0,
        tasks: [],
        sourceType: 'intake' as const,
      });

      const existing = new Map(projects.map((p) => [p.id, p]));
      const recovered: Project[] = [];
      const updated: Project[] = [];
      for (const w of data.workspaces) {
        const card = buildCard(w);
        if (existing.has(w.projectId)) updated.push(card);
        else recovered.push(card);
      }

      if (recovered.length === 0 && updated.length === 0) {
        setScanResult('Geen wijzigingen');
        return;
      }

      // Replace matching projects by id; prepend brand-new recovered ones.
      const merged = projects.map((p) => {
        const fresh = updated.find((u) => u.id === p.id);
        return fresh ?? p;
      });
      setProjects([...recovered, ...merged]);
      const allTouched = [...recovered, ...updated];
      const ids = new Set(allTouched.map((p) => p.id));
      setRecoveredIds(ids);
      if (allTouched.some((p) => INACTIVE_STATUSES.includes(p.status))) {
        setShowAfgerond(true);
      }
      const parts: string[] = [];
      if (recovered.length) parts.push(`Hersteld: ${recovered.map((p) => `"${p.name}"`).join(', ')}`);
      if (updated.length) parts.push(`Bijgewerkt: ${updated.map((p) => `"${p.name}"`).join(', ')}`);
      setScanResult(parts.join(' · '));
    } catch {
      setScanResult('Herstel mislukt');
    } finally {
      setRecovering(false);
    }
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId) ?? null;


  return (
    <div className="h-full overflow-y-auto bg-wit">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="font-[family-name:var(--font-title)] text-lg text-paars">
            ★ Projecten ★
          </h1>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <PixelButton variant="primary" onClick={handleNieuwProject}>
            ★ Nieuw Project ★
          </PixelButton>
          <PixelButton
            variant="secondary"
            disabled={!selectedProjectId}
            onClick={() => setShowTaakModal(true)}
          >
            ★ Nieuwe Taak ★
          </PixelButton>
          <PixelButton
            variant="secondary"
            disabled={scanning}
            onClick={handleScanProjecten}
          >
            {scanning ? 'Scannen...' : '★ Scan Projecten ★'}
          </PixelButton>
          <PixelButton
            variant="secondary"
            disabled={recovering}
            onClick={handleRecoverWorkspaces}
          >
            {recovering ? 'Herstellen...' : '★ Herstel Workspaces ★'}
          </PixelButton>
        </div>

        {/* Scan result message */}
        {scanResult && (
          <div className="text-center">
            <span className="font-[family-name:var(--font-game)] text-lg text-paars">
              {scanResult}
            </span>
          </div>
        )}

        {/* Active projects grid */}
        {activeProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeProjects.map((project) => (
              <div
                key={project.id}
                className={recoveredIds.has(project.id)
                  ? 'ring-4 ring-roze rounded-lg animate-pulse relative'
                  : 'relative'}
              >
                {recoveredIds.has(project.id) && (
                  <span className="absolute -top-2 -right-2 z-10 bg-roze text-white px-2 py-0.5 rounded-full font-[family-name:var(--font-game)] text-xs shadow">
                    ★ HERSTELD ★
                  </span>
                )}
                <ProjectCard
                  project={project}
                  isSelected={project.id === selectedProjectId}
                  onSelect={() => setSelectedProjectId(
                    project.id === selectedProjectId ? null : project.id
                  )}
                  onOpen={() => handleOpenProject(project.id)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <span className="font-[family-name:var(--font-game)] text-3xl text-foreground/30">
              ★
            </span>
            <p className="font-[family-name:var(--font-game)] text-xl text-foreground/40 text-center">
              Nog geen projecten. Start een gesprek met Bobbette om je eerste project te beginnen!
            </p>
          </div>
        )}

        {/* Inactive projects (collapsible) */}
        {inactiveProjects.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowAfgerond(!showAfgerond)}
              className="flex items-center gap-2 cursor-pointer font-[family-name:var(--font-game)] text-lg text-foreground/50 hover:text-foreground/70 transition-colors"
            >
              <span className="text-base">{showAfgerond ? '▼' : '▶'}</span>
              Afgeronde Projecten ({inactiveProjects.length})
            </button>
            {showAfgerond && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                {inactiveProjects.map((project) => (
                  <div
                    key={project.id}
                    className={recoveredIds.has(project.id)
                      ? 'ring-4 ring-roze rounded-lg animate-pulse relative'
                      : 'relative'}
                  >
                    {recoveredIds.has(project.id) && (
                      <span className="absolute -top-2 -right-2 z-10 bg-roze text-white px-2 py-0.5 rounded-full font-[family-name:var(--font-game)] text-xs shadow">
                        ★ HERSTELD ★
                      </span>
                    )}
                    <ProjectCard
                      project={project}
                      isSelected={project.id === selectedProjectId}
                      onSelect={() => setSelectedProjectId(
                        project.id === selectedProjectId ? null : project.id
                      )}
                      onOpen={() => handleOpenProject(project.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nieuwe Taak modal */}
      {showTaakModal && selectedProject && (
        <NieuweTaakModal
          project={selectedProject}
          onClose={() => setShowTaakModal(false)}
        />
      )}
    </div>
  );
}
