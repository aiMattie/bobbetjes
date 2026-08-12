import Phaser from 'phaser';
import type { BobbetjeData, MoodType } from '../types';
import { MOOD_EMOJI, LLM_GLOW_COLORS } from '../types';

const DEFAULT_SKIN = '#8D5524';
const DEFAULT_HAIR = '#1A1A2E';
const DEFAULT_CLOTHING = '#FF6B9D';

/**
 * BobbetjeSprite -- dikke mini vrouwen (Curaçao chicas style)
 * Programmatic pixel art: thick voluptuous silhouette with colorful dress,
 * big hair, big hips, and full Caribbean flair.
 */
export class BobbetjeSprite extends Phaser.GameObjects.Container {
  public data_id: string;
  private bobbetjeData: BobbetjeData;

  private torso!: Phaser.GameObjects.Ellipse;
  private head!: Phaser.GameObjects.Ellipse;
  private hair!: Phaser.GameObjects.Container;
  private moodText!: Phaser.GameObjects.Text;
  private nameText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private glowRect!: Phaser.GameObjects.Ellipse;
  private bodyContainer!: Phaser.GameObjects.Container;

  // Animation state
  private bobTween: Phaser.Tweens.Tween | null = null;
  private workTween: Phaser.Tweens.Tween | null = null;
  private isWorkingAnim = false;

  constructor(scene: Phaser.Scene, x: number, y: number, data: BobbetjeData) {
    super(scene, x, y);
    scene.add.existing(this);

    this.data_id = data.id;
    this.bobbetjeData = data;

    this.buildSprite();
    this.startIdleAnimation();

    if (data.isWorking) {
      this.startWorkAnimation();
    }

    this.setSize(48, 72);
    this.setInteractive({ useHandCursor: true });
  }

  private buildSprite(): void {
    const cfg = this.bobbetjeData.spriteConfig;
    const skinColor = Phaser.Display.Color.HexStringToColor(cfg?.skinColor ?? DEFAULT_SKIN).color;
    const hairColor = Phaser.Display.Color.HexStringToColor(cfg?.hairColor ?? DEFAULT_HAIR).color;
    const clothingColor = Phaser.Display.Color.HexStringToColor(cfg?.clothingColor ?? DEFAULT_CLOTHING).color;

    // Body container for work animation
    this.bodyContainer = this.scene.make.container({ x: 0, y: 0 });
    this.add(this.bodyContainer);

    // LLM glow outline
    const glowColor = LLM_GLOW_COLORS[this.bobbetjeData.llmProvider] ?? 0x94a3b8;
    this.glowRect = new Phaser.GameObjects.Ellipse(this.scene, 0, 8, 38, 40, 0x000000, 0);
    this.glowRect.setStrokeStyle(2, glowColor, 0.7);
    this.bodyContainer.add(this.glowRect);

    // === BODY ===
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 0, 14, 34, 20, clothingColor));
    
    const skirtRuffle = new Phaser.GameObjects.Ellipse(this.scene, 0, 20, 36, 10, clothingColor);
    skirtRuffle.setAlpha(0.7);
    this.bodyContainer.add(skirtRuffle);

    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -10, 12, 14, 14, clothingColor));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 10, 12, 14, 14, clothingColor));

    this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, 0, 4, 18, 8, clothingColor));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 0, 6, 20, 10, clothingColor));

    this.torso = new Phaser.GameObjects.Ellipse(this.scene, 0, -2, 26, 16, clothingColor);
    this.bodyContainer.add(this.torso);

    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -5, -2, 12, 10, clothingColor));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 5, -2, 12, 10, clothingColor));

    const neckline = new Phaser.GameObjects.Rectangle(this.scene, 0, -5, 6, 1, 0x000000, 0.2);
    this.bodyContainer.add(neckline);

    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -15, 2, 8, 14, skinColor));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 15, 2, 8, 14, skinColor));

    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -6, 26, 7, 4, skinColor));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 6, 26, 7, 4, skinColor));

    // === HEAD ===
    this.head = new Phaser.GameObjects.Ellipse(this.scene, 0, -16, 18, 18, skinColor);
    this.bodyContainer.add(this.head);

    const leftCheek = new Phaser.GameObjects.Ellipse(this.scene, -6, -14, 5, 4, skinColor);
    leftCheek.setAlpha(0.6);
    this.bodyContainer.add(leftCheek);
    const rightCheek = new Phaser.GameObjects.Ellipse(this.scene, 6, -14, 5, 4, skinColor);
    rightCheek.setAlpha(0.6);
    this.bodyContainer.add(rightCheek);

    // === HAIR ===
    const hairStyle = cfg?.hairStyle ?? 'bigcurly';
    this.hair = this.createHair(hairStyle, hairColor);
    this.bodyContainer.add(this.hair);

    // === FACE ===
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -4, -17, 4, 4, 0xffffff));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 4, -17, 4, 4, 0xffffff));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -4, -17, 2, 2, 0x1a1a2e));
    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 4, -17, 2, 2, 0x1a1a2e));
    this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, -5, -19, 2, 1, 0x1a1a2e));
    this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, 5, -19, 2, 1, 0x1a1a2e));

    this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -12, 6, 3, 0xe74c6f));
    const lipShine = new Phaser.GameObjects.Ellipse(this.scene, -1, -13, 2, 1, 0xffffff, 0.3);
    this.bodyContainer.add(lipShine);

    this.createAccessory(cfg?.accessoryType ?? 'earrings');

    this.moodText = this.scene.make.text({
      x: 0,
      y: -42,
      text: this.getMoodEmoji(),
      style: { fontSize: '12px' },
    });
    this.moodText.setOrigin(0.5);
    this.add(this.moodText);

    this.nameText = this.scene.make.text({
      x: 0,
      y: 34,
      text: this.bobbetjeData.name,
      style: { fontFamily: '"Chakra Petch", sans-serif', fontSize: '10px', color: '#1E293B' },
    });
    this.nameText.setOrigin(0.5, 0);
    this.add(this.nameText);

    const stars = '\u2605'.repeat(Math.min(this.bobbetjeData.level, 5));
    this.levelText = this.scene.make.text({
      x: 0,
      y: 44,
      text: stars,
      style: { fontFamily: '"Chakra Petch", sans-serif', fontSize: '8px', color: '#F59E0B' },
    });
    this.levelText.setOrigin(0.5, 0);
    this.add(this.levelText);
  }

  private createHair(style: string, color: number): Phaser.GameObjects.Container {
    const container = this.scene.make.container({ x: 0, y: 0 });

    switch (style) {
      case 'afro': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -22, 34, 30, color));
        const shine = new Phaser.GameObjects.Ellipse(this.scene, -5, -30, 8, 5, 0xffffff, 0.15);
        container.add(shine);
        break;
      }
      case 'braids': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 22, 12, color));
        container.add(new Phaser.GameObjects.Rectangle(this.scene, -10, -8, 4, 22, color));
        container.add(new Phaser.GameObjects.Rectangle(this.scene, 10, -8, 4, 22, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, -10, 0, 5, 5, 0xf59e0b));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 10, 0, 5, 5, 0xf59e0b));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, -10, 6, 5, 5, 0xef4444));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 10, 6, 5, 5, 0xef4444));
        break;
      }
      case 'curly': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -22, 26, 20, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, -10, -26, 10, 8, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 10, -26, 10, 8, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -30, 10, 7, color));
        break;
      }
      case 'bigcurly': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -20, 32, 26, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, -12, -16, 14, 18, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 12, -16, 14, 18, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, -8, -32, 12, 10, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 8, -32, 12, 10, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -34, 10, 8, color));
        const shine = new Phaser.GameObjects.Ellipse(this.scene, -5, -32, 6, 4, 0xffffff, 0.12);
        container.add(shine);
        break;
      }
      case 'long': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 22, 12, color));
        container.add(new Phaser.GameObjects.Rectangle(this.scene, -9, -6, 6, 24, color));
        container.add(new Phaser.GameObjects.Rectangle(this.scene, 9, -6, 6, 24, color));
        break;
      }
      case 'ponytail': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 22, 12, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -32, 8, 14, color));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -25, 6, 6, 0xff6b9d));
        break;
      }
      case 'spiky': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 22, 12, color));
        for (let i = -8; i <= 8; i += 4) {
          const spike = new Phaser.GameObjects.Rectangle(this.scene, i, -32, 3, 8, color);
          spike.setAngle(i * 2);
          container.add(spike);
        }
        break;
      }
      case 'bald': {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 20, 10, 0xff6b9d));
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 4, -28, 8, 6, 0xff6b9d));
        break;
      }
      default: {
        container.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 20, 10, color));
        break;
      }
    }
    return container;
  }

  private createAccessory(type: string): void {
    switch (type) {
      case 'glasses': {
        const g = new Phaser.GameObjects.Ellipse(this.scene, 0, -17, 16, 6, 0x000000, 0);
        g.setStrokeStyle(1.5, 0x1a1a2e, 0.9);
        this.bodyContainer.add(g);
        break;
      }
      case 'headphones': {
        const band = new Phaser.GameObjects.Ellipse(this.scene, 0, -24, 24, 7, 0x374151, 0);
        band.setStrokeStyle(2, 0x374151, 0.8);
        this.bodyContainer.add(band);
        this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, -12, -19, 5, 6, 0x374151));
        this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, 12, -19, 5, 6, 0x374151));
        break;
      }
      case 'earrings': {
        const le = new Phaser.GameObjects.Ellipse(this.scene, -10, -11, 5, 6, 0x000000, 0);
        le.setStrokeStyle(2, 0xf59e0b, 0.9);
        this.bodyContainer.add(le);
        const re = new Phaser.GameObjects.Ellipse(this.scene, 10, -11, 5, 6, 0x000000, 0);
        re.setStrokeStyle(2, 0xf59e0b, 0.9);
        this.bodyContainer.add(re);
        break;
      }
      case 'flower': {
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -10, -26, 8, 8, 0xff6b9d));
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -7, -28, 6, 6, 0xef4444));
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -9, -27, 3, 3, 0xf59e0b));
        break;
      }
      case 'necklace': {
        const nl = new Phaser.GameObjects.Ellipse(this.scene, 0, -9, 14, 5, 0x000000, 0);
        nl.setStrokeStyle(2, 0xf59e0b, 0.9);
        this.bodyContainer.add(nl);
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -6, 4, 4, 0xef4444));
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, -5, -8, 3, 3, 0x3b82f6));
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 5, -8, 3, 3, 0x22c55e));
        break;
      }
      case 'hat': {
        this.bodyContainer.add(new Phaser.GameObjects.Ellipse(this.scene, 0, -26, 26, 7, 0xef4444));
        this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, 0, -32, 16, 10, 0xef4444));
        break;
      }
      case 'bowtie': {
        this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, 0, 4, 20, 3, 0xf59e0b));
        this.bodyContainer.add(new Phaser.GameObjects.Rectangle(this.scene, 0, 4, 4, 4, 0xef4444));
        break;
      }
    }
  }

  private getMoodEmoji(): string {
    return MOOD_EMOJI[this.bobbetjeData.mood] ?? MOOD_EMOJI.neutral;
  }

  public startIdleAnimation(): void {
    if (this.bobTween) return;
    this.bobTween = this.scene.tweens.add({
      targets: this,
      y: this.y - 2,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  public stopIdleAnimation(): void {
    if (this.bobTween) {
      this.bobTween.stop();
      this.bobTween = null;
    }
  }

  public startWorkAnimation(): void {
    if (this.isWorkingAnim) return;
    this.isWorkingAnim = true;
    this.workTween = this.scene.tweens.add({
      targets: this.bodyContainer,
      angle: 4,
      duration: 350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  public stopWorkAnimation(): void {
    if (this.workTween) {
      this.workTween.stop();
      this.workTween = null;
      this.bodyContainer.setAngle(0);
      this.isWorkingAnim = false;
    }
  }

  public updateMood(mood: MoodType): void {
    this.bobbetjeData.mood = mood;
    this.moodText.setText(this.getMoodEmoji());
  }

  public updateWorkingState(isWorking: boolean): void {
    this.bobbetjeData.isWorking = isWorking;
    if (isWorking) {
      this.startWorkAnimation();
    } else {
      this.stopWorkAnimation();
    }
  }

  destroy(fromScene?: boolean): void {
    this.stopIdleAnimation();
    this.stopWorkAnimation();
    super.destroy(fromScene);
  }
}
