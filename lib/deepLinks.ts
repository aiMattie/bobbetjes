import type { DepartmentType } from '@/lib/types';
import type { GameView } from '@/stores/types';

export type DeepLinkTarget =
  | { type: 'project'; projectId: string }
  | { type: 'project-view'; projectId: string; view: GameView }
  | { type: 'department'; projectId: string; department: DepartmentType };

export function getBaseUrl(): string {
  return (
    process.env.APP_BASE_URL ||
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    'http://localhost:3000'
  );
}

export function buildDeepLink(target: DeepLinkTarget): string {
  const base = getBaseUrl();
  switch (target.type) {
    case 'project':
      return `${base}/kantoor/p/${target.projectId}`;
    case 'project-view':
      return `${base}/kantoor/p/${target.projectId}/${target.view}`;
    case 'department':
      return `${base}/kantoor/p/${target.projectId}/d/${target.department}`;
  }
}

export function buildSlackLink(target: DeepLinkTarget, label: string): string {
  return `<${buildDeepLink(target)}|${label}>`;
}

const VALID_VIEWS = new Set<string>(['kantoor', 'kanban', 'finance', 'dashboard', 'instellingen', 'chat', 'resultaat']);

export interface ResolvedDeepLink {
  type: 'project' | 'project-view' | 'department';
  projectId: string;
  view: GameView;
  department: DepartmentType | null;
}

export function resolveDeepLink(slug: string[]): ResolvedDeepLink | null {
  if (slug.length < 2 || slug[0] !== 'p') return null;
  const projectId = slug[1];

  if (slug.length === 2) {
    return { type: 'project', projectId, view: 'kantoor', department: null };
  }

  if (slug.length === 4 && slug[2] === 'd') {
    const dept = slug[3] as DepartmentType;
    return { type: 'department', projectId, view: 'kantoor', department: dept };
  }

  if (slug.length === 3 && VALID_VIEWS.has(slug[2])) {
    return { type: 'project-view', projectId, view: slug[2] as GameView, department: null };
  }

  return null;
}
