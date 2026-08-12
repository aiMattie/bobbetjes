'use client';

import { useRouter } from 'next/navigation';
import StarBadge from '@/components/ui/StarBadge';
import { useGameStore } from '@/stores/gameStore';
import { useServerProfiles } from '@/lib/llmKeys';

interface TopBarProps {
  companyName: string;
  reputation: number;
  buildingLevel: number;
  onReset?: () => void;
}

export default function TopBar({
  companyName,
  reputation,
  buildingLevel,
  onReset,
}: TopBarProps) {
  const router = useRouter();
  const authMode = useGameStore((s) => s.authMode);
  const setShowApiKeySetup = useGameStore((s) => s.setShowApiKeySetup);
  const activeProjectId = useGameStore((s) => s.activeProjectId);
  const clearActiveProject = useGameStore((s) => s.clearActiveProject);
  const setActiveView = useGameStore((s) => s.setActiveView);

  return (
    <header className="flex items-center justify-between px-4 py-2 bg-wit border-b-2 border-paars/30">
      <div className="flex items-center gap-2">
        {activeProjectId && (
          <button
            type="button"
            onClick={() => {
              clearActiveProject();
              setActiveView('kantoor');
            }}
            className="font-[family-name:var(--font-game)] text-lg text-paars hover:text-roze cursor-pointer transition-colors mr-2"
          >
            ← Projecten
          </button>
        )}
        <span className="font-[family-name:var(--font-title)] text-xs text-paars">
          ★
        </span>
        <h1 className="font-[family-name:var(--font-title)] text-xs text-paars">
          {companyName}
        </h1>
        <span className="font-[family-name:var(--font-title)] text-xs text-paars">
          ★
        </span>
      </div>

      <div className="flex items-center gap-6">
        {/* Reputation */}
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-game)] text-xl text-foreground/60">
            Reputatie:
          </span>
          <StarBadge rating={reputation} size="sm" />
        </div>

        {/* Building Level */}
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-game)] text-xl text-foreground/60">
            Gebouw:
          </span>
          <span className="font-[family-name:var(--font-game)] text-xl text-oranje">
            Lvl {buildingLevel}
          </span>
        </div>


        {/* Auth mode indicator (guest mode only) */}
        {authMode === 'guest' && (
          <div className="flex items-center gap-3">
            <span className="rounded-[8px] border-2 border-oranje/30 bg-oranje/10 px-2 py-0.5 font-[family-name:var(--font-game)] text-lg text-oranje">
              Gast
            </span>
            {process.env.NEXT_PUBLIC_GUEST_ONLY !== 'true' && (
              <button
                onClick={() => router.push('/login')}
                className="font-[family-name:var(--font-game)] text-lg text-paars hover:text-roze underline cursor-pointer"
              >
                Inloggen om op te slaan
              </button>
            )}
          </div>
        )}

        {/* API Key button (hidden when server profiles handle auth) */}
        {!useServerProfiles() && (
          <button
            onClick={() => setShowApiKeySetup(true)}
            className="w-8 h-8 rounded-[8px] border-2 border-foreground/20 bg-wit text-foreground/50 flex items-center justify-center hover:bg-paars/10 hover:border-paars/30 hover:text-paars cursor-pointer font-[family-name:var(--font-game)] text-xl"
            title="API Keys Instellen"
          >
            &#9881;
          </button>
        )}

        {/* Reset button */}
        {onReset && (
          <button
            onClick={onReset}
            className="w-8 h-8 rounded-[8px] border-2 border-foreground/20 bg-wit text-foreground/50 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-500 cursor-pointer font-[family-name:var(--font-game)] text-xl"
            title="Reset — wis chats en herstart"
          >
            &#8635;
          </button>
        )}
      </div>
    </header>
  );
}
