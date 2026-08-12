'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useGameStore } from '@/stores/gameStore';
import { resolveDeepLink } from '@/lib/deepLinks';

export default function DeepLinkPage() {
  const params = useParams<{ slug: string[] }>();
  const router = useRouter();
  const setActiveProjectId = useGameStore((s) => s.setActiveProjectId);
  const setActiveView = useGameStore((s) => s.setActiveView);
  const setDeepLinkDepartment = useGameStore((s) => s.setDeepLinkDepartment);
  const projects = useGameStore((s) => s.projects);
  const setProjects = useGameStore((s) => s.setProjects);

  useEffect(() => {
    const slug = params.slug;
    if (!slug) {
      router.replace('/kantoor');
      return;
    }

    const resolved = resolveDeepLink(slug);
    if (!resolved) {
      router.replace('/kantoor');
      return;
    }

    // Check if the project is already in the store
    const exists = projects.some((p) => p.id === resolved.projectId);

    const apply = () => {
      setActiveProjectId(resolved.projectId);
      setActiveView(resolved.view);
      if (resolved.department) {
        setDeepLinkDepartment(resolved.department);
      }
      // Navigate to /kantoor — it will sync back to the correct URL via replaceState
      router.replace('/kantoor');
    };

    if (exists) {
      apply();
    } else {
      // Fetch project from API and add to store
      fetch(`/api/projects/${resolved.projectId}/public`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.project) {
            setProjects([...projects, data.project]);
          }
          apply();
        })
        .catch(() => {
          apply();
        });
    }
  }, [params.slug, router, setActiveProjectId, setActiveView, setDeepLinkDepartment, projects, setProjects]);

  return (
    <div className="flex items-center justify-center h-screen bg-wit">
      <span className="font-[family-name:var(--font-title)] text-xs text-paars animate-pulse">
        ★ Laden... ★
      </span>
    </div>
  );
}
