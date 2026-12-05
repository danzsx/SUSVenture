import Phaser from 'phaser';
import { getContentRegistry } from '../content-registry';

export const VIRTUAL_WIDTH = 480;
export const VIRTUAL_HEIGHT = 270;

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    const registry = getContentRegistry();

    const tilesets = new Map(Object.values(registry.maps).flatMap(map =>
      map.tilesets.map(tileset => [tileset.name, tileset.image] as const)));
    for (const [name, image] of tilesets) this.load.image(name, image);
    this.load.atlas('scenery', '/assets/atlases/scenery.png', '/assets/atlases/scenery.json');
    this.load.spritesheet('char-alex', '/assets/sprites/char-alex.png', {
      frameWidth: 16,
      frameHeight: 32,
    });
    this.load.spritesheet('pet-brutus', '/assets/sprites/pet-brutus.png', {
      frameWidth: 16,
      frameHeight: 16,
    });

    for (const npc of registry.npcs) {
      this.load.spritesheet(
        npc.appearance.spriteKey,
        `/assets/sprites/${npc.appearance.spriteKey}.png`,
        {
          frameWidth: 16,
          frameHeight: 32,
        },
      );
    }
  }

  public create(): void {
    const registry = getContentRegistry();
    this.createRadialGlowTexture();
    this.registerCharacterAnims('char-alex');
    for (const npc of registry.npcs) {
      this.registerCharacterAnims(npc.appearance.spriteKey);
    }
    if (!this.anims.exists('pet-brutus-wag')) {
      this.anims.create({
        key: 'pet-brutus-wag',
        frames: this.anims.generateFrameNumbers('pet-brutus', { start: 0, end: 1 }),
        frameRate: 4,
        repeat: -1,
      });
    }
    if (!this.anims.exists('pet-brutus-run')) {
      this.anims.create({
        key: 'pet-brutus-run',
        frames: this.anims.generateFrameNumbers('pet-brutus', { start: 0, end: 1 }),
        frameRate: 12,
        repeat: -1,
      });
    }
    this.scene.start('MapScene');
  }

  private registerCharacterAnims(spriteKey: string): void {
    const dirs = ['down', 'left', 'right', 'up'] as const;
    dirs.forEach((dir, row) => {
      const start = row * 4;
      const walkKey = `${spriteKey}-walk-${dir}`;
      if (!this.anims.exists(walkKey)) {
        this.anims.create({
          key: walkKey,
          frames: this.anims.generateFrameNumbers(spriteKey, {
            start,
            end: start + 3,
          }),
          frameRate: 8,
          repeat: -1,
        });
      }
      const idleKey = `${spriteKey}-idle-${dir}`;
      if (!this.anims.exists(idleKey)) {
        this.anims.create({
          key: idleKey,
          frames: [{ key: spriteKey, frame: start }],
          frameRate: 1,
          repeat: 0,
        });
      }
    });
  }

  private createRadialGlowTexture(): void {
    if (this.textures.exists('light-halo')) return;
    const size = 128;
    const canvasTex = this.textures.createCanvas('light-halo', size, size);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 240, 166, 0.55)');
    grad.addColorStop(0.5, 'rgba(255, 209, 92, 0.22)');
    grad.addColorStop(1, 'rgba(255, 209, 92, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvasTex.refresh();
  }
}
