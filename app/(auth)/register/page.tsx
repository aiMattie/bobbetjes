'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PixelButton from '@/components/ui/PixelButton';

export default function RegisterPage() {
  const router = useRouter();
  const allowRegistration = process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === 'true';

  useEffect(() => {
    if (!allowRegistration) {
      router.replace('/login');
    }
  }, [allowRegistration, router]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Wachtwoorden komen niet overeen');
      return;
    }

    if (password.length < 8) {
      setError('Wachtwoord moet minimaal 8 tekens zijn');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: name, email, password, companyName }),
      });

      if (res.ok) {
        // Auto-login after registration
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        if (loginRes.ok) {
          const loginData = await loginRes.json();
          if (loginData.token) {
            localStorage.setItem('token', loginData.token);
          }
        }
        router.push('/kantoor');
      } else {
        const data = await res.json();
        setError(data.error ?? 'Registratie mislukt');
      }
    } catch {
      setError('Er ging iets mis. Probeer het opnieuw.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-wit py-8">
      <div className="w-full max-w-md px-6">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-title)] text-xl text-paars mb-2">
            ★ BOBBETJES ★
          </h1>
          <p className="font-[family-name:var(--font-game)] text-2xl text-foreground/60">
            Nieuw Account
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
              Jouw naam
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Jan de Directeur"
              className="w-full px-4 py-2 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-xl text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
            />
          </div>

          <div className="space-y-1">
            <label className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
              Bedrijfsnaam
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
              placeholder="Mijn Bobbetjes BV"
              className="w-full px-4 py-2 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-xl text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
            />
          </div>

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
              minLength={8}
              placeholder="••••••••"
              className="w-full px-4 py-2 rounded-[8px] border-2 border-foreground/20 bg-wit font-[family-name:var(--font-game)] text-xl text-foreground placeholder:text-foreground/30 outline-none focus:border-paars/50"
            />
          </div>

          <div className="space-y-1">
            <label className="font-[family-name:var(--font-game)] text-lg text-foreground/60">
              Bevestig wachtwoord
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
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
            {isLoading ? 'Bezig...' : '★ Registreren ★'}
          </PixelButton>

          <p className="text-center font-[family-name:var(--font-game)] text-lg text-foreground/60">
            Al een account?{' '}
            <a href="/login" className="text-paars hover:text-roze underline">
              Inloggen
            </a>
          </p>
        </form>

        {/* Star decorations */}
        <div className="flex items-center justify-center gap-2 mt-6">
          <span className="font-[family-name:var(--font-title)] text-xs text-roze">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-geel">★</span>
          <span className="font-[family-name:var(--font-title)] text-xs text-groen">★</span>
        </div>
      </div>
    </div>
  );
}
