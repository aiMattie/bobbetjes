import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseGitHubUrl, createRepo } from '@/lib/github';

describe('parseGitHubUrl', () => {
  // Valid HTTPS URLs
  it('parses a standard HTTPS URL', () => {
    const result = parseGitHubUrl('https://github.com/owner/repo');
    expect(result).toEqual({ owner: 'owner', repo: 'repo' });
  });

  it('parses a HTTPS URL with .git suffix', () => {
    const result = parseGitHubUrl('https://github.com/owner/repo.git');
    expect(result).toEqual({ owner: 'owner', repo: 'repo' });
  });

  it('parses a HTTPS URL with trailing slash', () => {
    const result = parseGitHubUrl('https://github.com/owner/repo/');
    expect(result).toEqual({ owner: 'owner', repo: 'repo' });
  });

  it('parses a HTTPS URL with both trailing slash and .git suffix', () => {
    const result = parseGitHubUrl('https://github.com/owner/my-project.git/');
    expect(result).toEqual({ owner: 'owner', repo: 'my-project' });
  });

  // SSH URLs
  it('parses a SSH URL', () => {
    const result = parseGitHubUrl('git@github.com:owner/repo');
    expect(result).toEqual({ owner: 'owner', repo: 'repo' });
  });

  it('parses a SSH URL with .git suffix', () => {
    const result = parseGitHubUrl('git@github.com:owner/repo.git');
    expect(result).toEqual({ owner: 'owner', repo: 'repo' });
  });

  // Plain owner/repo
  it('parses a plain owner/repo string', () => {
    const result = parseGitHubUrl('myorg/myrepo');
    expect(result).toEqual({ owner: 'myorg', repo: 'myrepo' });
  });

  it('parses a plain owner/repo with hyphens and underscores', () => {
    const result = parseGitHubUrl('my-org/my_repo');
    expect(result).toEqual({ owner: 'my-org', repo: 'my_repo' });
  });

  // Repos with dots in name
  it('parses a repo name with dots', () => {
    const result = parseGitHubUrl('https://github.com/owner/bobbetjes.nl');
    expect(result).toEqual({ owner: 'owner', repo: 'bobbetjes.nl' });
  });

  // Invalid URLs
  it('returns null for an empty string', () => {
    expect(parseGitHubUrl('')).toBeNull();
  });

  it('returns null for a non-GitHub URL', () => {
    expect(parseGitHubUrl('https://gitlab.com/owner/repo')).toBeNull();
  });

  it('returns null for a URL with no repo segment', () => {
    expect(parseGitHubUrl('https://github.com/owner')).toBeNull();
  });

  it('returns null for a random string without slash', () => {
    expect(parseGitHubUrl('notaurl')).toBeNull();
  });

  it('returns null for a string with spaces', () => {
    expect(parseGitHubUrl('owner / repo')).toBeNull();
  });

  it('returns null for a deeply nested GitHub path', () => {
    // More than owner/repo — should not match plain pattern
    expect(parseGitHubUrl('https://github.com/owner/repo/tree/main')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// createRepo
// ---------------------------------------------------------------------------

describe('createRepo', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('calls the user repos endpoint when no org is provided', async () => {
    const mockData = {
      owner: { login: 'testuser' },
      name: 'my-new-repo',
      html_url: 'https://github.com/testuser/my-new-repo',
      default_branch: 'main',
    };

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockData,
    }));

    const result = await createRepo('my-new-repo', 'token123');

    expect(fetch).toHaveBeenCalledWith(
      'https://api.github.com/user/repos',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer token123',
          'X-GitHub-Api-Version': '2022-11-28',
        }),
        body: JSON.stringify({ name: 'my-new-repo', auto_init: true, private: true }),
      }),
    );

    expect(result).toEqual({
      owner: 'testuser',
      repo: 'my-new-repo',
      url: 'https://github.com/testuser/my-new-repo',
      defaultBranch: 'main',
    });
  });

  it('calls the org repos endpoint when org is provided', async () => {
    const mockData = {
      owner: { login: 'my-org' },
      name: 'org-repo',
      html_url: 'https://github.com/my-org/org-repo',
      default_branch: 'main',
    };

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockData,
    }));

    await createRepo('org-repo', 'token123', 'my-org');

    expect(fetch).toHaveBeenCalledWith(
      'https://api.github.com/orgs/my-org/repos',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('throws an error when the GitHub API responds with a non-ok status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      text: async () => 'Repository already exists',
    }));

    await expect(createRepo('duplicate-repo', 'token123')).rejects.toThrow(
      'GitHub API error 422: Repository already exists',
    );
  });
});
