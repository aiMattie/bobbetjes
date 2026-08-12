import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getCacheKey, getCachePath, readCache, writeCache, cleanupCache } from '@/lib/repoIndexCache';
import type { CodebaseIndex } from '@/lib/repoIndexTypes';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

const TEST_CACHE_DIR = path.join(os.tmpdir(), 'bobbetjes-test-cache-' + Date.now());

describe('getCacheKey', () => {
  it('builds key from owner, repo, branch, sha', () => {
    expect(getCacheKey('acme', 'demo-repo', 'main', 'abc123'))
      .toBe('acme_demo-repo_main_abc123');
  });
});

describe('getCachePath', () => {
  it('returns path under cache dir', () => {
    const result = getCachePath('acme_demo-repo_main_abc123', TEST_CACHE_DIR);
    expect(result).toBe(path.join(TEST_CACHE_DIR, 'acme_demo-repo_main_abc123.json'));
  });
});

describe('readCache / writeCache', () => {
  const mockIndex: CodebaseIndex = {
    meta: {
      owner: 'test', repo: 'repo', branch: 'main', commitSha: 'abc123',
      indexedAt: '2026-04-06T00:00:00Z', enrichmentStatus: 'complete',
    },
    files: {}, directories: {}, graph: { edges: [] },
  };

  beforeEach(async () => { await fs.mkdir(TEST_CACHE_DIR, { recursive: true }); });
  afterEach(async () => { await fs.rm(TEST_CACHE_DIR, { recursive: true, force: true }); });

  it('returns null for cache miss', async () => {
    const result = await readCache('nonexistent_key', TEST_CACHE_DIR);
    expect(result).toBeNull();
  });

  it('writes and reads back an index', async () => {
    await writeCache('test_key', mockIndex, TEST_CACHE_DIR);
    const result = await readCache('test_key', TEST_CACHE_DIR);
    expect(result).toEqual(mockIndex);
  });

  it('overwrites existing cache', async () => {
    await writeCache('test_key', mockIndex, TEST_CACHE_DIR);
    const updated = { ...mockIndex, meta: { ...mockIndex.meta, enrichmentStatus: 'static' as const } };
    await writeCache('test_key', updated, TEST_CACHE_DIR);
    const result = await readCache('test_key', TEST_CACHE_DIR);
    expect(result?.meta.enrichmentStatus).toBe('static');
  });
});

describe('cleanupCache', () => {
  beforeEach(async () => { await fs.mkdir(TEST_CACHE_DIR, { recursive: true }); });
  afterEach(async () => { await fs.rm(TEST_CACHE_DIR, { recursive: true, force: true }); });

  it('removes files older than maxAge', async () => {
    const filePath = path.join(TEST_CACHE_DIR, 'old_key.json');
    await fs.writeFile(filePath, '{}');
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    await fs.utimes(filePath, tenDaysAgo, tenDaysAgo);
    await cleanupCache(TEST_CACHE_DIR, 7);
    const exists = await fs.access(filePath).then(() => true).catch(() => false);
    expect(exists).toBe(false);
  });

  it('keeps recent files', async () => {
    const filePath = path.join(TEST_CACHE_DIR, 'recent_key.json');
    await fs.writeFile(filePath, '{}');
    await cleanupCache(TEST_CACHE_DIR, 7);
    const exists = await fs.access(filePath).then(() => true).catch(() => false);
    expect(exists).toBe(true);
  });
});
