/**
 * Phaser game configuration factory.
 * Phaser is imported dynamically at call-time so this module is safe to
 * reference from SSR code (the function itself should only be called client-side).
 */

export async function createGameConfig(parent: string) {
  const Phaser = await import('phaser');
  const { BootScene } = await import('./scenes/BootScene');
  const { KantoorScene } = await import('./scenes/KantoorScene');

  return {
    type: Phaser.AUTO,
    parent,
    width: '100%',
    height: '100%',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    backgroundColor: '#FFFCF5',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    physics: {
      default: 'arcade' as const,
      arcade: { gravity: { x: 0, y: 0 }, debug: false },
    },
    scene: [BootScene, KantoorScene],
  };
}
