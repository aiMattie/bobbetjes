import { test, expect } from '@playwright/test';

test.describe('Docs API', () => {
  test('POST /api/docs/sync creates a file and GET /api/docs/projects lists it', async ({ request }) => {
    // Sync a doc
    const syncRes = await request.post('/api/docs/sync', {
      data: {
        projectSlug: 'e2e-test-project-2026-03-26',
        department: 'intake',
        content: '# E2E Test Intake\n\nDit is een test.',
      },
    });
    expect(syncRes.ok()).toBeTruthy();
    const syncBody = await syncRes.json();
    expect(syncBody.ok).toBe(true);

    // List projects
    const listRes = await request.get('/api/docs/projects');
    expect(listRes.ok()).toBeTruthy();
    const listBody = await listRes.json();
    expect(listBody.projects.length).toBeGreaterThanOrEqual(1);

    const testProj = listBody.projects.find(
      (p: { slug: string }) => p.slug === 'e2e-test-project-2026-03-26',
    );
    expect(testProj).toBeTruthy();
    expect(testProj.departments).toContain('intake');

    // Read the project docs
    const readRes = await request.get('/api/docs/project/e2e-test-project-2026-03-26');
    expect(readRes.ok()).toBeTruthy();
    const readBody = await readRes.json();
    expect(readBody.documents.intake).toContain('E2E Test Intake');
    expect(readBody.promptContext).toContain('INTAKE-GESPREK:');
  });

  test('POST /api/docs/user-info writes user info', async ({ request }) => {
    const res = await request.post('/api/docs/user-info');
    expect(res.ok()).toBeTruthy();
  });
});
