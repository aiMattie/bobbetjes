import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.stubEnv('APP_BASE_URL', 'https://bobbetjes.example.com');

import { buildDeepLink } from '@/lib/deepLinks';

describe('buildDeepLink', () => {
  it('builds a project link', () => {
    expect(buildDeepLink({ type: 'project', projectId: 'p1' }))
      .toBe('https://bobbetjes.example.com/kantoor/p/p1');
  });

  it('builds a project view link', () => {
    expect(buildDeepLink({ type: 'project-view', projectId: 'p1', view: 'kanban' }))
      .toBe('https://bobbetjes.example.com/kantoor/p/p1/kanban');
  });

  it('builds a department link', () => {
    expect(buildDeepLink({ type: 'department', projectId: 'p1', department: 'developer' }))
      .toBe('https://bobbetjes.example.com/kantoor/p/p1/d/developer');
  });

  it('falls back to localhost:3000 when no base URL is configured', async () => {
    vi.stubEnv('APP_BASE_URL', '');
    vi.stubEnv('NEXTAUTH_URL', '');
    vi.stubEnv('NEXT_PUBLIC_BASE_URL', '');
    vi.resetModules();
    const { getBaseUrl } = await import('@/lib/deepLinks');
    expect(getBaseUrl()).toBe('http://localhost:3000');
    vi.stubEnv('APP_BASE_URL', 'https://bobbetjes.example.com');
  });
});
