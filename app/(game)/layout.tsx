'use client';

import QueryProvider from '@/components/providers/QueryProvider';
import GameLayout from '@/components/layout/GameLayout';
import type { ReactNode } from 'react';

export default function GameRootLayout({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <GameLayout>{children}</GameLayout>
    </QueryProvider>
  );
}
