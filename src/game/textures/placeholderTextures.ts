import type Phaser from 'phaser';
import { generatePixelArtAssets } from './pixelArtFactory.js';

export { ANIM_KEYS, SHEET_KEYS, SPRITE_ANIMATION_SPECS, TEXTURE_KEYS } from './textureKeys.js';

/**
 * Backward-compatible entry point delegating to the Stage 5B 16-bit pixel-art factory.
 */
export function generatePlaceholderTextures(scene: Phaser.Scene): void {
  generatePixelArtAssets(scene);
}
