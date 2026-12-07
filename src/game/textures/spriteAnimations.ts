import type Phaser from 'phaser';
import { SPRITE_ANIMATION_SPECS } from './textureKeys.js';

/**
 * Registers all global Phaser 16-bit pixel-art animations once during BootScene.
 */
export function registerPixelAnimations(scene: Phaser.Scene): void {
  for (const spec of SPRITE_ANIMATION_SPECS) {
    if (scene.anims.exists(spec.key)) {
      continue;
    }
    if (!scene.textures.exists(spec.sheetKey)) {
      continue;
    }
    scene.anims.create({
      key: spec.key,
      frames: scene.anims.generateFrameNumbers(spec.sheetKey, {
        start: spec.startFrame,
        end: spec.endFrame,
      }),
      frameRate: spec.frameRate,
      repeat: spec.repeat,
    });
  }
}
