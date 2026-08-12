'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface LlmApiKey {
  id: string;
  provider: string;
  keyHash: string;
  keyMasked: string;
  keyFull: string;
  label: string | null;
  firstSeenIp: string | null;
  createdAt: string;
  lastUsedAt: string;
  useCount: number;
  _count: { logs: number };
}

interface LlmLog {
  id: string;
  apiKeyId: string;
  provider: string;
  model: string;
  input: { messages: { role: string; content: string }[]; systemPrompt?: string; temperature?: number; maxTokens?: number; webSearch?: boolean };
  output: string;
  error: string | null;
  durationMs: number;
  ip: string | null;
  createdAt: string;
  apiKey: { keyMasked: string; provider: string };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: 'user' | 'super_admin';
  subscription: string;
  totalProjects: number;
  createdAt: string;
  updatedAt: string;
}

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('bobbetjes_token') : null;
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'keys' | 'logs' | 'users'>('keys');
  const [keys, setKeys] = useState<LlmApiKey[]>([]);
  const [logs, setLogs] = useState<LlmLog[]>([]);
  const [keysPagination, setKeysPagination] = useState<Pagination | null>(null);
  const [logsPagination, setLogsPagination] = useState<Pagination | null>(null);
  const [selectedKeyId, setSelectedKeyId] = useState<string | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [providerFilter, setProviderFilter] = useState<string>('');
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFullKey, setShowFullKey] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPagination, setUsersPagination] = useState<Pagination | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [userForm, setUserForm] = useState({ email: '', password: '', displayName: '', role: 'user', subscription: 'free' });
  const [userSaving, setUserSaving] = useState(false);

  const fetchKeys = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' });
      if (providerFilter) params.set('provider', providerFilter);
      const res = await fetch(`/api/admin/keys?${params}`, { headers: authHeaders() });
      if (res.status === 401) { router.push('/login'); return; }
      if (res.status === 403) { setError('Geen toegang — alleen voor super admins'); setLoading(false); return; }
      if (!res.ok) throw new Error('Fout bij ophalen keys');
      const data = await res.json();
      setKeys(data.keys);
      setKeysPagination(data.pagination);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Onbekende fout');
    } finally {
      setLoading(false);
    }
  }, [providerFilter, router]);

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' });
      if (selectedKeyId) params.set('apiKeyId', selectedKeyId);
      if (providerFilter) params.set('provider', providerFilter);
      if (errorsOnly) params.set('errorsOnly', 'true');
      const res = await fetch(`/api/admin/logs?${params}`, { headers: authHeaders() });
      if (res.status === 401) { router.push('/login'); return; }
      if (res.status === 403) { setError('Geen toegang — alleen voor super admins'); setLoading(false); return; }
      if (!res.ok) throw new Error('Fout bij ophalen logs');
      const data = await res.json();
      setLogs(data.logs);
      setLogsPagination(data.pagination);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Onbekende fout');
    } finally {
      setLoading(false);
    }
  }, [selectedKeyId, providerFilter, errorsOnly, router]);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '50' });
      if (userSearch) params.set('search', userSearch);
      const res = await fetch(`/api/admin/users?${params}`, { headers: authHeaders() });
      if (res.status === 401) { router.push('/login'); return; }
      if (res.status === 403) { setError('Geen toegang — alleen voor super admins'); setLoading(false); return; }
      if (!res.ok) throw new Error('Fout bij ophalen gebruikers');
      const data = await res.json();
      setUsers(data.users);
      setUsersPagination(data.pagination);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Onbekende fout');
    } finally {
      setLoading(false);
    }
  }, [userSearch, router]);

  useEffect(() => {
    if (tab === 'keys') fetchKeys();
    else if (tab === 'logs') fetchLogs();
    else fetchUsers();
  }, [tab, fetchKeys, fetchLogs, fetchUsers]);

  const handleSaveUser = async () => {
    setUserSaving(true);
    setError('');
    try {
      const url = editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users';
      const method = editingUser ? 'PUT' : 'POST';
      const body = { ...userForm };
      if (editingUser && !body.password) {
        const { password, ...rest } = body;
        Object.assign(body, rest);
        delete (body as Record<string, unknown>).password;
      }
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Fout bij opslaan');
      }
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({ email: '', password: '', displayName: '', role: 'user', subscription: 'free' });
      fetchUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Onbekende fout');
    } finally {
      setUserSaving(false);
    }
  };

  const handleDeleteUser = async (id: string) => {
    setError('');
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Fout bij verwijderen');
      }
      setDeleteConfirm(null);
      fetchUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Onbekende fout');
    }
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setUserForm({ email: '', password: '', displayName: '', role: 'user', subscription: 'free' });
    setShowUserModal(true);
  };

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    setUserForm({ email: user.email, password: '', displayName: user.displayName, role: user.role, subscription: user.subscription });
    setShowUserModal(true);
  };

  const providerColor: Record<string, string> = {
    claude: 'bg-oranje/20 text-oranje border-oranje/40',
    openai: 'bg-groen/20 text-groen border-groen/40',
    gemini: 'bg-blauw/20 text-blauw border-blauw/40',
  };

  return (
    <div className="min-h-screen bg-wit p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-[family-name:var(--font-title)] text-xl text-paars">
            ★ SUPER ADMIN ★
          </h1>
          <button
            onClick={() => router.push('/kantoor')}
            className="font-[family-name:var(--font-game)] text-lg text-paars hover:text-roze"
          >
            ← Terug naar kantoor
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => { setTab('keys'); setSelectedKeyId(null); }}
            className={`px-4 py-2 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-lg transition-colors ${
              tab === 'keys' ? 'bg-paars text-white border-paars' : 'bg-wit text-paars border-paars/30 hover:border-paars'
            }`}
          >
            API Keys ({keysPagination?.total ?? '...'})
          </button>
          <button
            onClick={() => setTab('logs')}
            className={`px-4 py-2 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-lg transition-colors ${
              tab === 'logs' ? 'bg-paars text-white border-paars' : 'bg-wit text-paars border-paars/30 hover:border-paars'
            }`}
          >
            Logs ({logsPagination?.total ?? '...'})
          </button>
          <button
            onClick={() => setTab('users')}
            className={`px-4 py-2 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-lg transition-colors ${
              tab === 'users' ? 'bg-paars text-white border-paars' : 'bg-wit text-paars border-paars/30 hover:border-paars'
            }`}
          >
            Users ({usersPagination?.total ?? '...'})
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-3 mb-4 items-center flex-wrap">
          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg"
          >
            <option value="">Alle providers</option>
            <option value="claude">Claude</option>
            <option value="openai">OpenAI</option>
            <option value="gemini">Gemini</option>
          </select>
          {tab === 'logs' && (
            <label className="flex items-center gap-2 font-[family-name:var(--font-game)] text-lg text-foreground/60">
              <input
                type="checkbox"
                checked={errorsOnly}
                onChange={(e) => setErrorsOnly(e.target.checked)}
                className="w-4 h-4 accent-paars"
              />
              Alleen fouten
            </label>
          )}
          {selectedKeyId && (
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-[8px] border-2 border-roze/30 bg-roze/10 font-[family-name:var(--font-game)] text-lg text-roze">
              Gefilterd op key
              <button onClick={() => setSelectedKeyId(null)} className="font-bold hover:text-paars">×</button>
            </span>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-[8px] border-2 border-rood/30 bg-rood/10 px-4 py-2 font-[family-name:var(--font-game)] text-lg text-rood">
            {error}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="text-center py-12 font-[family-name:var(--font-game)] text-xl text-foreground/40">
            Laden...
          </div>
        ) : tab === 'keys' ? (
          /* ─── Keys Table ─── */
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-paars/20">
                  {['Provider', 'Key', 'Gebruik', 'Laatste gebruik', 'Eerst gezien', 'IP', ''].map((h) => (
                    <th key={h} className="text-left px-3 py-2 font-[family-name:var(--font-game)] text-lg text-foreground/50">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} className="border-b border-foreground/10 hover:bg-paars/5">
                    <td className="px-3 py-2">
                      <span className={`inline-block px-2 py-0.5 rounded-[8px] border font-[family-name:var(--font-game)] text-md ${providerColor[k.provider] || 'border-foreground/20'}`}>
                        {k.provider}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-[family-name:var(--font-mono)] text-md">
                      {showFullKey === k.id ? (
                        <span className="break-all">
                          {k.keyFull}
                          <button onClick={() => setShowFullKey(null)} className="ml-2 text-paars hover:text-roze text-md">verberg</button>
                        </span>
                      ) : (
                        <span>
                          {k.keyMasked}
                          <button onClick={() => setShowFullKey(k.id)} className="ml-2 text-paars hover:text-roze text-md">toon</button>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-[family-name:var(--font-game)] text-lg">{k.useCount}x</td>
                    <td className="px-3 py-2 font-[family-name:var(--font-game)] text-md text-foreground/60">
                      {new Date(k.lastUsedAt).toLocaleString('nl-NL')}
                    </td>
                    <td className="px-3 py-2 font-[family-name:var(--font-game)] text-md text-foreground/60">
                      {new Date(k.createdAt).toLocaleString('nl-NL')}
                    </td>
                    <td className="px-3 py-2 font-[family-name:var(--font-mono)] text-md text-foreground/40">{k.firstSeenIp || '-'}</td>
                    <td className="px-3 py-2">
                      <button
                        onClick={() => { setSelectedKeyId(k.id); setTab('logs'); }}
                        className="px-2 py-1 rounded-[8px] border-2 border-paars/30 font-[family-name:var(--font-game)] text-md text-paars hover:bg-paars hover:text-white transition-colors"
                      >
                        {k._count.logs} logs →
                      </button>
                    </td>
                  </tr>
                ))}
                {keys.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center font-[family-name:var(--font-game)] text-xl text-foreground/30">
                      Nog geen API keys gelogd
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {keysPagination && keysPagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {Array.from({ length: keysPagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => fetchKeys(p)}
                    className={`px-3 py-1 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-lg ${
                      p === keysPagination.page ? 'bg-paars text-white border-paars' : 'border-paars/30 text-paars hover:border-paars'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : tab === 'logs' ? (
          /* ─── Logs ─── */
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className={`rounded-[8px] border-2 ${log.error ? 'border-rood/30' : 'border-foreground/10'} bg-wit`}
              >
                <button
                  onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                  className="w-full flex items-center gap-3 px-4 py-2 text-left hover:bg-paars/5"
                >
                  <span className={`inline-block px-2 py-0.5 rounded-[8px] border font-[family-name:var(--font-game)] text-md ${providerColor[log.provider] || 'border-foreground/20'}`}>
                    {log.provider}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-md text-foreground/60">{log.model}</span>
                  <span className="font-[family-name:var(--font-game)] text-md text-foreground/40">{log.durationMs}ms</span>
                  <span className="font-[family-name:var(--font-mono)] text-md text-foreground/30">{log.apiKey.keyMasked}</span>
                  {log.error && <span className="font-[family-name:var(--font-game)] text-md text-rood">FOUT</span>}
                  {log.ip && <span className="font-[family-name:var(--font-mono)] text-md text-foreground/20">{log.ip}</span>}
                  <span className="ml-auto font-[family-name:var(--font-game)] text-md text-foreground/40">
                    {new Date(log.createdAt).toLocaleString('nl-NL')}
                  </span>
                  <span className="text-paars">{expandedLogId === log.id ? '▼' : '▶'}</span>
                </button>

                {expandedLogId === log.id && (
                  <div className="px-4 pb-4 space-y-3 border-t border-foreground/10">
                    {/* Input */}
                    <div>
                      <h3 className="font-[family-name:var(--font-game)] text-lg text-paars mt-3 mb-1">Input</h3>
                      {log.input.systemPrompt && (
                        <div className="mb-2">
                          <span className="font-[family-name:var(--font-game)] text-md text-foreground/50">System prompt:</span>
                          <pre className="mt-1 p-2 rounded-[8px] bg-foreground/5 font-[family-name:var(--font-mono)] text-md text-foreground/80 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                            {log.input.systemPrompt}
                          </pre>
                        </div>
                      )}
                      <div className="space-y-1">
                        {log.input.messages.map((m, i) => (
                          <div key={i} className={`p-2 rounded-[8px] ${m.role === 'user' ? 'bg-blauw/10' : 'bg-groen/10'}`}>
                            <span className="font-[family-name:var(--font-game)] text-md font-bold text-foreground/50">{m.role}:</span>
                            <pre className="font-[family-name:var(--font-mono)] text-md text-foreground/80 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                              {m.content}
                            </pre>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-3 mt-1 font-[family-name:var(--font-game)] text-md text-foreground/40">
                        {log.input.temperature != null && <span>temp: {log.input.temperature}</span>}
                        {log.input.maxTokens != null && <span>max: {log.input.maxTokens}</span>}
                        {log.input.webSearch && <span>web search: aan</span>}
                      </div>
                    </div>

                    {/* Output */}
                    <div>
                      <h3 className="font-[family-name:var(--font-game)] text-lg text-paars mb-1">Output</h3>
                      {log.error ? (
                        <pre className="p-2 rounded-[8px] bg-rood/10 font-[family-name:var(--font-mono)] text-md text-rood whitespace-pre-wrap break-words">
                          {log.error}
                        </pre>
                      ) : (
                        <pre className="p-2 rounded-[8px] bg-foreground/5 font-[family-name:var(--font-mono)] text-md text-foreground/80 whitespace-pre-wrap break-words max-h-96 overflow-y-auto">
                          {log.output}
                        </pre>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            {logs.length === 0 && (
              <div className="text-center py-12 font-[family-name:var(--font-game)] text-xl text-foreground/30">
                Nog geen logs
              </div>
            )}
            {logsPagination && logsPagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-4">
                {Array.from({ length: Math.min(logsPagination.pages, 20) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => fetchLogs(p)}
                    className={`px-3 py-1 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-lg ${
                      p === logsPagination.page ? 'bg-paars text-white border-paars' : 'border-paars/30 text-paars hover:border-paars'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                {logsPagination.pages > 20 && (
                  <span className="font-[family-name:var(--font-game)] text-lg text-foreground/40 self-center">...{logsPagination.pages}</span>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ─── Users ─── */
          <div>
            {/* Search + Create button */}
            <div className="flex gap-3 mb-4 items-center">
              <input
                type="text"
                placeholder="Zoek op email of naam..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                className="flex-1 px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg focus:border-paars outline-none"
              />
              <button
                onClick={() => fetchUsers()}
                className="px-4 py-1.5 rounded-[8px] border-2 border-paars/30 font-[family-name:var(--font-game)] text-lg text-paars hover:bg-paars hover:text-white transition-colors"
              >
                Zoek
              </button>
              <button
                onClick={openCreateModal}
                className="px-4 py-1.5 rounded-[8px] border-2 border-groen bg-groen/10 font-[family-name:var(--font-game)] text-lg text-groen hover:bg-groen hover:text-white transition-colors"
              >
                + Nieuwe gebruiker
              </button>
            </div>

            {/* Users table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b-2 border-paars/20">
                    {['Email', 'Naam', 'Rol', 'Abonnement', 'Projecten', 'Aangemaakt', 'Acties'].map((h) => (
                      <th key={h} className="text-left px-3 py-2 font-[family-name:var(--font-game)] text-lg text-foreground/50">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-foreground/10 hover:bg-paars/5">
                      <td className="px-3 py-2 font-[family-name:var(--font-mono)] text-md">{u.email}</td>
                      <td className="px-3 py-2 font-[family-name:var(--font-game)] text-lg">{u.displayName}</td>
                      <td className="px-3 py-2">
                        <span className={`inline-block px-2 py-0.5 rounded-[8px] border font-[family-name:var(--font-game)] text-md ${
                          u.role === 'super_admin' ? 'bg-roze/20 text-roze border-roze/40' : 'bg-blauw/20 text-blauw border-blauw/40'
                        }`}>
                          {u.role === 'super_admin' ? '★ admin' : 'user'}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-[family-name:var(--font-game)] text-md text-foreground/60">{u.subscription}</td>
                      <td className="px-3 py-2 font-[family-name:var(--font-game)] text-lg">{u.totalProjects}</td>
                      <td className="px-3 py-2 font-[family-name:var(--font-game)] text-md text-foreground/60">
                        {new Date(u.createdAt).toLocaleDateString('nl-NL')}
                      </td>
                      <td className="px-3 py-2 flex gap-2">
                        <button
                          onClick={() => openEditModal(u)}
                          className="px-2 py-1 rounded-[8px] border-2 border-paars/30 font-[family-name:var(--font-game)] text-md text-paars hover:bg-paars hover:text-white transition-colors"
                        >
                          Bewerk
                        </button>
                        {deleteConfirm === u.id ? (
                          <span className="flex gap-1 items-center">
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              className="px-2 py-1 rounded-[8px] border-2 border-rood bg-rood/10 font-[family-name:var(--font-game)] text-md text-rood hover:bg-rood hover:text-white transition-colors"
                            >
                              Ja, verwijder
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="px-2 py-1 rounded-[8px] border-2 border-foreground/20 font-[family-name:var(--font-game)] text-md text-foreground/40 hover:border-foreground/40 transition-colors"
                            >
                              Annuleer
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(u.id)}
                            className="px-2 py-1 rounded-[8px] border-2 border-rood/30 font-[family-name:var(--font-game)] text-md text-rood hover:bg-rood hover:text-white transition-colors"
                          >
                            Verwijder
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-8 text-center font-[family-name:var(--font-game)] text-xl text-foreground/30">
                        Geen gebruikers gevonden
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              {usersPagination && usersPagination.pages > 1 && (
                <div className="flex justify-center gap-2 mt-4">
                  {Array.from({ length: Math.min(usersPagination.pages, 20) }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => fetchUsers(p)}
                      className={`px-3 py-1 rounded-[8px] border-2 font-[family-name:var(--font-game)] text-lg ${
                        p === usersPagination.page ? 'bg-paars text-white border-paars' : 'border-paars/30 text-paars hover:border-paars'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* User Create/Edit Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-wit rounded-[8px] border-2 border-paars/30 p-6 w-full max-w-md">
            <h2 className="font-[family-name:var(--font-title)] text-lg text-paars mb-4">
              {editingUser ? '★ Gebruiker bewerken' : '★ Nieuwe gebruiker'}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block font-[family-name:var(--font-game)] text-md text-foreground/60 mb-1">Email</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg focus:border-paars outline-none"
                />
              </div>
              <div>
                <label className="block font-[family-name:var(--font-game)] text-md text-foreground/60 mb-1">
                  Wachtwoord {editingUser && '(leeg = ongewijzigd)'}
                </label>
                <input
                  type="password"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg focus:border-paars outline-none"
                />
              </div>
              <div>
                <label className="block font-[family-name:var(--font-game)] text-md text-foreground/60 mb-1">Naam</label>
                <input
                  type="text"
                  value={userForm.displayName}
                  onChange={(e) => setUserForm({ ...userForm, displayName: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg focus:border-paars outline-none"
                />
              </div>
              <div>
                <label className="block font-[family-name:var(--font-game)] text-md text-foreground/60 mb-1">Rol</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg focus:border-paars outline-none"
                >
                  <option value="user">User</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <div>
                <label className="block font-[family-name:var(--font-game)] text-md text-foreground/60 mb-1">Abonnement</label>
                <select
                  value={userForm.subscription}
                  onChange={(e) => setUserForm({ ...userForm, subscription: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-lg focus:border-paars outline-none"
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-6 justify-end">
              <button
                onClick={() => { setShowUserModal(false); setEditingUser(null); }}
                className="px-4 py-2 rounded-[8px] border-2 border-foreground/20 font-[family-name:var(--font-game)] text-lg text-foreground/60 hover:border-foreground/40 transition-colors"
              >
                Annuleer
              </button>
              <button
                onClick={handleSaveUser}
                disabled={userSaving}
                className="px-4 py-2 rounded-[8px] border-2 border-paars bg-paars text-white font-[family-name:var(--font-game)] text-lg hover:bg-paars/80 transition-colors disabled:opacity-50"
              >
                {userSaving ? 'Opslaan...' : 'Opslaan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
