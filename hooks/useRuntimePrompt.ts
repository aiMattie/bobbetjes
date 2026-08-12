'use client';

import { useState, useEffect } from 'react';

/**
 * Load a system prompt at runtime from the shared brain store via
 * /api/prompts/<key>, falling back to the bundled in-code default until the
 * fetch resolves (or forever if it fails). This keeps the visitor chat prompts
 * identical across instances without a
 * redeploy — edit the prompt once in brain and both pick it up.
 */
export function useRuntimePrompt(key: string, fallback: string): string {
  const [prompt, setPrompt] = useState(fallback);

  useEffect(() => {
    let active = true;
    fetch(`/api/prompts/${key}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { prompt?: string } | null) => {
        if (active && data?.prompt) setPrompt(data.prompt);
      })
      .catch(() => {
        /* keep fallback */
      });
    return () => {
      active = false;
    };
  }, [key]);

  return prompt;
}
