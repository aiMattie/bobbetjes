'use client';

import Link from 'next/link';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PixelButton from '@/components/ui/PixelButton';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.token) {
          localStorage.setItem('bobbetjes_token', data.token);
          localStorage.setItem('bobbetjes_auth_mode', 'logged_in');
        }
        router.push('/kantoor');
      } else {
        const data = await res.json();
        setError(data.error ?? 'Inloggen mislukt');
      }
    } catch {
      setError('Er ging iets mis. Probeer het opnieuw.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-wit">
      <div className="w-full max-w-md px-6">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-title)] text-xl text-paars mb-2">
            ★ BOBBETJES ★
          </h1>
          <p className="font-[family-name:var(--font-game)] text-2xl text-foreground/60">
            Inloggen
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-[8px] border-2 border-paars/30 bg-wit p-6 space-y-4"
        >
          {error && (
            <div className="rounded-[8px] border-2 border-rood/30 bg-rood/10 px-4 py-2 font-[family-name:var(--font-game)] text-lg text-rood">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
              E-mailadres
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="directeur@bobbetjes.nl"
              className="w-full px-4 py-2 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-xl text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
            />
          </div>

          <div className="space-y-1">
            <label className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
              Wachtwoord
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full px-4 py-2 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-xl text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
            />
          </div>

          <PixelButton
            type="submit"
            variant="primary"
            size="lg"
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? 'Bezig...' : '★ Inloggen ★'}
          </PixelButton>

          {process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === 'true' && (
            <p className="text-center font-[family-name:var(--font-game)] text-lg text-foreground/60">
              Nog geen account?{' '}
              <a href="/register" className="text-paars hover:text-roze underline">
                Registreren
              </a>
            </p>
          )}

          {process.env.NEXT_PUBLIC_REQUIRE_LOGIN !== 'true' && (
            <p className="text-center font-[family-name:var(--font-game)] text-lg text-foreground/60">
              Of{' '}
              <Link href="/" className="text-paars hover:text-roze underline">
                speel als gast
              </Link>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
