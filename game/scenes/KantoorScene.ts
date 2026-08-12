import Phaser from 'phaser';
import type {
  GameState,
  DepartmentData,
  DepartmentStatus,
  MoodType,
} from '../types';
import { GAME_EVENTS } from '../types';
import { DepartmentRoom } from '../sprites/DepartmentRoom';
import { GameManager } from '../GameManager';

/**
 * KantoorScene -- the main office view where the player sees their
 * departments and bobbetjes working.  Fills the full canvas, no internal bars.
 */
export class KantoorScene extends Phaser.Scene {
  private departmentRooms: Map<string, DepartmentRoom> = new Map();
  private floorArea!: Phaser.GameObjects.TileSprite;
  private wachtkamerGroup!: Phaser.GameObjects.Container;
  private lastState?: GameState;

  constructor() {
    super({ key: 'KantoorScene' });
  }

  create(): void {
    const { width, height } = this.scale;

    this.cameras.main.setBackgroundColor('#FFFCF5');

    // Full-canvas tiled floor
    this.floorArea = this.add.tileSprite(width / 2, height / 2, width, height, 'floor_tile');
    this.floorArea.setDepth(-1);

    // Wachtkamer
    this.wachtkamerGroup = this.createWachtkamer(width, height);

    // Load initial game state from registry
    const initialState = this.registry.get('gameState') as GameState | undefined;
    if (initialState) {
      this.lastState = initialState;
      this.applyGameState(initialState);
    }

    // Listen for state updates
    this.events.on(GAME_EVENTS.STATE_UPDATED, (state: GameState) => {
      this.lastState = state;
      this.applyGameState(state);
    });

    // Signal that the scene is ready (departments rendered)
    GameManager.notifySceneReady();

    // Handle canvas resize
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    });
  }

  private handleResize(width: number, height: number): void {
    // Update floor
    this.floorArea.setPosition(width / 2, height / 2);
    this.floorArea.setSize(width, height);

    // Reposition wachtkamer
    this.wachtkamerGroup.setPosition(width - 110, 40);

    // Re-layout departments
    if (this.lastState) {
      this.layoutDepartments(this.lastState.departments, width, height);
    }
  }

  // ----- Wachtkamer (waiting room) -----

  private createWachtkamer(width: number, _height: number): Phaser.GameObjects.Container {
    const container = this.add.container(width - 110, 40);

    const wkW = 180;
    const wkH = 60;

    const rect = this.add.rectangle(0, 0, wkW, wkH, 0xfef3c7);
    rect.setStrokeStyle(2, 0xf59e0b);
    rect.setOrigin(0.5);
    container.add(rect);

    const title = this.add.text(0, -14, '\uD83D\uDECB\uFE0F Wachtkamer', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '13px',
      color: '#92400E',
    }).setOrigin(0.5);
    container.add(title);

    const subtitle = this.add.text(0, 8, '\u2605 Jij bent hier!', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '11px',
      color: '#B45309',
    }).setOrigin(0.5);
    container.add(subtitle);

    container.setDepth(5);
    return container;
  }

  // ----- Department grid layout -----

  /**
   * Compute grid positions for departments based on current canvas size.
   * Stored positionX/Y are ignored — layout is computed dynamically.
   */
  private computeLayout(count: number, canvasW: number, canvasH: number): { x: number; y: number }[] {
    const padding = 20;
    const usableW = canvasW - padding * 2;
    const usableH = canvasH - padding * 2;

    // Determine grid: prefer 2–3 columns for tablet
    let cols: number;
    if (canvasW < 500) {
      cols = 1;
    } else if (canvasW < 900) {
      cols = 2;
    } else {
      cols = Math.min(3, count);
    }
    const rows = Math.ceil(count / cols);

    const cellW = usableW / cols;
    const cellH = usableH / rows;

    const positions: { x: number; y: number }[] = [];
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      positions.push({
        x: padding + cellW * col + cellW / 2,
        y: padding + cellH * row + cellH / 2,
      });
    }
    return positions;
  }

  private layoutDepartments(departments: DepartmentData[], width: number, height: number): void {
    const active = departments.filter((d) => d.status !== 'inactive');
    const positions = this.computeLayout(active.length, width, height);

    active.forEach((dept, i) => {
      const room = this.departmentRooms.get(dept.id);
      if (room && positions[i]) {
        room.setPosition(positions[i].x, positions[i].y);
      }
    });
  }

  // ----- Game State Application -----

  public applyGameState(state: GameState): void {
    this.syncDepartments(state.departments);
  }

  private syncDepartments(departments: DepartmentData[]): void {
    const { width, height } = this.scale;
    const incomingIds = new Set(departments.map((d) => d.id));

    // Remove rooms no longer in state
    for (const [id, room] of this.departmentRooms) {
      if (!incomingIds.has(id)) {
        room.destroy();
        this.departmentRooms.delete(id);
      }
    }

    // Create or update rooms
    const active = departments.filter((d) => d.status !== 'inactive');
    const positions = this.computeLayout(active.length, width, height);

    active.forEach((dept, i) => {
      const existing = this.departmentRooms.get(dept.id);
      if (existing) {
        existing.updateStatus(dept.status);
        for (const b of dept.bobbetjes) {
          const sprite = existing.getBobbetjeSprite(b.id);
          if (sprite) {
            sprite.updateMood(b.mood);
            sprite.updateWorkingState(b.isWorking);
          }
        }
        // Reposition
        if (positions[i]) {
          existing.setPosition(positions[i].x, positions[i].y);
        }
      } else {
        // Override stored position with computed layout
        const pos = positions[i] ?? { x: dept.positionX, y: dept.positionY };
        const room = new DepartmentRoom(this, { ...dept, positionX: pos.x, positionY: pos.y });
        this.departmentRooms.set(dept.id, room);
      }
    });
  }

  // ----- Public methods for external updates -----

  public updateDepartmentStatus(departmentId: string, status: DepartmentStatus): void {
    const room = this.departmentRooms.get(departmentId);
    room?.updateStatus(status);
  }

  public updateBobbetjeMood(departmentId: string, bobbetjeId: string, mood: MoodType): void {
    const room = this.departmentRooms.get(departmentId);
    const sprite = room?.getBobbetjeSprite(bobbetjeId);
    sprite?.updateMood(mood);
  }

  /**
   * Get a department room's bounding rect in screen (page) coordinates.
   * Returns null if the department is not found.
   */
  public getDepartmentScreenRect(departmentId: string): { x: number; y: number; width: number; height: number } | null {
    const room = this.departmentRooms.get(departmentId);
    if (!room) return null;

    const canvas = this.game.canvas;
    const canvasRect = canvas.getBoundingClientRect();

    // Room position is center-based in Phaser world coords
    // Scale factor: canvas CSS size vs game resolution
    const scaleX = canvasRect.width / this.scale.width;
    const scaleY = canvasRect.height / this.scale.height;

    const roomW = 180;
    const roomH = 140;

    return {
      x: canvasRect.left + (room.x - roomW / 2) * scaleX,
      y: canvasRect.top + (room.y - roomH / 2) * scaleY,
      width: roomW * scaleX,
      height: roomH * scaleY,
    };
  }
}
