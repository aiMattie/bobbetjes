import Phaser from 'phaser';

/**
 * BootScene -- first scene loaded.
 * Shows a loading screen and generates placeholder sprite textures,
 * then transitions to KantoorScene.
 */
export class BootScene extends Phaser.Scene {
  private loadingText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Nothing to load from disk -- we generate textures in create()
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;

    // Background
    this.cameras.main.setBackgroundColor('#FFFCF5');

    // Stars decoration
    const starStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Orbitron", sans-serif',
      fontSize: '14px',
      color: '#F59E0B',
    };

    this.add.text(cx - 160, cy - 60, '\u2605', starStyle).setOrigin(0.5);
    this.add.text(cx + 160, cy - 60, '\u2605', starStyle).setOrigin(0.5);

    // Title
    this.loadingText = this.add
      .text(cx, cy - 60, '\u2605 BOBBETJES \u2605', {
        fontFamily: '"Orbitron", sans-serif',
        fontSize: '28px',
        color: '#7C3AED',
      })
      .setOrigin(0.5);

    // Subtitle
    this.add
      .text(cx, cy, 'Laden...', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '20px',
        color: '#64748B',
      })
      .setOrigin(0.5);

    // Progress bar background
    const barBg = this.add.rectangle(cx, cy + 40, 300, 16, 0xe2e8f0);
    barBg.setStrokeStyle(2, 0x7c3aed);

    // Progress bar fill
    const barFill = this.add.rectangle(cx - 148, cy + 40, 0, 12, 0x7c3aed);
    barFill.setOrigin(0, 0.5);

    // Generate all placeholder textures
    this.generateTextures();

    // Animate the progress bar, then transition
    this.tweens.add({
      targets: barFill,
      width: 296,
      duration: 800,
      ease: 'Power2',
      onComplete: () => {
        this.time.delayedCall(300, () => {
          this.scene.start('KantoorScene');
        });
      },
    });

    // Pulse the title
    this.tweens.add({
      targets: this.loadingText,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /**
   * Generate placeholder sprite textures so we never need external image files.
   */
  private generateTextures(): void {
    // Floor tile (16x16 cream tile with subtle grid)
    const floorGfx = this.add.graphics();
    floorGfx.fillStyle(0xfff8eb, 1);
    floorGfx.fillRect(0, 0, 16, 16);
    floorGfx.lineStyle(1, 0xf0e6d3, 0.5);
    floorGfx.strokeRect(0, 0, 16, 16);
    floorGfx.generateTexture('floor_tile', 16, 16);
    floorGfx.destroy();

    // Particle texture (4x4 white square)
    const particleGfx = this.add.graphics();
    particleGfx.fillStyle(0xffffff, 1);
    particleGfx.fillRect(0, 0, 4, 4);
    particleGfx.generateTexture('particle', 4, 4);
    particleGfx.destroy();

    // Star particle (for celebrations)
    const starGfx = this.add.graphics();
    starGfx.fillStyle(0xf59e0b, 1);
    starGfx.fillRect(1, 0, 4, 6);
    starGfx.fillRect(0, 1, 6, 4);
    starGfx.generateTexture('star_particle', 6, 6);
    starGfx.destroy();
  }
}
