import type { GameState, DepartmentData, BobbetjeData, DepartmentStatus, MoodType } from './types';
import { GAME_EVENTS } from './types';

type GameEventCallback<T = unknown> = (data: T) => void;

/**
 * GameManager -- singleton bridge between React/Zustand and the Phaser game.
 *
 * React code calls methods on GameManager; GameManager forwards them to the
 * Phaser scene via the scene registry and custom events.
 *
 * Phaser emits events (clicks, etc.) which GameManager re-emits so React
 * components can subscribe.
 */
class GameManagerImpl {
  private game: Phaser.Game | null = null;
  private listeners = new Map<string, Set<GameEventCallback>>();
  private sceneReady = false;

  /**
   * Bind to a running Phaser.Game instance.
   * Called once from GameCanvas after the game is created.
   */
  public init(game: Phaser.Game): void {
    this.game = game;
    this.sceneReady = false;

    // Once the KantoorScene is ready, wire up event forwarding
    game.events.on('ready', () => {
      this.wireSceneEvents();
    });

    // Also try immediately in case scene is already running
    this.wireSceneEvents();
  }

  /**
   * Called by KantoorScene.create() to signal the scene is fully rendered.
   * This ensures event wiring happens even if the scene starts after init().
   */
  public notifySceneReady(): void {
    this.wireSceneEvents();
    this.sceneReady = true;
    this.emit(GAME_EVENTS.SCENE_READY, undefined);
  }

  private wireSceneEvents(): void {
    const scene = this.getKantoorScene();
    if (!scene) return;

    // Forward Phaser scene events to our listener system
    scene.events.on(GAME_EVENTS.DEPARTMENT_CLICKED, (data: DepartmentData) => {
      this.emit(GAME_EVENTS.DEPARTMENT_CLICKED, data);
    });

    scene.events.on(GAME_EVENTS.BOBBETJE_CLICKED, (data: BobbetjeData) => {
      this.emit(GAME_EVENTS.BOBBETJE_CLICKED, data);
    });

    scene.events.on(GAME_EVENTS.NAV_CLICKED, (key: string) => {
      this.emit(GAME_EVENTS.NAV_CLICKED, key);
    });
  }

  private getKantoorScene(): Phaser.Scene | null {
    if (!this.game) return null;
    return this.game.scene.getScene('KantoorScene') ?? null;
  }

  // ----- State updates (React -> Phaser) -----

  /**
   * Push a full game state snapshot into Phaser.
   */
  public updateGameState(state: GameState): void {
    if (!this.game) return;
    this.game.registry.set('gameState', state);

    const scene = this.getKantoorScene();
    if (scene && scene.scene.isActive()) {
      scene.events.emit(GAME_EVENTS.STATE_UPDATED, state);
    }
  }

  /**
   * Update a single department's status.
   */
  public updateDepartmentStatus(departmentId: string, status: DepartmentStatus): void {
    const scene = this.getKantoorScene();
    if (!scene) return;
    // Cast to access our custom methods
    (scene as unknown as { updateDepartmentStatus: (id: string, s: DepartmentStatus) => void })
      .updateDepartmentStatus(departmentId, status);
  }

  /**
   * Update a single bobbetje's mood.
   */
  public updateBobbetjeMood(departmentId: string, bobbetjeId: string, mood: MoodType): void {
    const scene = this.getKantoorScene();
    if (!scene) return;
    (scene as unknown as { updateBobbetjeMood: (dId: string, bId: string, m: MoodType) => void })
      .updateBobbetjeMood(departmentId, bobbetjeId, mood);
  }

  /**
   * Get a department's bounding rect in screen coordinates.
   */
  public getDepartmentScreenRect(departmentId: string): { x: number; y: number; width: number; height: number } | null {
    const scene = this.getKantoorScene();
    if (!scene) return null;
    return (scene as unknown as { getDepartmentScreenRect: (id: string) => { x: number; y: number; width: number; height: number } | null })
      .getDepartmentScreenRect(departmentId);
  }

  // ----- Event system (Phaser -> React) -----

  public on<T = unknown>(event: string, callback: GameEventCallback<T>): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback as GameEventCallback);

    // If subscribing to SCENE_READY after scene is already ready, fire immediately
    if (event === GAME_EVENTS.SCENE_READY && this.sceneReady) {
      (callback as GameEventCallback)(undefined);
    }
  }

  public off<T = unknown>(event: string, callback: GameEventCallback<T>): void {
    this.listeners.get(event)?.delete(callback as GameEventCallback);
  }

  private emit(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((cb) => cb(data));
  }

  // ----- Lifecycle -----

  public destroy(): void {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    this.listeners.clear();
    this.sceneReady = false;
  }
}

/** Singleton instance */
export const GameManager = new GameManagerImpl();
