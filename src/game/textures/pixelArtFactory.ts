import type Phaser from 'phaser';
import { generateCharacterSprites } from './characterSprites.js';
import { generateMiniGameSprites } from './minigameSprites.js';
import { registerPixelAnimations } from './spriteAnimations.js';
import { generateUiAndTitleSprites } from './uiSprites.js';
import { generateWorldProps } from './worldProps.js';
import { generateWorldTiles } from './worldTiles.js';

/**
 * Master entry point that generates all 16-bit pixel-art textures & spritesheets
 * locally (zero dead links, NEAREST-filtered) and registers global Phaser animations.
 */
export function generatePixelArtAssets(scene: Phaser.Scene): void {
  generateWorldTiles(scene);
  generateCharacterSprites(scene);
  generateWorldProps(scene);
  generateMiniGameSprites(scene);
  generateUiAndTitleSprites(scene);
  registerPixelAnimations(scene);
}
