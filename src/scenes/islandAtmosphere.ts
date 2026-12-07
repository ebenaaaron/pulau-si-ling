import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../game/config.js';
import type { RegionId } from '../game/islandRegions.js';
import { TEXTURE_KEYS } from '../game/textures/placeholderTextures.js';

interface AmbientParticle {
  readonly sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
  swayAmp: number;
  swayFreq: number;
}

const AMBIENT_POOL_SIZE = 16;

export class IslandAtmosphereController {
  private readonly scene: Phaser.Scene;
  private readonly particles: AmbientParticle[] = [];
  private activeRegion: RegionId = 'naga';
  private dropletCooldownMs = 0;

  constructor(scene: Phaser.Scene, initialRegion: RegionId) {
    this.scene = scene;
    this.activeRegion = initialRegion;
    this.initPool();
  }

  public setRegion(regionId: RegionId): void {
    if (this.activeRegion === regionId) {
      return;
    }
    this.activeRegion = regionId;
    const cam = this.scene.cameras.main;
    for (const p of this.particles) {
      this.configureParticleForRegion(p, regionId, cam.scrollX, cam.scrollY, false);
    }
  }

  public update(time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs, 64) / 1000;
    if (this.dropletCooldownMs > 0) {
      this.dropletCooldownMs = Math.max(0, this.dropletCooldownMs - deltaMs);
    }

    const cam = this.scene.cameras.main;
    const minX = cam.scrollX - 28;
    const maxX = cam.scrollX + GAME_WIDTH + 28;
    const minY = cam.scrollY - 28;
    const maxY = cam.scrollY + GAME_HEIGHT + 28;

    for (const p of this.particles) {
      const swayX = Math.sin(time * p.swayFreq + p.phase) * p.swayAmp;
      p.sprite.x += (p.vx + swayX) * dt;
      p.sprite.y += p.vy * dt;

      if (this.activeRegion === 'gui' || this.activeRegion === 'qilin') {
        const pulse = 0.65 + 0.35 * Math.sin(time * 0.004 + p.phase);
        p.sprite.setAlpha(p.baseAlpha * pulse);
      } else {
        p.sprite.rotation = Math.sin(time * 0.0025 + p.phase) * 0.45;
      }

      if (
        p.sprite.x < minX ||
        p.sprite.x > maxX ||
        p.sprite.y < minY ||
        p.sprite.y > maxY
      ) {
        this.respawnAtViewportEdge(p, cam.scrollX, cam.scrollY);
      }
    }
  }

  public spawnSprintDroplet(
    x: number,
    y: number,
    vx: number,
    vy: number,
    isBurst: boolean,
  ): void {
    if (!isBurst && this.dropletCooldownMs > 0) {
      return;
    }
    this.dropletCooldownMs = isBurst ? 20 : 58;

    const count = isBurst ? 4 : 1;
    for (let i = 0; i < count; i += 1) {
      const offsetX = Phaser.Math.Between(-6, 6);
      const offsetY = Phaser.Math.Between(2, 10);
      const drop = this.scene.add
        .image(x + offsetX, y + offsetY, TEXTURE_KEYS.PARTICLE_DROPLET)
        .setDepth(2150)
        .setAlpha(isBurst ? 0.72 : 0.5)
        .setScale(isBurst ? 1.05 : 0.8);

      const driftX = -vx * 0.08 + Phaser.Math.Between(-10, 10);
      const driftY = -vy * 0.08 + Phaser.Math.Between(-8, 6);

      this.scene.tweens.add({
        targets: drop,
        x: drop.x + driftX,
        y: drop.y + driftY,
        alpha: 0,
        scaleX: 0.25,
        scaleY: 0.25,
        duration: isBurst ? 320 : 240,
        ease: 'Quad.easeOut',
        onComplete: () => drop.destroy(),
      });
    }
  }

  private initPool(): void {
    const cam = this.scene.cameras.main;
    for (let i = 0; i < AMBIENT_POOL_SIZE; i += 1) {
      const sprite = this.scene.add
        .image(0, 0, TEXTURE_KEYS.LEAF)
        .setDepth(2300)
        .setAlpha(0.32);

      const particle: AmbientParticle = {
        sprite,
        vx: 10,
        vy: 14,
        phase: (i / AMBIENT_POOL_SIZE) * Math.PI * 2,
        baseAlpha: 0.34,
        swayAmp: 12,
        swayFreq: 0.002,
      };
      this.configureParticleForRegion(particle, this.activeRegion, cam.scrollX, cam.scrollY, true);
      this.particles.push(particle);
    }
  }

  private configureParticleForRegion(
    p: AmbientParticle,
    regionId: RegionId,
    camX: number,
    camY: number,
    randomizePos: boolean,
  ): void {
    if (randomizePos) {
      p.sprite.setPosition(
        camX + Phaser.Math.Between(0, GAME_WIDTH),
        camY + Phaser.Math.Between(0, GAME_HEIGHT),
      );
    }
    p.sprite.setRotation(0);

    switch (regionId) {
      case 'naga':
        p.sprite.setTexture(TEXTURE_KEYS.LEAF).setScale(1);
        p.vx = Phaser.Math.FloatBetween(10, 22);
        p.vy = Phaser.Math.FloatBetween(8, 16);
        p.swayAmp = 14;
        p.swayFreq = 0.0022;
        p.baseAlpha = 0.35;
        p.sprite.setAlpha(p.baseAlpha);
        break;

      case 'fenghuang':
        p.sprite.setTexture(TEXTURE_KEYS.PARTICLE_PETAL).setScale(1);
        p.vx = Phaser.Math.FloatBetween(-16, -6);
        p.vy = Phaser.Math.FloatBetween(9, 17);
        p.swayAmp = 16;
        p.swayFreq = 0.0024;
        p.baseAlpha = 0.38;
        p.sprite.setAlpha(p.baseAlpha);
        break;

      case 'gui':
        p.sprite.setTexture(TEXTURE_KEYS.PARTICLE_FIREFLY).setScale(0.95);
        p.vx = Phaser.Math.FloatBetween(-7, 7);
        p.vy = Phaser.Math.FloatBetween(-8, -3);
        p.swayAmp = 10;
        p.swayFreq = 0.0018;
        p.baseAlpha = 0.4;
        p.sprite.setAlpha(p.baseAlpha);
        break;

      case 'qilin':
        p.sprite.setTexture(TEXTURE_KEYS.PARTICLE_LIGHT_MOTE).setScale(0.95);
        p.vx = Phaser.Math.FloatBetween(-5, 5);
        p.vy = Phaser.Math.FloatBetween(-14, -7);
        p.swayAmp = 8;
        p.swayFreq = 0.002;
        p.baseAlpha = 0.36;
        p.sprite.setAlpha(p.baseAlpha);
        break;
    }
  }

  private respawnAtViewportEdge(
    p: AmbientParticle,
    camX: number,
    camY: number,
  ): void {
    if (this.activeRegion === 'naga') {
      if (Math.random() < 0.5) {
        p.sprite.setPosition(camX - 12, camY + Phaser.Math.Between(0, GAME_HEIGHT));
      } else {
        p.sprite.setPosition(camX + Phaser.Math.Between(0, GAME_WIDTH), camY - 12);
      }
      return;
    }

    if (this.activeRegion === 'fenghuang') {
      if (Math.random() < 0.5) {
        p.sprite.setPosition(
          camX + GAME_WIDTH + 12,
          camY + Phaser.Math.Between(0, GAME_HEIGHT),
        );
      } else {
        p.sprite.setPosition(camX + Phaser.Math.Between(0, GAME_WIDTH), camY - 12);
      }
      return;
    }

    // Gui fireflies & Qilin light motes gently rise from bottom/interior of viewport
    p.sprite.setPosition(
      camX + Phaser.Math.Between(12, GAME_WIDTH - 12),
      camY + GAME_HEIGHT + 10,
    );
  }
}
