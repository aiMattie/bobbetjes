import { describe, it, expect } from 'vitest';
import { detectChatActions, type ChatAction } from '@/lib/chatActions';

const PROJECT = { id: 'p1', name: 'demo-project' };

describe('detectChatActions', () => {
  it('detects project name mention', () => {
    const actions = detectChatActions('Je project demo-project is aangemaakt!', PROJECT);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: 'project', label: expect.stringContaining('project') }),
    );
  });

  it('detects department/bobbetje name mentions', () => {
    const actions = detectChatActions('Daan is begonnen aan de frontend', PROJECT);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: 'department', department: 'developer' }),
    );
  });

  it('detects kanban/task keywords', () => {
    const actions = detectChatActions('Bekijk de voortgang van de taken', PROJECT);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: 'project-view', view: 'kanban' }),
    );
  });

  it('detects result/preview keywords', () => {
    const actions = detectChatActions('Het resultaat staat klaar voor review', PROJECT);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: 'project-view', view: 'resultaat' }),
    );
  });

  it('detects dashboard keywords', () => {
    const actions = detectChatActions('Check de status op het dashboard', PROJECT);
    expect(actions).toContainEqual(
      expect.objectContaining({ type: 'project-view', view: 'dashboard' }),
    );
  });

  it('returns empty array for unrelated messages', () => {
    const actions = detectChatActions('Hallo, hoe gaat het?', PROJECT);
    expect(actions).toEqual([]);
  });

  it('deduplicates actions by type+view+department', () => {
    const actions = detectChatActions('Daan de developer is klaar met development', PROJECT);
    const deptActions = actions.filter((a) => a.type === 'department' && a.department === 'developer');
    expect(deptActions.length).toBe(1);
  });
});
