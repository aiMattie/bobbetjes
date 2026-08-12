import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { writeProjectDoc, readProjectDocs, listUserProjects, writeUserInfo, slugifyProjectName } from '../docsStorage';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

describe('docsStorage', () => {
  let testDir: string;

  beforeEach(async () => {
    testDir = path.join(os.tmpdir(), `bobbetjes-test-${Date.now()}`);
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('slugifyProjectName', () => {
    it('creates slug with date', () => {
      const slug = slugifyProjectName('Webshop Bakkerij Jan');
      expect(slug).toMatch(/^webshop-bakkerij-jan-\d{4}-\d{2}-\d{2}$/);
    });

    it('handles special characters', () => {
      const slug = slugifyProjectName('Café & Résumé!');
      expect(slug).toMatch(/^cafe-resume-\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('writeProjectDoc', () => {
    it('writes a department markdown file', async () => {
      await writeProjectDoc(testDir, 'user@example.com', 'my-project-2026-03-26', 'design', '# Design — Dina\n\nKleurenpalet gekozen.');
      const content = await fs.readFile(
        path.join(testDir, 'user@example.com', 'my-project-2026-03-26', 'design.md'),
        'utf-8',
      );
      expect(content).toBe('# Design — Dina\n\nKleurenpalet gekozen.');
    });

    it('creates directories if they do not exist', async () => {
      await writeProjectDoc(testDir, 'new@user.com', 'proj-2026-03-26', 'intake', '# Intake');
      const stat = await fs.stat(path.join(testDir, 'new@user.com', 'proj-2026-03-26'));
      expect(stat.isDirectory()).toBe(true);
    });

    it('overwrites existing file', async () => {
      await writeProjectDoc(testDir, 'u@e.com', 'p-2026-03-26', 'design', 'v1');
      await writeProjectDoc(testDir, 'u@e.com', 'p-2026-03-26', 'design', 'v2');
      const content = await fs.readFile(path.join(testDir, 'u@e.com', 'p-2026-03-26', 'design.md'), 'utf-8');
      expect(content).toBe('v2');
    });
  });

  describe('readProjectDocs', () => {
    it('reads all department files for a project', async () => {
      await writeProjectDoc(testDir, 'u@e.com', 'p-2026-03-26', 'intake', '# Intake');
      await writeProjectDoc(testDir, 'u@e.com', 'p-2026-03-26', 'design', '# Design');
      const docs = await readProjectDocs(testDir, 'u@e.com', 'p-2026-03-26');
      expect(docs.documents).toEqual({ intake: '# Intake', design: '# Design' });
      expect(docs.promptContext).toContain('INTAKE-GESPREK:');
      expect(docs.promptContext).toContain('# Intake');
      expect(docs.promptContext).toContain('PROJECTDOCUMENTATIE:');
      expect(docs.promptContext).toContain('# Design');
    });

    it('returns empty when project folder does not exist', async () => {
      const docs = await readProjectDocs(testDir, 'u@e.com', 'nonexistent');
      expect(docs.documents).toEqual({});
      expect(docs.promptContext).toBe('');
    });
  });

  describe('listUserProjects', () => {
    it('lists project folders with their departments', async () => {
      await writeProjectDoc(testDir, 'u@e.com', 'proj-a-2026-03-26', 'intake', '# I');
      await writeProjectDoc(testDir, 'u@e.com', 'proj-a-2026-03-26', 'design', '# D');
      await writeProjectDoc(testDir, 'u@e.com', 'proj-b-2026-03-27', 'intake', '# I');
      const projects = await listUserProjects(testDir, 'u@e.com');
      expect(projects).toHaveLength(2);
      const projA = projects.find((p) => p.slug === 'proj-a-2026-03-26');
      expect(projA?.departments).toEqual(expect.arrayContaining(['intake', 'design']));
    });

    it('returns empty array when user folder does not exist', async () => {
      const projects = await listUserProjects(testDir, 'nobody@e.com');
      expect(projects).toEqual([]);
    });
  });

  describe('writeUserInfo', () => {
    it('writes user-info.md', async () => {
      await writeUserInfo(testDir, 'u@e.com', {
        ip: '192.168.1.1',
        userAgent: 'Mozilla/5.0 Chrome/120',
        authMode: 'logged_in',
      });
      const content = await fs.readFile(path.join(testDir, 'u@e.com', 'user-info.md'), 'utf-8');
      expect(content).toContain('192.168.1.1');
      expect(content).toContain('Chrome/120');
      expect(content).toContain('logged_in');
    });
  });
});
