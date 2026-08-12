'use client';

import { useRef, useState } from 'react';
import PixelButton from '@/components/ui/PixelButton';
import ProjectHoverMenu from '@/components/layout/ProjectHoverMenu';
import { useGameStore } from '@/stores/gameStore';
import { useServerProfiles } from '@/lib/llmKeys';
import type { GameView } from '@/stores/types';

interface BottomBarProps {
  activeView: GameView;
  onViewChange: (view: GameView) => void;
}

const navItems: { view: GameView; icon: string; label: string }[] = [
  { view: 'kanban', icon: '\u{1F4CB}', label: 'Kanban' },
  { view: 'finance', icon: '\u{1F4B0}', label: 'Finance' },
  { view: 'kantoor', icon: '\u{1F3E2}', label: 'Kantoor' },
  { view: 'resultaat', icon: '\u{1F310}', label: 'Resultaat' },
  { view: 'dashboard', icon: '\u{1F4CA}', label: 'Dashboard' },
  { view: 'instellingen', icon: '\u2699\uFE0F', label: 'Instellingen' },
];

const HOVER_CLOSE_DELAY = 200;

export default function BottomBar({ activeView, onViewChange }: BottomBarProps) {
  const [showProjectMenu, setShowProjectMenu] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authMode = useGameStore((s) => s.authMode);
  const serverProfiles = useServerProfiles();

  const visibleItems = serverProfiles
    ? navItems.filter((item) => item.view !== 'instellingen')
    : navItems;

  const openMenu = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setShowProjectMenu(true);
  };

  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => {
      setShowProjectMenu(false);
    }, HOVER_CLOSE_DELAY);
  };

  return (
    <nav className="flex items-center justify-center gap-2 px-4 py-2 bg-wit border-t-2 border-paars/30">
      {visibleItems.map((item) => {
        if (item.view === 'kantoor' && authMode === 'logged_in') {
          return (
            <div
              key={item.view}
              className="relative"
              onMouseEnter={openMenu}
              onMouseLeave={scheduleClose}
            >
              {showProjectMenu && <ProjectHoverMenu />}
              <PixelButton
                variant={activeView === item.view ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onViewChange(item.view)}
                className="min-w-[100px]"
              >
                <span className="flex items-center gap-1.5 justify-center">
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
              </PixelButton>
            </div>
          );
        }

        return (
          <PixelButton
            key={item.view}
            variant={activeView === item.view ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => onViewChange(item.view)}
            className="min-w-[100px]"
          >
            <span className="flex items-center gap-1.5 justify-center">
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </span>
          </PixelButton>
        );
      })}
    </nav>
  );
}
