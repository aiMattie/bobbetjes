'use client';

interface GameLayoutProps {
  children: React.ReactNode;
}

export default function GameLayout({ children }: GameLayoutProps) {
  return (
    <div className="w-full h-screen bg-wit overflow-hidden">
      {children}
    </div>
  );
}
