import { describe, it, expect } from 'vitest';
import { resolveDeepLink } from '@/lib/deepLinks';

describe('resolveDeepLink', () => {
  it('resolves /p/{id} to project', () => {
    expect(resolveDeepLink(['p', 'abc123'])).toEqual({
      type: 'project',
      projectId: 'abc123',
      view: 'kantoor',
      department: null,
    });
  });

  it('resolves /p/{id}/kanban to project kanban view', () => {
    expect(resolveDeepLink(['p', 'abc123', 'kanban'])).toEqual({
      type: 'project-view',
      projectId: 'abc123',
      view: 'kanban',
      department: null,
    });
  });

  it('resolves /p/{id}/d/developer to department', () => {
    expect(resolveDeepLink(['p', 'abc123', 'd', 'developer'])).toEqual({
      type: 'department',
      projectId: 'abc123',
      view: 'kantoor',
      department: 'developer',
    });
  });

  it('returns null for invalid slugs', () => {
    expect(resolveDeepLink([])).toBeNull();
    expect(resolveDeepLink(['x'])).toBeNull();
    expect(resolveDeepLink(['p'])).toBeNull();
  });
});
