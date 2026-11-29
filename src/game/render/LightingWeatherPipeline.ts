import Phaser from 'phaser';
import type { WeatherType } from '@schemas/npc';
import type { TiledObjectData } from '@schemas/tiled';
import { getTiledProp } from '@schemas/tiled';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../scenes/BootScene';

interface LightRecord {
  sprite: Phaser.GameObjects.Image;
  activeFromMin: number;
  activeToMin: number;
  baseRadius: number;
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  far: boolean;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: number;
}

interface AmbientButterfly {
  x: number;
  y: number;
  vx: number;
  phase: number;
  color: number;
}

function parseHexColor(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

export class LightingWeatherPipeline {
  private readonly scene: Phaser.Scene;
  private readonly ambientRect: Phaser.GameObjects.Rectangle;
  private readonly shadeGraphics: Phaser.GameObjects.Graphics;
  private readonly weatherGraphics: Phaser.GameObjects.Graphics;
  private readonly vignetteGraphics: Phaser.GameObjects.Graphics;
  private lights: LightRecord[] = [];
  private shadeZones: Phaser.Geom.Rectangle[] = [];
  private rainDrops: RainDrop[] = [];
  private petals: FloatingParticle[] = [];
  private fireflies: FloatingParticle[] = [];
  private butterflies: AmbientButterfly[] = [];
  private isOutdoors = false;
  private elapsed = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.shadeGraphics = scene.add.graphics().setDepth(33);

    this.ambientRect = scene.add
      .rectangle(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, 0x261f33, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(1500);

    this.vignetteGraphics = scene.add.graphics().setScrollFactor(0).setDepth(1510);
    this.weatherGraphics = scene.add.graphics().setScrollFactor(0).setDepth(1550);

    for (let i = 0; i < 95; i += 1) {
      const far = i % 3 === 0;
      this.rainDrops.push({
        x: (i * 37) % VIRTUAL_WIDTH,
        y: (i * 53) % VIRTUAL_HEIGHT,
        speed: far ? 140 + (i % 3) * 20 : 210 + (i % 4) * 34,
        length: far ? 5 : 8 + (i % 3) * 2,
        far,
      });
    }

    const petalColors = [0xffd15c, 0xffe68a, 0xe86a92, 0xb882d6];
    for (let i = 0; i < 16; i += 1) {
      this.petals.push({
        x: (i * 43) % VIRTUAL_WIDTH,
        y: (i * 29) % VIRTUAL_HEIGHT,
        vx: 9 + (i % 3) * 3.5,
        vy: 7 + (i % 2) * 4,
        phase: i * 0.7,
        color: petalColors[i % petalColors.length] ?? 0xffd15c,
      });
    }

    for (let i = 0; i < 14; i += 1) {
      this.fireflies.push({
        x: 24 + ((i * 61) % (VIRTUAL_WIDTH - 48)),
        y: 32 + ((i * 37) % (VIRTUAL_HEIGHT - 64)),
        vx: (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 2),
        vy: (i % 3 === 0 ? -1 : 1) * 3,
        phase: i * 1.1,
        color: i % 2 === 0 ? 0xffe68a : 0x9cd169,
      });
    }

    const butterflyColors = [0xffd15c, 0xf5a2bc, 0x9ee0f7];
    for (let i = 0; i < 3; i += 1) {
      this.butterflies.push({
        x: 60 + i * 140,
        y: 65 + i * 52,
        vx: (i % 2 === 0 ? 1 : -1) * (14 + i * 3),
        phase: i * 2.1,
        color: butterflyColors[i % butterflyColors.length] ?? 0xffd15c,
      });
    }
  }

  public configureForMap(isOutdoors: boolean, objects: readonly TiledObjectData[]): void {
    this.isOutdoors = isOutdoors;
    for (const light of this.lights) {
      light.sprite.destroy();
    }
    this.lights = [];
    this.shadeZones = [];
    this.shadeGraphics.clear();

    for (const obj of objects) {
      if (obj.type === 'shade_zone') {
        this.shadeZones.push(new Phaser.Geom.Rectangle(obj.x, obj.y, obj.width, obj.height));
      } else if (obj.type === 'light_source') {
        const radiusPx = Number(getTiledProp(obj.properties, 'radiusPx') ?? 96);
        const colorHex = String(getTiledProp(obj.properties, 'colorHex') ?? '#ffd15c');
        const activeFromMin = Number(getTiledProp(obj.properties, 'activeFromMin') ?? 0);
        const activeToMin = Number(getTiledProp(obj.properties, 'activeToMin') ?? 1440);

        const halo = this.scene.add
          .image(obj.x, obj.y, 'light-halo')
          .setDisplaySize(radiusPx * 2.15, radiusPx * 2.15)
          .setTint(parseHexColor(colorHex))
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(1520)
          .setAlpha(0.35);

        this.lights.push({ sprite: halo, activeFromMin, activeToMin, baseRadius: radiusPx });
      }
    }

    this.drawSubtleVignette();
  }

  private drawSubtleVignette(): void {
    this.vignetteGraphics.clear();
    // Soft warm-dark corner framing (cozy Travellers Rest interior depth, ultra-light outdoors)
    const edgeAlpha = this.isOutdoors ? 0.08 : 0.16;
    this.vignetteGraphics.fillStyle(0x1b1624, edgeAlpha);
    this.vignetteGraphics.fillRect(0, 0, VIRTUAL_WIDTH, 10);
    this.vignetteGraphics.fillRect(0, VIRTUAL_HEIGHT - 12, VIRTUAL_WIDTH, 12);
    this.vignetteGraphics.fillRect(0, 0, 12, VIRTUAL_HEIGHT);
    this.vignetteGraphics.fillRect(VIRTUAL_WIDTH - 12, 0, 12, VIRTUAL_HEIGHT);
  }

  public isPointInShade(worldX: number, worldY: number): boolean {
    for (const z of this.shadeZones) {
      if (z.contains(worldX, worldY)) return true;
    }
    return false;
  }

  public update(deltaMs: number, minuteOfDay: number, weather: WeatherType): void {
    const dt = deltaMs / 1000;
    this.elapsed += dt;

    // 1. Sombras orgânicas de copas de árvore (2 camadas com penumbra suave deslocada p/ baixo-direita)
    this.shadeGraphics.clear();
    if (this.isOutdoors && this.shadeZones.length > 0) {
      const sunProgress = Math.max(-1, Math.min(1, (minuteOfDay - 720) / 360));
      const shadowShiftX = 4 + sunProgress * 5;
      const baseAlpha =
        weather === 'sunny' || weather === 'heatwave'
          ? minuteOfDay >= 1080
            ? 0.07
            : 0.2
          : 0.09;

      for (const z of this.shadeZones) {
        const cx = z.centerX + shadowShiftX;
        const cy = z.centerY + 5;
        // Soft outer penumbra
        this.shadeGraphics.fillStyle(0x1b1624, baseAlpha * 0.55);
        this.shadeGraphics.fillEllipse(cx, cy, z.width * 0.96, z.height * 0.72);
        // Core denser umbra
        this.shadeGraphics.fillStyle(0x152e22, baseAlpha * 0.85);
        this.shadeGraphics.fillEllipse(cx - 1, cy - 1, z.width * 0.68, z.height * 0.5);
        // Tiny warm dappled sun spots peeking through leaves
        if (weather === 'sunny' && minuteOfDay < 1020) {
          this.shadeGraphics.fillStyle(0xffe68a, 0.09);
          this.shadeGraphics.fillCircle(cx - z.width * 0.16, cy - 2, 3);
          this.shadeGraphics.fillCircle(cx + z.width * 0.14, cy + 3, 2.5);
        }
      }
    }

    // 2. Ciclo solar & atmosférico contínuo
    const { color, alpha } = this.computeAmbientTint(minuteOfDay, weather);
    this.ambientRect.setFillStyle(color, alpha);

    // 3. Halos de iluminação quentes com respiração orgânica suave
    for (let i = 0; i < this.lights.length; i += 1) {
      const light = this.lights[i];
      if (!light) continue;
      const active = minuteOfDay >= light.activeFromMin && minuteOfDay <= light.activeToMin;
      if (!active) {
        light.sprite.setVisible(false);
      } else {
        light.sprite.setVisible(true);
        const flicker = Math.sin(this.elapsed * 2.2 + i * 1.3) * 0.035;
        const baseIntensity = this.isOutdoors
          ? minuteOfDay >= 1140
            ? 0.74
            : 0.44
          : minuteOfDay >= 1080
            ? 0.42
            : 0.24;
        light.sprite.setAlpha(Math.min(0.86, baseIntensity + flicker));
        const scalePulse = 1 + Math.sin(this.elapsed * 1.8 + i) * 0.025;
        light.sprite.setDisplaySize(
          light.baseRadius * 2.15 * scalePulse,
          light.baseRadius * 2.15 * scalePulse,
        );
      }
    }

    // 4. Clima e vida ambiental (chuva em 2 profundidades, pétalas, borboletas diurnas, vaga-lumes noturnos)
    this.weatherGraphics.clear();
    if (!this.isOutdoors) return;

    if (weather === 'light_rain' || weather === 'heavy_rain') {
      const count = weather === 'heavy_rain' ? this.rainDrops.length : Math.floor(this.rainDrops.length * 0.58);
      for (let i = 0; i < count; i += 1) {
        const drop = this.rainDrops[i];
        if (!drop) continue;
        drop.x -= dt * (drop.far ? 36 : 58);
        drop.y += dt * drop.speed;
        if (drop.y > VIRTUAL_HEIGHT) {
          drop.y = -drop.length;
          drop.x = ((drop.x + VIRTUAL_WIDTH) % VIRTUAL_WIDTH + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
        }
        if (drop.x < 0) drop.x += VIRTUAL_WIDTH;
        const dropAlpha = drop.far
          ? weather === 'heavy_rain'
            ? 0.34
            : 0.24
          : weather === 'heavy_rain'
            ? 0.68
            : 0.48;
        this.weatherGraphics.lineStyle(1, drop.far ? 0x82ccf0 : 0xc9f0fc, dropAlpha);
        this.weatherGraphics.lineBetween(drop.x, drop.y, drop.x - (drop.far ? 1.5 : 2.5), drop.y + drop.length);
      }
      // Anéis de respingo animados no chão
      this.weatherGraphics.lineStyle(1, 0xc9f0fc, 0.34);
      for (let s = 0; s < 16; s += 1) {
        const rx = ((s * 67 + Math.floor(this.elapsed * 24)) % (VIRTUAL_WIDTH - 20)) + 10;
        const ry = ((s * 43 + 17) % (VIRTUAL_HEIGHT - 36)) + 24;
        const rad = 1.5 + ((Math.floor(this.elapsed * 9) + s) % 3) * 1.1;
        this.weatherGraphics.strokeEllipse(rx, ry, rad * 2.4, rad);
      }
    } else if (minuteOfDay >= 1140) {
      // Vaga-lumes suaves em noites de bairro!
      for (const ff of this.fireflies) {
        ff.x = (ff.x + ff.vx * dt + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
        ff.y = (ff.y + Math.sin(this.elapsed * 1.6 + ff.phase) * 5 * dt + VIRTUAL_HEIGHT) % VIRTUAL_HEIGHT;
        const glow = 0.28 + Math.max(0, Math.sin(this.elapsed * 3.1 + ff.phase)) * 0.62;
        this.weatherGraphics.fillStyle(ff.color, glow * 0.4);
        this.weatherGraphics.fillCircle(Math.round(ff.x), Math.round(ff.y), 2.5);
        this.weatherGraphics.fillStyle(0xfff0a6, glow);
        this.weatherGraphics.fillRect(Math.round(ff.x), Math.round(ff.y), 1, 1);
      }
    } else if (weather === 'sunny' && minuteOfDay < 1050) {
      // Pétalas de Ipê Amarelo & Bougainvillea ao vento
      for (const p of this.petals) {
        p.x = (p.x + p.vx * dt) % VIRTUAL_WIDTH;
        p.y = (p.y + (p.vy + Math.sin(this.elapsed * 2.2 + p.phase) * 3.5) * dt) % VIRTUAL_HEIGHT;
        const wobble = Math.sin(this.elapsed * 4 + p.phase) > 0 ? 2 : 1;
        this.weatherGraphics.fillStyle(p.color, 0.78);
        this.weatherGraphics.fillRect(Math.round(p.x), Math.round(p.y), wobble, 2);
      }
      // Delicadas borboletas diurnas
      for (const b of this.butterflies) {
        b.x = (b.x + b.vx * dt + VIRTUAL_WIDTH) % VIRTUAL_WIDTH;
        const by = b.y + Math.sin(this.elapsed * 2.5 + b.phase) * 9;
        const wingOpen = Math.sin(this.elapsed * 14 + b.phase) > 0;
        const bx = Math.round(b.x);
        const rby = Math.round(by);
        this.weatherGraphics.fillStyle(b.color, 0.9);
        if (wingOpen) {
          this.weatherGraphics.fillRect(bx - 2, rby - 1, 2, 2);
          this.weatherGraphics.fillRect(bx + 1, rby - 1, 2, 2);
        } else {
          this.weatherGraphics.fillRect(bx - 1, rby - 2, 2, 2);
        }
        this.weatherGraphics.fillStyle(0x1b1624, 0.85);
        this.weatherGraphics.fillRect(bx, rby, 1, 1);
      }
    } else if (weather === 'heatwave') {
      this.weatherGraphics.fillStyle(0xffd15c, 0.06);
      for (let band = 0; band < 3; band += 1) {
        const by = 18 + band * 72 + Math.sin(this.elapsed * 2.8 + band) * 3;
        this.weatherGraphics.fillRect(0, by, VIRTUAL_WIDTH, 8);
      }
    }
  }

  private computeAmbientTint(
    minuteOfDay: number,
    weather: WeatherType,
  ): { color: number; alpha: number } {
    if (!this.isOutdoors) {
      if (minuteOfDay >= 1110) return { color: 0x261f33, alpha: 0.16 };
      return { color: 0xfff0a6, alpha: 0.03 };
    }

    if (minuteOfDay < 510) return { color: 0xffe68a, alpha: 0.07 };
    if (minuteOfDay >= 1140) return { color: 0x17203d, alpha: 0.48 };
    if (minuteOfDay >= 1050) return { color: 0x4d3a66, alpha: 0.28 };
    if (minuteOfDay >= 960) return { color: 0xf2a638, alpha: 0.14 };
    if (weather === 'heavy_rain') return { color: 0x262d42, alpha: 0.25 };
    if (weather === 'light_rain') return { color: 0x353d52, alpha: 0.16 };
    if (weather === 'cloudy') return { color: 0x38354d, alpha: 0.09 };
    if (weather === 'heatwave') return { color: 0xffd15c, alpha: 0.1 };
    return { color: 0xfff0a6, alpha: 0.02 };
  }

  public destroy(): void {
    this.ambientRect.destroy();
    this.shadeGraphics.destroy();
    this.vignetteGraphics.destroy();
    this.weatherGraphics.destroy();
    for (const l of this.lights) l.sprite.destroy();
    this.lights = [];
  }
}
