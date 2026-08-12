import Phaser from 'phaser';
import type { DepartmentData, DepartmentStatus, BobbetjeData } from '../types';
import {
  DEPARTMENT_COLORS,
  DEPARTMENT_EMOJI,
  DEPARTMENT_LABELS,
  GAME_EVENTS,
} from '../types';
import { BobbetjeSprite } from './BobbetjeSprite';

const ROOM_WIDTH = 180;
const ROOM_HEIGHT = 140;

/** Status indicator colors */
const STATUS_COLORS: Record<DepartmentStatus, number> = {
  inactive: 0x94a3b8,
  activating: 0xfbbf24,
  active: 0x22c55e,
  busy: 0xeab308,
  blocked: 0xef4444,
  celebrating: 0xd946ef,
};

/**
 * DepartmentRoom renders a department as a styled rectangle containing
 * its bobbetjes, labels and status indicators.
 */
export class DepartmentRoom extends Phaser.GameObjects.Container {
  public departmentId: string;
  private departmentData: DepartmentData;
  private bobbetjeSprites: Map<string, BobbetjeSprite> = new Map();

  private floor!: Phaser.GameObjects.TileSprite;
  private border!: Phaser.GameObjects.Rectangle;
  private label!: Phaser.GameObjects.Text;
  private emojiText!: Phaser.GameObjects.Text;
  private statusDot!: Phaser.GameObjects.Ellipse;
  private blockedPulse: Phaser.Tweens.Tween | null = null;
  private celebrationEmitter: Phaser.GameObjects.Particles.ParticleEmitter | null = null;

  constructor(scene: Phaser.Scene, data: DepartmentData) {
    super(scene, data.positionX, data.positionY);
    scene.add.existing(this);

    this.departmentId = data.id;
    this.departmentData = data;

    this.buildRoom();
    this.spawnBobbetjes(data.bobbetjes);
    this.updateStatusIndicator(data.status);
  }

  private buildRoom(): void {
    const deptType = this.departmentData.type;
    const colorHex = DEPARTMENT_COLORS[deptType] ?? '#94A3B8';
    const borderColor = Phaser.Display.Color.HexStringToColor(colorHex).color;

    // Floor pattern
    this.floor = this.scene.make.tileSprite({
      x: 0,
      y: 0,
      width: ROOM_WIDTH - 4,
      height: ROOM_HEIGHT - 4,
      key: 'floor_tile',
    });
    this.floor.setOrigin(0.5);
    this.add(this.floor);

    // Colored border
    this.border = new Phaser.GameObjects.Rectangle(this.scene, 0, 0, ROOM_WIDTH, ROOM_HEIGHT, 0x000000, 0);
    this.border.setStrokeStyle(2, borderColor);
    this.border.setOrigin(0.5);
    this.add(this.border);

    // Department emoji
    this.emojiText = this.scene.make.text({
      x: -ROOM_WIDTH / 2 + 8,
      y: -ROOM_HEIGHT / 2 + 6,
      text: DEPARTMENT_EMOJI[deptType] ?? '',
      style: { fontSize: '14px' },
    });
    this.add(this.emojiText);

    // Department label
    const labelStr = DEPARTMENT_LABELS[deptType] ?? deptType;
    this.label = this.scene.make.text({
      x: -ROOM_WIDTH / 2 + 26,
      y: -ROOM_HEIGHT / 2 + 6,
      text: labelStr,
      style: {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        color: '#1E293B',
      },
    });
    this.add(this.label);

    // Status indicator dot
    this.statusDot = new Phaser.GameObjects.Ellipse(this.scene, ROOM_WIDTH / 2 - 12, -ROOM_HEIGHT / 2 + 12, 10, 10, 0x22c55e);
    this.add(this.statusDot);

    // Click handler -- the whole room is interactive
    const hitArea = new Phaser.GameObjects.Rectangle(this.scene, 0, 0, ROOM_WIDTH, ROOM_HEIGHT, 0x000000, 0);
    hitArea.setOrigin(0.5);
    hitArea.setInteractive({ useHandCursor: true });
    hitArea.on('pointerdown', () => {
      this.scene.events.emit(GAME_EVENTS.DEPARTMENT_CLICKED, this.departmentData);
    });
    this.add(hitArea);
  }

  // --- Bobbetje management ---

  private spawnBobbetjes(bobbetjes: BobbetjeData[]): void {
    const startX = -ROOM_WIDTH / 2 + 34;
    const startY = 10;
    const spacing = 42;

    bobbetjes.forEach((b, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = startX + col * spacing;
      const by = startY + row * 48;

      const sprite = new BobbetjeSprite(this.scene, bx, by, b);
      this.add(sprite);

      sprite.on('pointerdown', () => {
        this.scene.events.emit(GAME_EVENTS.BOBBETJE_CLICKED, b);
      });

      this.bobbetjeSprites.set(b.id, sprite);
    });
  }

  // --- Status updates ---

  public updateStatus(status: DepartmentStatus): void {
    this.departmentData.status = status;
    this.updateStatusIndicator(status);
  }

  private updateStatusIndicator(status: DepartmentStatus): void {
    const color = STATUS_COLORS[status] ?? 0x94a3b8;
    this.statusDot.setFillStyle(color);

    // Stop previous blocked pulse
    if (this.blockedPulse) {
      this.blockedPulse.stop();
      this.blockedPulse = null;
      this.statusDot.setScale(1);
      this.statusDot.setAlpha(1);
    }

    // Stop celebration particles
    if (this.celebrationEmitter) {
      this.celebrationEmitter.stop();
      this.celebrationEmitter = null;
    }

    if (status === 'blocked') {
      // Pulsing red indicator
      this.blockedPulse = this.scene.tweens.add({
        targets: this.statusDot,
        scaleX: 1.4,
        scaleY: 1.4,
        alpha: 0.5,
        duration: 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    if (status === 'celebrating') {
      this.startCelebration();
    }
  }

  private startCelebration(): void {
    // Create particle emitter at room center
    const emitter = this.scene.add.particles(
      this.x, this.y - 20, 'star_particle', {
        speed: { min: 30, max: 80 },
        angle: { min: 0, max: 360 },
        scale: { start: 1, end: 0 },
        lifespan: 1500,
        frequency: 200,
        tint: [0xf59e0b, 0x7c3aed, 0xff6b9d, 0x10b981],
      },
    );
    this.celebrationEmitter = emitter;
  }

  // --- Bobbetje updates ---

  public getBobbetjeSprite(id: string): BobbetjeSprite | undefined {
    return this.bobbetjeSprites.get(id);
  }

  public getDepartmentData(): DepartmentData {
    return this.departmentData;
  }

  destroy(fromScene?: boolean): void {
    if (this.blockedPulse) this.blockedPulse.stop();
    if (this.celebrationEmitter) this.celebrationEmitter.stop();
    this.bobbetjeSprites.forEach((s) => s.destroy());
    this.bobbetjeSprites.clear();
    super.destroy(fromScene);
  }
}
