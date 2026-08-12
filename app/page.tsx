'use client';

import { useRouter } from 'next/navigation';
import PixelButton from '@/components/ui/PixelButton';
import { initGuestState, loadGameState, setAuthMode } from '@/lib/localGameState';

const requireLogin = process.env.NEXT_PUBLIC_REQUIRE_LOGIN === 'true';
const allowRegistration = process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === 'true';
// The static export ships without the auth routes, so the entry points to them
// are hidden rather than left to 404.
const guestOnly = process.env.NEXT_PUBLIC_GUEST_ONLY === 'true';

export default function Home() {
  const router = useRouter();

  const handlePlayAsGuest = () => {
    const existing = loadGameState();
    if (!existing) {
      initGuestState();
    } else {
      setAuthMode('guest');
    }
    router.push('/kantoor');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-wit">
      <main className="flex flex-col items-center gap-8 w-full max-w-md px-6">
        {/* Star decorations */}
        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-title)] text-lg text-geel">★</span>
          <span className="font-[family-name:var(--font-title)] text-sm text-roze">★</span>
          <span className="font-[family-name:var(--font-title)] text-lg text-paars">★</span>
        </div>

        {/* Title */}
        <h1 className="font-[family-name:var(--font-title)] text-2xl text-paars text-center">
          ★ BOBBETJES ★
        </h1>

        {/* Subtitle */}
        <p className="font-[family-name:var(--font-game)] text-3xl text-foreground text-center">
          H&eacute;t AI-softwarebedrijf in 8-bit stijl
        </p>

        {/* Star decorations */}
        <div className="flex items-center gap-2">
          <span className="font-[family-name:var(--font-title)] text-xs text-roze">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-geel">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-groen">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-blauw">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-paars">★</span>
        </div>

        {/* Description */}
        <div className="rounded-[8px] border-2 border-paars/20 bg-paars/5 p-4 text-center">
          <p className="font-[family-name:var(--font-game)] text-xl text-foreground/80">
            Laat jouw software bouwen door het slimste AI-team!
            Ontmoet de bobbetjes, bespreek je project en kijk mee
            terwijl ze echte code, designs en documenten opleveren.
          </p>
        </div>

        {/* Action buttons */}
        <div className="w-full space-y-3">
          {!requireLogin && (
            <PixelButton
              variant="primary"
              size="lg"
              onClick={handlePlayAsGuest}
              className="w-full"
            >
              ★ Bezoek het Kantoor ★
            </PixelButton>
          )}

          {!guestOnly && (
            <PixelButton
              variant={requireLogin ? 'primary' : 'secondary'}
              size={requireLogin ? 'lg' : 'md'}
              onClick={() => router.push('/login')}
              className="w-full"
            >
              {requireLogin ? '★ Inloggen ★' : 'Inloggen'}
            </PixelButton>
          )}

          {!guestOnly && requireLogin && allowRegistration && (
            <PixelButton
              variant="secondary"
              size="md"
              onClick={() => router.push('/register')}
              className="w-full"
            >
              Account Aanmaken
            </PixelButton>
          )}
        </div>

        {/* Extra info */}
        <p className="font-[family-name:var(--font-game)] text-lg text-foreground/50 text-center">
          {requireLogin
            ? 'Log in om het kantoor te bezoeken en je project te starten met de bobbetjes.'
            : 'Bezoek het kantoor en praat direct met Bobbette. Geen account nodig \u2014 alles draait in je browser.'}
        </p>

        {/* Bottom stars */}
        <div className="flex items-center gap-3">
          <span className="font-[family-name:var(--font-title)] text-xs text-paars">★</span>
          <span className="font-[family-name:var(--font-title)] text-sm text-roze">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-geel">★</span>
        </div>
      </main>
    </div>
  );
}
