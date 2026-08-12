'use client';

import { useEffect, useRef, useCallback } from 'react';
import { GameManager } from '@/game/GameManager';
import type { GameState, DepartmentData, BobbetjeData } from '@/game/types';
import { GAME_EVENTS } from '@/game/types';

interface GameCanvasProps {
  /** Initial game state to seed the Phaser scene */
  gameState?: GameState;
  /** Callback when user clicks a department */
  onDepartmentClick?: (department: DepartmentData) => void;
  /** Callback when user clicks a bobbetje */
  onBobbetjeClick?: (bobbetje: BobbetjeData) => void;
  /** Callback when user clicks a nav button */
  onNavClick?: (key: string) => void;
  /** Additional CSS class on the container */
  className?: string;
}

const CONTAINER_ID = 'phaser-game-container';

/**
 * GameCanvas -- React wrapper that boots Phaser client-side only.
 *
 * Phaser is dynamically imported so it never runs during SSR.
 * The component creates a div mount point, initialises the Phaser
 * game, and bridges events between Phaser and React.
 */
export default function GameCanvas({
  gameState,
  onDepartmentClick,
  onBobbetjeClick,
  onNavClick,
  className,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const initRef = useRef(false);

  // Keep latest callbacks in refs to avoid re-initialising Phaser
  const deptClickRef = useRef(onDepartmentClick);
  deptClickRef.current = onDepartmentClick;
  const bobbetjeClickRef = useRef(onBobbetjeClick);
  bobbetjeClickRef.current = onBobbetjeClick;
  const navClickRef = useRef(onNavClick);
  navClickRef.current = onNavClick;

  const handleDeptClick = useCallback(
    (d: unknown) => deptClickRef.current?.(d as DepartmentData),
    [],
  );
  const handleBobbetjeClick = useCallback(
    (b: unknown) => bobbetjeClickRef.current?.(b as BobbetjeData),
    [],
  );
  const handleNavClick = useCallback(
    (k: unknown) => navClickRef.current?.(k as string),
    [],
  );

  // Boot Phaser once on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (initRef.current) return;
    initRef.current = true;

    let destroyed = false;

    async function boot() {
      const { createGameConfig } = await import('@/game/config');
      if (destroyed) return;

      const config = await createGameConfig(CONTAINER_ID);
      if (destroyed) return;

      const Phaser = await import('phaser');
      const game = new Phaser.Game(config);
      gameRef.current = game;

      if (gameState) {
        game.registry.set('gameState', gameState);
      }

      GameManager.init(game);

      // Subscribe to game events
      GameManager.on(GAME_EVENTS.DEPARTMENT_CLICKED, handleDeptClick);
      GameManager.on(GAME_EVENTS.BOBBETJE_CLICKED, handleBobbetjeClick);
      GameManager.on(GAME_EVENTS.NAV_CLICKED, handleNavClick);
    }

    boot();

    return () => {
      destroyed = true;
      GameManager.off(GAME_EVENTS.DEPARTMENT_CLICKED, handleDeptClick);
      GameManager.off(GAME_EVENTS.BOBBETJE_CLICKED, handleBobbetjeClick);
      GameManager.off(GAME_EVENTS.NAV_CLICKED, handleNavClick);
      GameManager.destroy();
      gameRef.current = null;
      initRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Push updated game state into Phaser whenever it changes
  useEffect(() => {
    if (gameState) {
      GameManager.updateGameState(gameState);
    }
  }, [gameState]);

  return (
    <div
      id={CONTAINER_ID}
      ref={containerRef}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#FFFCF5',
      }}
    />
  );
}
