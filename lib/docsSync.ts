'use client';

/** Slugify a project name and append today's date (client-side version) */
export function slugifyProjectName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  const date = new Date().toISOString().slice(0, 10);
  return `${slug}-${date}`;
}

/** Sync a department's markdown output to the server */
export async function syncDepartmentDoc(
  projectSlug: string,
  department: string,
  content: string,
): Promise<void> {
  try {
    const token = localStorage.getItem('bobbetjes_token') ?? '';
    await fetch('/api/docs/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ projectSlug, department, content }),
    });
  } catch {
    // Sync failed — non-critical, don't block execution
    console.warn('Doc sync failed for', department);
  }
}

/** Sync user info (browser, IP) to the server */
export async function syncUserInfo(): Promise<void> {
  try {
    const token = localStorage.getItem('bobbetjes_token') ?? '';
    await fetch('/api/docs/user-info', {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    console.warn('User info sync failed');
  }
}

/** Fetch all project slugs for the current user */
export async function fetchProjectsList(): Promise<
  Array<{ slug: string; departments: string[] }>
> {
  try {
    const token = localStorage.getItem('bobbetjes_token') ?? '';
    const res = await fetch('/api/docs/projects', {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.projects ?? [];
  } catch {
    return [];
  }
}

/** Fetch all department docs for a project and return the prompt context */
export async function fetchProjectDocs(
  slug: string,
): Promise<{ documents: Record<string, string>; promptContext: string } | null> {
  try {
    const token = localStorage.getItem('bobbetjes_token') ?? '';
    const res = await fetch(`/api/docs/project/${encodeURIComponent(slug)}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
