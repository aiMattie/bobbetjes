'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import PixelButton from '@/components/ui/PixelButton';
import {
  saveApiKey,
  getApiKey,
  removeApiKey,
  getAllModelAssignments,
  setModelAssignment,
  getAllConfiguredProviders,
} from '@/lib/llmKeys';
import type { LLMProvider } from '@/lib/types';
import type { ModelRole, ModelAssignment } from '@/lib/types';
import { PROVIDER_MODELS, DEFAULT_MODELS } from '@/lib/types';

interface ApiKeySetupProps {
  onClose: () => void;
}

interface ProviderConfig {
  id: LLMProvider;
  name: string;
  color: string;
  icon: string;
  keyUrl: string;
  keyUrlLabel: string;
  placeholder: string;
  isUrl?: boolean; // For Ollama
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: 'claude',
    name: 'Claude',
    color: '#7C3AED',
    icon: '\u2728',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyUrlLabel: 'console.anthropic.com',
    placeholder: 'sk-ant-...',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    color: '#10A37F',
    icon: '\u2605',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyUrlLabel: 'platform.openai.com',
    placeholder: 'sk-...',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    color: '#4285F4',
    icon: '\u2666',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyUrlLabel: 'aistudio.google.com',
    placeholder: 'AIza...',
  },
  {
    id: 'grok',
    name: 'Grok',
    color: '#1DA1F2',
    icon: '\u26A1',
    keyUrl: 'https://console.x.ai',
    keyUrlLabel: 'console.x.ai',
    placeholder: 'xai-...',
  },
  {
    id: 'ollama',
    name: 'Ollama',
    color: '#F97316',
    icon: '\u2699',
    keyUrl: 'https://ollama.ai',
    keyUrlLabel: 'ollama.ai',
    placeholder: 'http://localhost:11434',
    isUrl: true,
  },
];

const ROLE_INFO: { id: ModelRole; label: string; description: string; tip: string }[] = [
  {
    id: 'chat',
    label: 'Chat',
    description: 'Bobbetje gesprekken',
    tip: 'Snel & goedkoop model werkt prima. Tip: GPT-4o-mini, Gemini Flash, of Haiku.',
  },
  {
    id: 'planning',
    label: 'Planning',
    description: 'PRD & projectplannen',
    tip: 'Slim model voor goede analyses. Tip: Claude Sonnet, GPT-4o, of Gemini Pro.',
  },
  {
    id: 'coding',
    label: 'Coding',
    description: 'HTML/CSS generatie',
    tip: 'Sterkste coder beschikbaar. Tip: Claude Sonnet/Opus, GPT-4.1, of Gemini Pro.',
  },
];

/**
 * Reads the stored keys. Returns empty state during SSR, where there is no
 * localStorage — the component re-renders with the real values on the client.
 */
function readStoredKeys(): {
  keys: Record<string, string>;
  configured: Record<string, boolean>;
} {
  const keys: Record<string, string> = {};
  const configured: Record<string, boolean> = {};
  if (typeof window === 'undefined') return { keys, configured };

  for (const p of PROVIDERS) {
    const existing = getApiKey(p.id);
    if (existing) {
      configured[p.id] = true;
      keys[p.id] = existing;
    }
  }
  return { keys, configured };
}

export default function ApiKeySetup({ onClose }: ApiKeySetupProps) {
  // Read straight into the initial state instead of writing it from an effect,
  // which would render an empty form first and then immediately re-render.
  const [keys, setKeys] = useState<Record<string, string>>(() => readStoredKeys().keys);
  const [configured, setConfigured] = useState<Record<string, boolean>>(
    () => readStoredKeys().configured,
  );
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [assignments, setAssignments] = useState<Partial<Record<ModelRole, ModelAssignment>>>(
    () => (typeof window === 'undefined' ? {} : getAllModelAssignments()),
  );
  const [ollamaModels, setOllamaModels] = useState<Record<ModelRole, string>>({
    chat: '',
    planning: '',
    coding: '',
  });

  const handleSave = (provider: LLMProvider) => {
    const key = (keys[provider] ?? '').trim();
    if (!key) return;
    saveApiKey(provider, key);
    setConfigured((prev) => ({ ...prev, [provider]: true }));
    setKeys((prev) => ({ ...prev, [provider]: key }));
    setSavedMsg(provider);
    setTimeout(() => setSavedMsg(null), 2000);
  };

  const handleRemove = (provider: LLMProvider) => {
    removeApiKey(provider);
    setConfigured((prev) => ({ ...prev, [provider]: false }));
    setKeys((prev) => {
      const next = { ...prev };
      delete next[provider];
      return next;
    });
    // Clear any role assignments using this provider
    const updated = { ...assignments };
    for (const role of ROLE_INFO) {
      if (updated[role.id]?.provider === provider) {
        delete updated[role.id];
      }
    }
    setAssignments(updated);
  };

  const handleRoleChange = (role: ModelRole, provider: LLMProvider, model: string) => {
    const assignment: ModelAssignment = { provider, model };
    setModelAssignment(role, assignment);
    setAssignments((prev) => ({ ...prev, [role]: assignment }));
  };

  const configuredProviders = getAllConfiguredProviders();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-donker/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-2xl mx-4 rounded-[8px] border-2 border-paars/30 bg-wit overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-paars/30">
          <h2 className="font-[family-name:var(--font-title)] text-xs text-paars">
            AI Instellingen
          </h2>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-[8px] border-2 border-foreground/20 bg-wit text-foreground/60 flex items-center justify-center hover:bg-rood/10 hover:border-rood/30 hover:text-rood cursor-pointer font-[family-name:var(--font-game)] text-xl"
          >
            x
          </button>
        </div>

        {/* ─── Section 1: API Keys ─────────────────────────────────── */}
        <div className="px-6 pt-5 pb-2">
          <h3 className="font-[family-name:var(--font-title)] text-[9px] text-foreground/80 mb-1">
            API Keys
          </h3>
          <p className="font-[family-name:var(--font-game)] text-lg text-foreground/50 mb-4">
            Je keys worden alleen in je browser opgeslagen.
          </p>
        </div>

        <div className="px-6 space-y-3 pb-5">
          {PROVIDERS.map((provider) => (
            <div
              key={provider.id}
              className="rounded-[8px] border-2 p-3 space-y-2"
              style={{ borderColor: configured[provider.id] ? `${provider.color}60` : `${provider.color}20` }}
            >
              {/* Provider header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{provider.icon}</span>
                  <span
                    className="font-[family-name:var(--font-game)] text-xl font-bold"
                    style={{ color: provider.color }}
                  >
                    {provider.name}
                  </span>
                  {configured[provider.id] && (
                    <span className="font-[family-name:var(--font-game)] text-lg text-groen">
                      &#10003;
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={provider.keyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-[family-name:var(--font-game)] text-lg text-paars/60 hover:text-paars underline"
                  >
                    {provider.keyUrlLabel}
                  </a>
                  {configured[provider.id] && (
                    <button
                      onClick={() => handleRemove(provider.id)}
                      className="font-[family-name:var(--font-game)] text-lg text-rood/40 hover:text-rood cursor-pointer ml-1"
                    >
                      x
                    </button>
                  )}
                </div>
              </div>

              {/* Key input */}
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <input
                    type={showKey[provider.id] ? 'text' : 'password'}
                    value={keys[provider.id] ?? ''}
                    onChange={(e) =>
                      setKeys((prev) => ({ ...prev, [provider.id]: e.target.value }))
                    }
                    placeholder={provider.placeholder}
                    autoComplete="off"
                    data-1p-ignore
                    data-lpignore="true"
                    data-form-type="other"
                    className="w-full px-3 py-1.5 pr-10 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-mono)] text-sm text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowKey((prev) => ({
                        ...prev,
                        [provider.id]: !prev[provider.id],
                      }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 font-[family-name:var(--font-game)] text-sm text-foreground/40 hover:text-foreground/70 cursor-pointer"
                  >
                    {showKey[provider.id] ? '\u25CF' : '\u25CB'}
                  </button>
                </div>
                <PixelButton
                  size="sm"
                  variant="primary"
                  onClick={() => handleSave(provider.id)}
                  disabled={!(keys[provider.id] ?? '').trim()}
                >
                  Opslaan
                </PixelButton>
              </div>

              {savedMsg === provider.id && (
                <p className="font-[family-name:var(--font-game)] text-lg text-groen">
                  &#10003; Opgeslagen!
                </p>
              )}
            </div>
          ))}
        </div>

        {/* ─── Section 2: Model Assignments ────────────────────────── */}
        <div className="border-t-2 border-paars/20">
          <div className="px-6 pt-5 pb-2">
            <h3 className="font-[family-name:var(--font-title)] text-[9px] text-foreground/80 mb-1">
              Model per Taak
            </h3>
            <p className="font-[family-name:var(--font-game)] text-lg text-foreground/50 mb-4">
              Kies welke AI en welk model elk type taak uitvoert.
            </p>
          </div>

          <div className="px-6 space-y-4 pb-6">
            {ROLE_INFO.map((role) => {
              const current = assignments[role.id];
              const selectedProvider = current?.provider ?? '';
              const selectedModel = current?.model ?? '';

              // Models available for selected provider
              const providerObj = PROVIDERS.find((p) => p.id === selectedProvider);
              const models = selectedProvider
                ? PROVIDER_MODELS[selectedProvider as LLMProvider] ?? []
                : [];
              const isOllama = selectedProvider === 'ollama';

              return (
                <div
                  key={role.id}
                  className="rounded-[8px] border-2 border-foreground/15 p-4"
                >
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="font-[family-name:var(--font-game)] text-xl font-bold text-foreground/80">
                      {role.label}
                    </span>
                    <span className="font-[family-name:var(--font-game)] text-lg text-foreground/40">
                      {role.description}
                    </span>
                  </div>
                  <p className="font-[family-name:var(--font-game)] text-lg text-paars/50 mb-3">
                    {role.tip}
                  </p>

                  <div className="flex gap-3">
                    {/* Provider select */}
                    <select
                      value={selectedProvider}
                      onChange={(e) => {
                        const p = e.target.value as LLMProvider;
                        const defaultModel = DEFAULT_MODELS[p] ?? '';
                        handleRoleChange(role.id, p, defaultModel);
                      }}
                      className="flex-1 px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-xl text-foreground outline-none focus:border-paars/50 cursor-pointer"
                    >
                      <option value="">-- Standaard --</option>
                      {configuredProviders.map((pid) => {
                        const prov = PROVIDERS.find((p) => p.id === pid);
                        return (
                          <option key={pid} value={pid}>
                            {prov?.icon} {prov?.name ?? pid}
                          </option>
                        );
                      })}
                    </select>

                    {/* Model select or input */}
                    {selectedProvider && (
                      isOllama ? (
                        <input
                          type="text"
                          value={ollamaModels[role.id] || selectedModel}
                          onChange={(e) => {
                            const val = e.target.value;
                            setOllamaModels((prev) => ({ ...prev, [role.id]: val }));
                            if (val.trim()) {
                              handleRoleChange(role.id, 'ollama', val.trim());
                            }
                          }}
                          placeholder="llama3, codellama, ..."
                          className="flex-1 px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-mono)] text-sm text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
                        />
                      ) : (
                        <select
                          value={selectedModel}
                          onChange={(e) =>
                            handleRoleChange(role.id, selectedProvider as LLMProvider, e.target.value)
                          }
                          className="flex-1 px-3 py-1.5 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-mono)] text-sm text-foreground outline-none focus:border-paars/50 cursor-pointer"
                        >
                          {models.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      )
                    )}
                  </div>

                  {/* Current indicator */}
                  {selectedProvider && providerObj && (
                    <p className="mt-2 font-[family-name:var(--font-game)] text-lg text-foreground/40">
                      {providerObj.icon} {providerObj.name} &middot; {selectedModel || '...'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t-2 border-foreground/10 flex justify-end">
          <PixelButton variant="secondary" onClick={onClose}>
            Sluiten
          </PixelButton>
        </div>
      </motion.div>
    </motion.div>
  );
}
